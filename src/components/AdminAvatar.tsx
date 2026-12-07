import React, { useEffect, useState } from 'react';
import { getAdminInitials, sanitizeAvatarUrl } from '@/src/utils/adminProfile';

interface AdminAvatarProps {
  avatarUrl?: string | null;
  displayName?: string | null;
  fullName?: string | null;
  email?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'dark' | 'light';
}

const SIZE_CLASSES: Record<NonNullable<AdminAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-label-sm',
  md: 'w-10 h-10 text-label-md',
  lg: 'w-14 h-14 text-title-md',
  xl: 'w-20 h-20 text-headline-md',
};

export function AdminAvatar({
  avatarUrl,
  displayName,
  fullName,
  email,
  size = 'md',
  tone = 'light',
}: AdminAvatarProps) {
  const safeUrl = sanitizeAvatarUrl(avatarUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [safeUrl]);

  const initials = getAdminInitials(displayName, fullName, email);
  const label = displayName || fullName || email || 'Administrator avatar';
  const sizeClass = SIZE_CLASSES[size];

  if (safeUrl && !imgFailed) {
    return (
      <img
        src={safeUrl}
        alt={label}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 border ${
          tone === 'dark' ? 'border-on-primary/25 bg-on-primary/10' : 'border-outline-variant bg-surface-container-low'
        }`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full inline-flex items-center justify-center shrink-0 font-headline tracking-tight select-none ${
        tone === 'dark'
          ? 'bg-secondary text-on-secondary border border-on-primary/20'
          : 'bg-primary text-on-primary border border-outline-variant/40'
      }`}
    >
      {initials}
    </span>
  );
}
