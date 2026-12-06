import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import JSZip from 'jszip';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';

// Strictly in-memory OAuth access token cache (never persisted to localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
}

export interface ZipArchiveEntry {
  path: string;
  size: number;
  isDir: boolean;
  previewText?: string;
}

export function subscribeDriveAuth(callback: (user: User | null, hasToken: boolean) => void) {
  return onAuthStateChanged(auth, (user) => {
    callback(user, Boolean(cachedAccessToken));
  });
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export async function signInWithGoogleDrive(): Promise<{ user: User; token: string }> {
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_SCOPE);
  provider.setCustomParameters({ prompt: 'consent' });
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;
  if (!token) {
    throw new Error('Google Drive access token was not granted. Please retry and approve Drive access.');
  }
  cachedAccessToken = token;
  return { user: result.user, token };
}

export async function signOutGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

export async function listDriveFiles(query = ''): Promise<DriveFileItem[]> {
  if (!cachedAccessToken) {
    throw new Error('Sign in with Google to browse your Drive archives.');
  }

  const parts: string[] = ['trashed = false'];
  if (query.trim()) {
    const escaped = query.trim().replace(/'/g, "\\'");
    parts.push(`name contains '${escaped}'`);
  }

  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.set('q', parts.join(' and '));
  url.searchParams.set('pageSize', '25');
  url.searchParams.set('orderBy', 'modifiedTime desc');
  url.searchParams.set('fields', 'files(id,name,mimeType,modifiedTime,size)');

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
    },
  });

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new Error('Google Drive session expired. Please sign in again.');
  }
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as { files?: DriveFileItem[] };
  return data.files || [];
}

export async function inspectDriveZipArchive(fileId: string): Promise<ZipArchiveEntry[]> {
  if (!cachedAccessToken) {
    throw new Error('Sign in with Google first to inspect this archive.');
  }

  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
    },
  });

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new Error('Google Drive session expired. Please sign in again.');
  }
  if (!response.ok) {
    throw new Error(`Could not download archive (${response.status}).`);
  }

  const buffer = await response.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const entries: ZipArchiveEntry[] = [];

  for (const [entryPath, obj] of Object.entries(zip.files)) {
    const isTextPreviewable =
      !obj.dir && /\.(html?|tsx?|jsx?|css|json|sql|md|txt)$/i.test(entryPath);
    let previewText: string | undefined;
    if (isTextPreviewable && entries.length < 40) {
      const content = await obj.async('string');
      previewText = content.slice(0, 1800);
    }
    entries.push({
      path: entryPath,
      size: previewText ? previewText.length : 0,
      isDir: obj.dir,
      previewText,
    });
  }

  return entries.sort((a, b) => a.path.localeCompare(b.path));
}
