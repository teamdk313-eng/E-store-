import React, { useEffect, useRef, useState } from 'react';
import { AdminAvatar } from '@/src/components/AdminAvatar';
import { useStore } from '@/src/context/StoreContext';
import { formatAdminRoleLabel } from '@/src/utils/adminProfile';

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

const OPERATIONS_NAV = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/products', label: 'Product Management', icon: 'inventory_2' },
  { to: '/admin/orders', label: 'Order Management', icon: 'receipt_long' },
];

const ACCOUNT_NAV = [
  { to: '/admin/profile', label: 'Account Settings', icon: 'manage_accounts' },
];

export function AdminLayout({ title, subtitle, badgeText, headerActions, children }: AdminLayoutProps) {
  const {
    route,
    navigate,
    logoutAdmin,
    adminEmail,
    adminRole,
    adminProfile,
    toast,
    supabaseEnabled,
  } = useStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const pathname = (route.split('?')[0] || '/admin').replace(/\/+$/, '') || '/admin';
  const displayName =
    adminProfile?.displayName ||
    adminProfile?.fullName ||
    adminEmail?.split('@')[0] ||
    'Store Admin';
  const effectiveEmail = adminProfile?.email || adminEmail || '';
  const roleLabel = formatAdminRoleLabel(adminProfile?.role || adminRole);

  useEffect(() => {
    setMobileNavOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onDocClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen]);

  const handleNav = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    setMobileNavOpen(false);
    setAccountMenuOpen(false);
    navigate(to);
  };

  const renderNavLink = (
    item: { to: string; label: string; icon: string },
    compact = false,
  ) => {
    const active = pathname === item.to;
    return (
      <a
        key={item.to}
        href={item.to}
        onClick={(e) => handleNav(e, item.to)}
        aria-current={active ? 'page' : undefined}
        className={`group flex items-center gap-3 px-3.5 ${
          compact ? 'py-2.5' : 'py-2.5'
        } rounded-DEFAULT font-label text-label-lg whitespace-nowrap transition-all duration-150 ${
          active
            ? 'bg-secondary text-on-secondary shadow-sm'
            : 'text-on-primary/80 hover:bg-on-primary/10 hover:text-on-primary'
        }`}
      >
        <span
          className={`material-symbols-outlined text-title-md transition-transform duration-150 ${
            active ? 'text-on-secondary' : 'text-on-primary/70 group-hover:translate-x-0.5'
          }`}
          aria-hidden="true"
        >
          {item.icon}
        </span>
        <span className="truncate">{item.label}</span>
      </a>
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-container-low text-on-surface">
      {/* Persistent Sticky Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 bg-primary text-on-primary flex-col justify-between p-5 sticky top-0 h-screen overflow-y-auto border-r border-on-primary/10">
        <div className="flex flex-col gap-7">
          <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
            <a
              href="/admin"
              onClick={(e) => handleNav(e, '/admin')}
              className="flex flex-col gap-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-golden-yellow rounded-sm"
            >
              <span className="font-headline text-headline-md text-on-primary tracking-tight">
                Winter<span className="text-golden-yellow">Wear</span>
              </span>
              <span className="font-label text-label-sm text-teal-cyan tracking-wide">
                Store Operations Console
              </span>
            </a>
          </div>

          <div className="flex flex-col gap-6">
            <nav aria-label="Admin store navigation" className="flex flex-col gap-1.5">
              <span className="px-3.5 pb-1 font-label text-label-sm text-on-primary/55 tracking-wide">
                Store Operations
              </span>
              {OPERATIONS_NAV.map((item) => renderNavLink(item))}
            </nav>

            <nav aria-label="Admin account navigation" className="flex flex-col gap-1.5">
              <span className="px-3.5 pb-1 font-label text-label-sm text-on-primary/55 tracking-wide">
                Administration
              </span>
              {ACCOUNT_NAV.map((item) => renderNavLink(item))}
            </nav>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-on-primary/15 pt-4 mt-6">
          <a
            href="/admin/profile"
            onClick={(e) => handleNav(e, '/admin/profile')}
            className={`flex items-center gap-3 p-2.5 rounded-DEFAULT transition-colors duration-150 border ${
              pathname === '/admin/profile'
                ? 'bg-on-primary/15 border-golden-yellow/40'
                : 'bg-on-primary/5 border-on-primary/10 hover:bg-on-primary/10'
            }`}
          >
            <AdminAvatar
              avatarUrl={adminProfile?.avatarUrl}
              displayName={displayName}
              fullName={adminProfile?.fullName}
              email={effectiveEmail}
              size="md"
              tone="dark"
            />
            <div className="min-w-0 flex-1 flex flex-col">
              <span className="font-label text-label-md text-on-primary truncate">{displayName}</span>
              <span className="font-body text-label-sm text-on-primary/65 truncate">
                {roleLabel}
              </span>
            </div>
            <span className="material-symbols-outlined text-title-md text-on-primary/60 shrink-0" aria-hidden="true">
              chevron_right
            </span>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <a
              href="/"
              onClick={(e) => handleNav(e, '/')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT text-on-primary/85 bg-on-primary/5 hover:bg-on-primary/15 font-label text-label-md whitespace-nowrap transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                storefront
              </span>
              <span>Storefront</span>
            </a>
            <button
              type="button"
              onClick={() => logoutAdmin()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT text-on-primary/85 bg-on-primary/5 hover:bg-secondary hover:text-on-secondary font-label text-label-md whitespace-nowrap transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                logout
              </span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Sticky Compact Mobile Admin Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-primary text-on-primary px-4 py-2.5 border-b border-on-primary/10 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label={mobileNavOpen ? 'Close admin navigation' : 'Open admin navigation'}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((v) => !v)}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-primary hover:bg-on-primary/10 transition-colors"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {mobileNavOpen ? 'close' : 'menu'}
              </span>
            </button>
            <a
              href="/admin"
              onClick={(e) => handleNav(e, '/admin')}
              className="flex items-center gap-2 min-w-0"
            >
              <span className="font-headline text-headline-sm text-on-primary whitespace-nowrap">
                Winter<span className="text-golden-yellow">Wear</span>
              </span>
              <span className="font-label text-label-sm text-teal-cyan whitespace-nowrap">
                Admin
              </span>
            </a>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/admin/profile')}
              aria-label={`Open profile settings for ${displayName}`}
              className="inline-flex items-center gap-2 p-1 pr-2 rounded-full hover:bg-on-primary/10 transition-colors"
            >
              <AdminAvatar
                avatarUrl={adminProfile?.avatarUrl}
                displayName={displayName}
                fullName={adminProfile?.fullName}
                email={effectiveEmail}
                size="sm"
                tone="dark"
              />
              <span className="hidden sm:inline font-label text-label-md text-on-primary max-w-[110px] truncate">
                {displayName}
              </span>
            </button>
            <button
              type="button"
              onClick={() => logoutAdmin()}
              aria-label="Logout"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-primary/80 hover:bg-on-primary/10 transition-colors"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                logout
              </span>
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            aria-label="Admin mobile navigation"
            className="admin-dropdown-enter pt-3 pb-2 border-t border-on-primary/15 mt-2.5 flex flex-col gap-3"
          >
            <a
              href="/admin/profile"
              onClick={(e) => handleNav(e, '/admin/profile')}
              className="flex items-center gap-3 p-2.5 rounded-DEFAULT bg-on-primary/10"
            >
              <AdminAvatar
                avatarUrl={adminProfile?.avatarUrl}
                displayName={displayName}
                fullName={adminProfile?.fullName}
                email={effectiveEmail}
                size="md"
                tone="dark"
              />
              <div className="min-w-0 flex-1 flex flex-col">
                <span className="font-label text-label-md text-on-primary truncate">{displayName}</span>
                <span className="font-body text-label-sm text-on-primary/70 truncate">
                  {effectiveEmail || roleLabel}
                </span>
              </div>
              <span className="font-label text-label-sm text-golden-yellow shrink-0">Edit</span>
            </a>

            <ul className="flex flex-col gap-1">
              {[...OPERATIONS_NAV, ...ACCOUNT_NAV].map((item) => (
                <li key={item.to}>{renderNavLink(item, true)}</li>
              ))}
              <li>
                <a
                  href="/"
                  onClick={(e) => handleNav(e, '/')}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-DEFAULT text-on-primary/85 hover:bg-on-primary/10 font-label text-label-lg"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    storefront
                  </span>
                  <span>View Storefront</span>
                </a>
              </li>
            </ul>
          </nav>
        )}
      </header>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Desktop Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-outline-variant/40 px-8 py-3.5 items-center justify-between gap-6">
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2 text-label-md text-on-surface-variant whitespace-nowrap">
              <a
                href="/admin"
                onClick={(e) => handleNav(e, '/admin')}
                className="hover:text-primary transition-colors"
              >
                Admin
              </a>
              <span aria-hidden="true">/</span>
              <span className="text-primary font-label">{title}</span>
              {badgeText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-tertiary font-label">{badgeText}</span>
                </>
              )}
            </div>
            <h1 className="font-headline text-headline-md text-primary tracking-tight whitespace-nowrap">
              {title}
            </h1>
            {subtitle && (
              <p className="font-body text-label-md text-on-surface-variant truncate max-w-xl">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerActions && <div className="flex items-center gap-2.5">{headerActions}</div>}

            {/* Account Dropdown */}
            <div ref={menuRef} className="relative pl-3 border-l border-outline-variant/40">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-outline-variant/50 bg-surface hover:bg-surface-container-low transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <AdminAvatar
                  avatarUrl={adminProfile?.avatarUrl}
                  displayName={displayName}
                  fullName={adminProfile?.fullName}
                  email={effectiveEmail}
                  size="sm"
                  tone="light"
                />
                <span className="flex flex-col items-start text-left max-w-[140px]">
                  <span className="font-label text-label-md text-primary truncate w-full leading-tight">
                    {displayName}
                  </span>
                  <span className="font-body text-label-sm text-on-surface-variant truncate w-full leading-tight">
                    {roleLabel}
                  </span>
                </span>
                <span
                  className={`material-symbols-outlined text-title-md text-on-surface-variant transition-transform duration-150 ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Administrator account menu"
                  className="admin-dropdown-enter absolute right-0 mt-2 w-64 rounded-md bg-surface border border-outline-variant/60 shadow-xl py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-outline-variant/30 flex items-center gap-3">
                    <AdminAvatar
                      avatarUrl={adminProfile?.avatarUrl}
                      displayName={displayName}
                      fullName={adminProfile?.fullName}
                      email={effectiveEmail}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-title text-label-lg text-primary truncate">{displayName}</p>
                      <p className="font-body text-label-sm text-on-surface-variant truncate">
                        {effectiveEmail}
                      </p>
                    </div>
                  </div>
                  <div className="py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        navigate('/admin/profile');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left font-label text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
                    >
                      <span className="material-symbols-outlined text-title-md text-tertiary" aria-hidden="true">
                        manage_accounts
                      </span>
                      <span>Profile &amp; Account Settings</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left font-label text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
                    >
                      <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                        storefront
                      </span>
                      <span>View Live Storefront</span>
                    </button>
                  </div>
                  <div className="border-t border-outline-variant/30 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        logoutAdmin();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left font-label text-label-md text-secondary hover:bg-warm-orange-tint transition-colors"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        logout
                      </span>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          key={pathname}
          className="admin-page-enter flex-1 w-full max-w-[1440px] mx-auto flex flex-col gap-6 lg:gap-8 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-16"
        >
          {children}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="admin-dropdown-enter fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 z-50 bg-primary text-on-primary px-5 py-3 rounded-full shadow-xl border border-golden-yellow/40 font-label text-label-md flex items-center justify-center sm:justify-start gap-2.5"
        >
          <span className="material-symbols-outlined text-golden-yellow text-title-md" aria-hidden="true">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
