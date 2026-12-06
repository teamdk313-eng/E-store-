import React, { useEffect, useState } from 'react';
import { useStore } from '@/src/context/StoreContext';
import { signInAdminWithSupabase } from '@/src/lib/supabase';

export function AdminLoginPage() {
  const { setAdminSession, navigate, adminToken, supabaseEnabled } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [bootstrapRequired, setBootstrapRequired] = useState<boolean | null>(null);
  const [claimedEmail, setClaimedEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotInfoOpen, setForgotInfoOpen] = useState(false);

  useEffect(() => {
    if (adminToken) {
      navigate('/admin');
      return;
    }
    if (supabaseEnabled) {
      setBootstrapRequired(false);
      return;
    }
    let active = true;
    fetch('/api/admin/bootstrap-status')
      .then((res) => res.json())
      .then((data: { bootstrapRequired?: boolean; claimedEmail?: string | null }) => {
        if (!active) return;
        setBootstrapRequired(Boolean(data.bootstrapRequired));
        setClaimedEmail(data.claimedEmail || null);
        if (data.claimedEmail) {
          setEmail(data.claimedEmail);
        }
      })
      .catch(() => {
        if (active) setBootstrapRequired(false);
      });
    return () => {
      active = false;
    };
  }, [adminToken, navigate, supabaseEnabled]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (supabaseEnabled) {
        const session = await signInAdminWithSupabase(email, password);
        setAdminSession(session.accessToken, session.email, session.role, 'supabase');
        navigate('/admin');
        return;
      }

      const endpoint = bootstrapRequired ? '/api/admin/claim' : '/api/admin/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await response.json()) as {
        token?: string;
        email?: string;
        role?: string;
        error?: string;
      };
      if (!response.ok || !payload.token) {
        setError(payload.error || 'Authentication failed. Please verify your email and credentials.');
        return;
      }

      setAdminSession(payload.token, payload.email || email.trim(), payload.role || 'admin', 'server');
      navigate('/admin');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in. Please verify your administrator credentials.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-surface-container-low px-gutter-md lg:px-gutter-xl py-section">
      {/* Centered Login Card (matches Stitch AdminLoginDesktop & Mobile) */}
      <section className="w-full max-w-md bg-surface rounded-md shadow-xl border border-outline-variant/40 overflow-hidden">
        <div className="h-2 w-full bg-primary" aria-hidden="true" />

        <div className="p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
          {/* Brand & Heading */}
          <header className="flex flex-col items-center text-center gap-gutter-xs">
            <span className="font-headline text-headline-md text-primary tracking-tight">
              Winter<span className="text-warm-orange">Wear</span>
            </span>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Admin Panel
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {supabaseEnabled
                ? 'Sign in with your Supabase administrator account'
                : bootstrapRequired
                  ? 'First-time setup: claim administrator access'
                  : 'Sign in with your server-verified administrator credentials'}
            </p>
          </header>

          {supabaseEnabled && (
            <div className="p-gutter-sm rounded-DEFAULT bg-teal-cyan-tint text-tertiary border border-teal-cyan/40 flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                verified_user
              </span>
              <span className="font-label text-label-md">
                Supabase Auth &amp; Role-Based Access Control active
              </span>
            </div>
          )}

          {!supabaseEnabled && bootstrapRequired && (
            <div className="p-gutter-md rounded-DEFAULT bg-teal-cyan-tint text-tertiary border border-teal-cyan/40 flex items-start gap-gutter-sm">
              <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                admin_panel_settings
              </span>
              <p className="font-body text-label-md">
                First-time setup: enter your admin email and create a secure passcode (6+ characters) to claim ownership of this store panel.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-gutter-md rounded-DEFAULT bg-warm-orange-tint text-secondary border border-secondary/30 flex items-start gap-gutter-sm"
            >
              <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                error
              </span>
              <p className="font-body text-label-md">{error}</p>
            </div>
          )}

          {/* Login Form */}
          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Email</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3 text-on-surface-variant text-title-md pointer-events-none"
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={claimedEmail || 'admin@winterwear.pk'}
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </label>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="admin-password-input" className="font-label text-label-md text-on-surface">
                {!supabaseEnabled && bootstrapRequired ? 'Create Admin Passcode' : 'Password'}
              </label>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3 text-on-surface-variant text-title-md pointer-events-none"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  id="admin-password-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={!supabaseEnabled && bootstrapRequired ? 6 : 1}
                  autoComplete={!supabaseEnabled && bootstrapRequired ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    !supabaseEnabled && bootstrapRequired ? 'Minimum 6 characters' : 'Enter your password'
                  }
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface pl-10 pr-11 py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="font-label text-label-md text-on-surface-variant hover:text-primary"
              >
                ← Back to Store
              </a>
              <button
                type="button"
                onClick={() => setForgotInfoOpen((v) => !v)}
                className="font-label text-label-md text-tertiary hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {forgotInfoOpen && (
              <div className="p-gutter-sm rounded-DEFAULT bg-surface-container-low border border-outline-variant/40 font-body text-label-md text-on-surface-variant">
                {supabaseEnabled
                  ? 'Reset administrator passwords directly from your Supabase Dashboard -> Authentication -> Users.'
                  : 'Administrator credentials are verified exclusively on the server via environment secrets or the local hashed server store.'}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-label-lg px-gutter-lg py-gutter-sm rounded-full shadow-md hover:bg-warm-orange disabled:opacity-60 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span>
                {submitting
                  ? 'Verifying...'
                  : !supabaseEnabled && bootstrapRequired
                    ? 'Claim Admin Access & Continue'
                    : 'Login'}
              </span>
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
