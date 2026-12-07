import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdminAvatar } from '@/src/components/AdminAvatar';
import { AdminLayout } from '@/src/components/AdminLayout';
import { useStore } from '@/src/context/StoreContext';
import { STORE_IMAGES } from '@/src/data/seedCatalog';
import {
  computePasswordStrength,
  formatAdminRoleLabel,
  sanitizeAvatarUrl,
  validateAdminEmailChange,
  validateAdminPasswordChange,
  validateAdminProfileInput,
} from '@/src/utils/adminProfile';

const AVATAR_PRESETS = [
  { label: 'Initials Only', url: '' },
  { label: 'Winter Editorial', url: STORE_IMAGES.heroNavyJacketImg },
  { label: 'Classic Wool', url: STORE_IMAGES.woolOvercoatImg },
  { label: 'Alpine Puffer', url: STORE_IMAGES.pufferJacketImg },
];

async function compressAvatarFile(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Please upload a PNG, JPEG, or WebP image.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Image file must be under 4 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const maxSize = 220;
    const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is unavailable in this browser.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const webpUrl = canvas.toDataURL('image/webp', 0.84);
    const finalUrl = webpUrl.startsWith('data:image/webp')
      ? webpUrl
      : canvas.toDataURL('image/jpeg', 0.85);

    if (finalUrl.length > 200_000) {
      return canvas.toDataURL('image/jpeg', 0.7);
    }
    return finalUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function AdminProfilePage() {
  const {
    adminProfile,
    adminEmail,
    adminRole,
    adminAuthProvider,
    adminLoading,
    supabaseEnabled,
    updateAdminProfile,
    updateAdminEmail,
    updateAdminPassword,
    logoutAdmin,
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialFullName =
    adminProfile?.fullName || adminEmail?.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Store Admin';
  const initialDisplayName = adminProfile?.displayName || initialFullName;
  const initialPhone = adminProfile?.phone || '';
  const initialAvatar = adminProfile?.avatarUrl || '';
  const currentEmail = adminProfile?.email || adminEmail || '';
  const pendingEmail = adminProfile?.pendingEmail || null;
  const roleLabel = formatAdminRoleLabel(adminProfile?.role || adminRole);

  // Profile Details state
  const [fullName, setFullName] = useState(initialFullName);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [phone, setPhone] = useState(initialPhone);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Email state
  const [newEmail, setNewEmail] = useState(currentEmail);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!adminProfile) return;
    setFullName(adminProfile.fullName);
    setDisplayName(adminProfile.displayName);
    setPhone(adminProfile.phone);
    setAvatarUrl(adminProfile.avatarUrl);
    setNewEmail(adminProfile.email || adminEmail || '');
  }, [adminEmail, adminProfile]);

  const passwordStrength = useMemo(() => computePasswordStrength(newPassword), [newPassword]);
  const previewAvatarUrl = useMemo(() => sanitizeAvatarUrl(avatarUrl), [avatarUrl]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProfileError(null);
    setProfileSuccess(null);
    try {
      const dataUrl = await compressAvatarFile(file);
      setAvatarUrl(dataUrl);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const validation = validateAdminProfileInput({ fullName, displayName, phone, avatarUrl });
    if (!validation.valid) {
      setProfileError(validation.error || 'Please review your profile details.');
      return;
    }

    setProfileSaving(true);
    try {
      const updated = await updateAdminProfile(validation.normalized);
      setFullName(updated.fullName);
      setDisplayName(updated.displayName);
      setPhone(updated.phone);
      setAvatarUrl(updated.avatarUrl);
      setProfileSuccess('Profile information and avatar saved.');
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Failed to save profile changes.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailNotice(null);

    const check = validateAdminEmailChange(currentEmail, newEmail);
    if (!check.valid) {
      setEmailError(check.error || 'Invalid email address.');
      return;
    }

    setEmailSaving(true);
    try {
      const res = await updateAdminEmail(check.normalizedEmail);
      setEmailNotice(res.message);
    } catch (err: unknown) {
      setEmailError(err instanceof Error ? err.message : 'Unable to update email address.');
    } finally {
      setEmailSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    const check = validateAdminPasswordChange(currentPassword, newPassword, confirmPassword, true);
    if (!check.valid) {
      setPasswordError(check.error || 'Invalid password input.');
      return;
    }

    setPasswordSaving(true);
    try {
      await updateAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Your password has been updated securely.');
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  if (adminLoading && !adminProfile) {
    return (
      <AdminLayout title="Account Settings" subtitle="Administrator profile and security controls">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 h-72 rounded-md admin-skeleton" />
          <div className="lg:col-span-8 h-96 rounded-md admin-skeleton" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Account Settings"
      subtitle="Manage your personal administrator identity, login email, and password"
      badgeText={roleLabel}
      headerActions={
        <button
          type="button"
          onClick={() => logoutAdmin()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-outline-variant bg-surface text-primary font-label text-label-md hover:bg-surface-container-low transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            logout
          </span>
          <span>Sign Out</span>
        </button>
      }
    >
      {/* Mobile Page Header */}
      <section className="lg:hidden flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg-mobile text-primary">Account Settings</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Manage your administrator profile, email, and password.
        </p>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* LEFT COLUMN: Identity Overview & Role Boundaries */}
        <aside className="xl:col-span-4 flex flex-col gap-6 xl:sticky xl:top-24">
          <section className="admin-card-enter bg-surface rounded-md border border-outline-variant/45 p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <AdminAvatar
                avatarUrl={previewAvatarUrl}
                displayName={displayName}
                fullName={fullName}
                email={currentEmail}
                size="xl"
              />
              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-primary truncate">
                  {displayName || fullName || 'Store Admin'}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant truncate">{fullName}</p>
                <div className="flex items-center gap-1.5 text-label-md text-tertiary pt-0.5">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    verified_user
                  </span>
                  <span>{roleLabel}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-outline-variant/35 pt-4 flex flex-col gap-3 text-body-md">
              <div className="flex items-center justify-between gap-3">
                <span className="font-label text-label-md text-on-surface-variant">Login Email</span>
                <span className="font-body text-body-md text-primary truncate">{currentEmail || 'Not set'}</span>
              </div>
              {pendingEmail && (
                <div className="flex items-center justify-between gap-3">
                  <span className="font-label text-label-md text-secondary">Pending Email</span>
                  <span className="font-body text-label-md text-secondary truncate">{pendingEmail}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <span className="font-label text-label-md text-on-surface-variant">Phone</span>
                <span className="font-mono text-label-md text-primary tabular-nums">
                  {phone || 'Not provided'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-label text-label-md text-on-surface-variant">Auth Provider</span>
                <span className="font-label text-label-md text-tertiary">
                  {adminAuthProvider === 'supabase' || supabaseEnabled ? 'Supabase Auth' : 'Server Session'}
                </span>
              </div>
            </div>
          </section>

          <section
            style={{ '--admin-delay': '60ms' } as React.CSSProperties}
            className="admin-card-enter bg-surface rounded-md border border-outline-variant/45 p-6 shadow-sm flex flex-col gap-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">
                shield_lock
              </span>
              <h3 className="font-headline text-title-md text-primary">Access &amp; Permissions</h3>
            </div>
            <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
              Changes made here apply strictly to your own authenticated administrator account. Role levels ({roleLabel}) are managed server-side and enforced by Row-Level Security.
            </p>
          </section>
        </aside>

        {/* RIGHT COLUMN: Functional Profile, Email & Password Forms */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* 1. Profile Details & Avatar Form */}
          <section className="admin-card-enter bg-surface rounded-md border border-outline-variant/45 p-6 lg:p-8 shadow-sm flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/35 pb-4">
              <div>
                <h2 className="font-headline text-title-lg text-primary">Profile &amp; Avatar</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Update your name, display name, contact phone, and avatar displayed across the Admin Panel.
                </p>
              </div>
            </div>

            {profileError && (
              <div
                role="alert"
                className="p-3.5 rounded-DEFAULT bg-warm-orange-tint text-secondary border border-secondary/30 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <p className="font-body text-label-lg">{profileError}</p>
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="p-3.5 rounded-DEFAULT bg-teal-cyan-tint text-tertiary border border-teal-cyan/35 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                  check_circle
                </span>
                <p className="font-body text-label-lg">{profileSuccess}</p>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="flex flex-col gap-6">
              {/* Avatar Upload / Preset Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant/35">
                <AdminAvatar
                  avatarUrl={previewAvatarUrl}
                  displayName={displayName}
                  fullName={fullName}
                  email={currentEmail}
                  size="xl"
                />
                <div className="flex-1 min-w-0 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="sr-only"
                      aria-label="Upload profile avatar image"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        upload
                      </span>
                      <span>Upload Photo</span>
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl('')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-outline-variant bg-surface text-on-surface font-label text-label-md hover:bg-surface-container transition-colors whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          delete_outline
                        </span>
                        <span>Use Initials</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-label text-label-sm text-on-surface-variant">Quick styles:</span>
                    {AVATAR_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setAvatarUrl(preset.url)}
                        className={`px-3 py-1 rounded-full font-label text-label-sm border transition-colors whitespace-nowrap ${
                          avatarUrl === preset.url
                            ? 'bg-secondary text-on-secondary border-secondary'
                            : 'bg-surface text-on-surface-variant border-outline-variant/60 hover:text-primary'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Full Name *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Hamza Tariq"
                    className="rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Display Name *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Shown in sidebar & header"
                    className="rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Phone Number</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 4128890"
                    className="rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Avatar Image URL (Optional)</span>
                  <input
                    type="text"
                    inputMode="url"
                    value={
                      avatarUrl.startsWith('data:') || avatarUrl.startsWith('/')
                        ? ''
                        : avatarUrl
                    }
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder={
                      avatarUrl.startsWith('data:')
                        ? 'Uploaded photo ready to save'
                        : avatarUrl.startsWith('/')
                          ? 'Preset portrait selected'
                          : 'https://...'
                    }
                    className="rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline-variant/30">
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-secondary text-on-secondary font-label text-label-lg shadow-sm hover:bg-warm-orange disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    save
                  </span>
                  <span>{profileSaving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* 2. Email Address Update (Supabase Auth Verification) */}
          <section
            style={{ '--admin-delay': '80ms' } as React.CSSProperties}
            className="admin-card-enter bg-surface rounded-md border border-outline-variant/45 p-6 lg:p-8 shadow-sm flex flex-col gap-5"
          >
            <div className="border-b border-outline-variant/35 pb-4">
              <h2 className="font-headline text-title-lg text-primary">Email Address</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                {supabaseEnabled
                  ? 'Email updates use Supabase Auth verification. You will receive a confirmation link before your login email changes.'
                  : 'Update the email address associated with your server administrator login.'}
              </p>
            </div>

            {emailError && (
              <div
                role="alert"
                className="p-3.5 rounded-DEFAULT bg-warm-orange-tint text-secondary border border-secondary/30 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <p className="font-body text-label-lg">{emailError}</p>
              </div>
            )}

            {emailNotice && (
              <div
                role="status"
                className="p-3.5 rounded-DEFAULT bg-teal-cyan-tint text-tertiary border border-teal-cyan/35 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                  mark_email_read
                </span>
                <p className="font-body text-label-lg">{emailNotice}</p>
              </div>
            )}

            <form onSubmit={handleUpdateEmail} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <label className="md:col-span-8 flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">New Email Address</span>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="admin@winterwear.pk"
                  className="rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
              </label>

              <div className="md:col-span-4 flex justify-end">
                <button
                  type="submit"
                  disabled={emailSaving}
                  className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    mail
                  </span>
                  <span>{emailSaving ? 'Updating...' : 'Update Email'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* 3. Password Security Form */}
          <section
            style={{ '--admin-delay': '140ms' } as React.CSSProperties}
            className="admin-card-enter bg-surface rounded-md border border-outline-variant/45 p-6 lg:p-8 shadow-sm flex flex-col gap-5"
          >
            <div className="border-b border-outline-variant/35 pb-4">
              <h2 className="font-headline text-title-lg text-primary">Change Password</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Verify your current password and choose a strong password (minimum 8 characters with letters and numbers).
              </p>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="p-3.5 rounded-DEFAULT bg-warm-orange-tint text-secondary border border-secondary/30 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <p className="font-body text-label-lg">{passwordError}</p>
              </div>
            )}

            {passwordSuccess && (
              <div
                role="status"
                className="p-3.5 rounded-DEFAULT bg-teal-cyan-tint text-tertiary border border-teal-cyan/35 flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                  lock_reset
                </span>
                <p className="font-body text-label-lg">{passwordSuccess}</p>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="admin-current-pw" className="font-label text-label-md text-on-surface">
                    Current Password *
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="admin-current-pw"
                      type={showCurrentPw ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="w-full rounded-DEFAULT border border-outline-variant bg-surface pl-3.5 pr-10 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                      onClick={() => setShowCurrentPw((v) => !v)}
                      className="absolute right-2 w-8 h-8 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {showCurrentPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="admin-new-pw" className="font-label text-label-md text-on-surface">
                    New Password *
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="admin-new-pw"
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="8+ chars, letters & numbers"
                      className="w-full rounded-DEFAULT border border-outline-variant bg-surface pl-3.5 pr-10 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                      onClick={() => setShowNewPw((v) => !v)}
                      className="absolute right-2 w-8 h-8 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {showNewPw ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="admin-confirm-pw" className="font-label text-label-md text-on-surface">
                    Confirm New Password *
                  </label>
                  <input
                    id="admin-confirm-pw"
                    type={showNewPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {newPassword && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 grid grid-cols-4 gap-1.5 h-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`rounded-full transition-colors duration-200 ${
                          passwordStrength.score >= step
                            ? passwordStrength.score >= 3
                              ? 'bg-whatsapp-green-dark'
                              : passwordStrength.score === 2
                                ? 'bg-golden-yellow'
                                : 'bg-secondary'
                            : 'bg-surface-container-high'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-label text-label-sm text-on-surface-variant shrink-0">
                    Strength: {passwordStrength.label}
                  </span>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-outline-variant/30">
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    key
                  </span>
                  <span>{passwordSaving ? 'Updating Password...' : 'Change Password'}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
