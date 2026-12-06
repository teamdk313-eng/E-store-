import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { AdminLayout } from '@/src/components/AdminLayout';
import {
  getCachedDriveToken,
  inspectDriveZipArchive,
  listDriveFiles,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  subscribeDriveAuth,
  type DriveFileItem,
  type ZipArchiveEntry,
} from '@/src/lib/driveAuth';

function GoogleIdentityLogo() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function AdminDrivePage() {
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState(Boolean(getCachedDriveToken()));
  const [query, setQuery] = useState('.zip');
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [selectedFile, setSelectedFile] = useState<DriveFileItem | null>(null);
  const [entries, setEntries] = useState<ZipArchiveEntry[]>([]);
  const [loadingZip, setLoadingZip] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<ZipArchiveEntry | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeDriveAuth((u, tokenPresent) => {
      setDriveUser(u);
      setHasToken(tokenPresent);
    });
    return () => unsub();
  }, []);

  const loadFiles = async (searchQuery = query) => {
    setError(null);
    setLoadingFiles(true);
    try {
      const result = await listDriveFiles(searchQuery);
      setFiles(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not fetch Google Drive files.');
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleGoogleConnect = async () => {
    setError(null);
    try {
      await signInWithGoogleDrive();
      setHasToken(true);
      await loadFiles(query);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Drive sign-in was cancelled or blocked.');
    }
  };

  const handleInspectZip = async (file: DriveFileItem) => {
    setError(null);
    setSelectedFile(file);
    setSelectedEntry(null);
    setEntries([]);
    setLoadingZip(true);
    try {
      const parsed = await inspectDriveZipArchive(file.id);
      setEntries(parsed);
      const firstPreviewable = parsed.find((e) => e.previewText);
      if (firstPreviewable) setSelectedEntry(firstPreviewable);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to inspect archive.');
    } finally {
      setLoadingZip(false);
    }
  };

  return (
    <AdminLayout title="Google Drive Zip Compare" badgeText="drive.readonly">
      <section className="bg-surface rounded-md p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-title-lg text-primary">Compare Stitch / Design Zip from Google Drive</h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            Sign in with Google to list `.zip` archives in your Google Drive, inspect their internal files in-browser via JSZip, and compare layouts against the 14 implemented WinterWear screens.
          </p>
          {driveUser && (
            <p className="font-label text-label-md text-tertiary">
              Connected as {driveUser.email} {hasToken ? '(Drive read token active in memory)' : '(Re-connect to refresh token)'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {!hasToken ? (
            <button
              type="button"
              onClick={handleGoogleConnect}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-surface border border-outline-variant shadow-sm hover:bg-surface-container-low font-label text-label-lg text-on-surface"
            >
              <GoogleIdentityLogo />
              <span>Sign in with Google</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await signOutGoogleDrive();
                setFiles([]);
                setEntries([]);
                setSelectedFile(null);
                setSelectedEntry(null);
                setHasToken(false);
              }}
              className="px-gutter-lg py-gutter-sm rounded-full border border-outline-variant text-primary font-label text-label-md hover:bg-surface-container-low"
            >
              Disconnect Drive
            </button>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="p-gutter-md rounded-md bg-warm-orange-tint text-secondary border border-secondary/40 flex items-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            error
          </span>
          <span className="font-body text-body-md">{error}</span>
        </div>
      )}

      {hasToken && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left: Drive Files Search & List */}
          <section className="lg:col-span-5 bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-md">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadFiles(query);
              }}
              className="flex items-center gap-gutter-xs"
            >
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Drive filename (e.g. .zip)"
                className="flex-1 rounded-full border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-xs font-body text-body-md"
              />
              <button
                type="submit"
                disabled={loadingFiles}
                className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md"
              >
                {loadingFiles ? 'Loading...' : 'Search'}
              </button>
            </form>

            <div className="flex flex-col gap-gutter-xs max-h-96 overflow-y-auto">
              {files.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant py-gutter-md text-center">
                  No Drive files matched &ldquo;{query}&rdquo;. Try clearing the search box.
                </p>
              ) : (
                files.map((file) => {
                  const isZip =
                    file.name.toLowerCase().endsWith('.zip') || file.mimeType.includes('zip');
                  return (
                    <div
                      key={file.id}
                      className={`p-gutter-sm rounded-DEFAULT border flex items-center justify-between gap-gutter-sm ${
                        selectedFile?.id === file.id
                          ? 'border-primary bg-surface-container-low'
                          : 'border-outline-variant/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-title text-label-lg text-primary truncate">{file.name}</p>
                        <p className="font-body text-label-sm text-on-surface-variant truncate">
                          {file.mimeType}
                        </p>
                      </div>
                      {isZip && (
                        <button
                          type="button"
                          onClick={() => handleInspectZip(file)}
                          className="shrink-0 px-gutter-md py-gutter-xs rounded-full bg-secondary text-on-secondary font-label text-label-sm"
                        >
                          Inspect Zip
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Right: Zip Contents Tree + Code Preview */}
          <section className="lg:col-span-7 bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-outline-variant/40 pb-gutter-sm">
              <h3 className="font-headline text-title-md text-primary">
                {selectedFile ? `Archive Contents: ${selectedFile.name}` : 'Select a .zip archive to inspect'}
              </h3>
              {entries.length > 0 && (
                <span className="font-label text-label-md text-tertiary">{entries.length} entries</span>
              )}
            </div>

            {loadingZip && (
              <p className="font-body text-body-md text-on-surface-variant">Extracting archive in browser...</p>
            )}

            {!loadingZip && entries.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
                <ul className="md:col-span-5 max-h-96 overflow-y-auto flex flex-col gap-1 border-r border-outline-variant/30 pr-gutter-xs">
                  {entries
                    .filter((e) => !e.isDir)
                    .map((entry) => (
                      <li key={entry.path}>
                        <button
                          type="button"
                          onClick={() => setSelectedEntry(entry)}
                          className={`w-full text-left px-gutter-xs py-1 rounded-sm font-body text-label-md truncate ${
                            selectedEntry?.path === entry.path
                              ? 'bg-teal-cyan-tint text-tertiary font-label'
                              : 'text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          {entry.path}
                        </button>
                      </li>
                    ))}
                </ul>

                <div className="md:col-span-7 flex flex-col gap-gutter-xs">
                  {selectedEntry ? (
                    <>
                      <span className="font-label text-label-md text-primary truncate">
                        {selectedEntry.path}
                      </span>
                      <pre className="bg-surface-container-low border border-outline-variant/40 rounded-DEFAULT p-gutter-sm text-label-sm font-mono overflow-auto max-h-80 whitespace-pre-wrap break-words">
                        {selectedEntry.previewText || '(Binary or non-text file)'}
                      </pre>
                    </>
                  ) : (
                    <p className="font-body text-body-md text-on-surface-variant">
                      Click any text or HTML file on the left to inspect its contents.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
