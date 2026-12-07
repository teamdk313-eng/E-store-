import { normalizePakistanPhone } from './storeLogic';

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_AVATAR_URL_LENGTH = 220_000;

export function sanitizeAvatarUrl(raw: string | null | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.length > MAX_AVATAR_URL_LENGTH) return '';

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

export function getAdminInitials(
  displayName?: string | null,
  fullName?: string | null,
  email?: string | null,
): string {
  const source = (displayName || fullName || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const emailName = (email || '').split('@')[0]?.trim();
  if (emailName) {
    return emailName.slice(0, 2).toUpperCase();
  }
  return 'AD';
}

export function formatAdminRoleLabel(role?: string | null): string {
  if (role === 'super_admin') return 'Super Admin';
  if (role === 'admin') return 'Store Admin';
  return 'Administrator';
}

export function validateAdminProfileInput(input: {
  fullName: string;
  displayName: string;
  phone: string;
  avatarUrl: string;
}): {
  valid: boolean;
  error?: string;
  normalized: {
    fullName: string;
    displayName: string;
    phone: string;
    avatarUrl: string;
  };
} {
  const fullName = input.fullName.trim();
  const displayName = input.displayName.trim();
  const phone = input.phone.trim();
  const rawAvatar = input.avatarUrl.trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return {
      valid: false,
      error: 'Full Name must be between 2 and 80 characters.',
      normalized: { fullName, displayName, phone, avatarUrl: '' },
    };
  }

  if (displayName.length < 2 || displayName.length > 40) {
    return {
      valid: false,
      error: 'Display Name must be between 2 and 40 characters.',
      normalized: { fullName, displayName, phone, avatarUrl: '' },
    };
  }

  if (phone) {
    const digits = phone.replace(/\D/g, '');
    const pkNormalized = normalizePakistanPhone(phone);
    if (digits.length < 7 || digits.length > 15 || (digits.startsWith('03') && pkNormalized.length !== 10)) {
      return {
        valid: false,
        error: 'Enter a valid phone number (e.g. +92 300 4128890 or 0300-4128890).',
        normalized: { fullName, displayName, phone, avatarUrl: '' },
      };
    }
  }

  const sanitizedAvatar = sanitizeAvatarUrl(rawAvatar);
  if (rawAvatar && !sanitizedAvatar) {
    return {
      valid: false,
      error: 'Avatar must be a valid HTTPS image URL or an uploaded PNG/JPG/WebP image under 160 KB.',
      normalized: { fullName, displayName, phone, avatarUrl: '' },
    };
  }

  return {
    valid: true,
    normalized: {
      fullName,
      displayName,
      phone,
      avatarUrl: sanitizedAvatar,
    },
  };
}

export function validateAdminEmailChange(
  currentEmail: string,
  newEmail: string,
): { valid: boolean; error?: string; normalizedEmail: string } {
  const normalizedEmail = newEmail.trim().toLowerCase();
  const current = currentEmail.trim().toLowerCase();

  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { valid: false, error: 'Please enter a valid email address.', normalizedEmail };
  }

  if (normalizedEmail === current) {
    return {
      valid: false,
      error: 'New email address must be different from your current email.',
      normalizedEmail,
    };
  }

  return { valid: true, normalizedEmail };
}

export function computePasswordStrength(password: string): {
  score: number;
  label: 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
} {
  if (!password) return { score: 0, label: 'Weak' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score, label: 'Weak' };
  if (score === 2) return { score, label: 'Fair' };
  if (score === 3) return { score, label: 'Strong' };
  return { score: 4, label: 'Very Strong' };
}

export function validateAdminPasswordChange(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
  requireCurrent = true,
): { valid: boolean; error?: string } {
  if (requireCurrent && !currentPassword) {
    return { valid: false, error: 'Please enter your current password to confirm this change.' };
  }
  if (newPassword.length < 8) {
    return { valid: false, error: 'New password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
    return { valid: false, error: 'New password must contain at least one letter and one number.' };
  }
  if (newPassword !== confirmPassword) {
    return { valid: false, error: 'New password and confirmation password do not match.' };
  }
  if (requireCurrent && currentPassword === newPassword) {
    return { valid: false, error: 'New password must be different from your current password.' };
  }
  return { valid: true };
}
