import React, { useState } from 'react';
import { useStore } from '@/src/context/StoreContext';

interface AdminLayoutProps {
  title: string;
  badgeText?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminLayout({ title, badgeText, headerActions, children }: AdminLayoutProps) {
  const { route, navigate, logoutAdmin, adminEmail, toast, supabaseEnabled } = useStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const pathname = route.split('?')[0];

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard' },
    { to: '/admin/products', label: 'Product Management', icon: 'inventory_2' },
    { to: '/admin/orders', label: 'Order Management', icon: 'receipt_long' },
    { to: '/admin/drive', label: 'Drive Zip Compare', icon: 'folder_zip' },
  ];

  const handleNav = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    setMobileNavOpen(false);
    navigate(to);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-container-low text-on-surface">
      {/* Persistent Desktop Admin Sidebar (matches Stitch AdminDesktop) */}
      <aside className="hidden lg:flex w-72 shrink-0 min-h-screen bg-primary text-on-primary flex-col justify-between p-gutter-lg sticky top-0 h-screen">
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <a
              href="/admin"
              onClick={(e) => handleNav(e, '/admin')}
              className="font-headline text-headline-md text-on-primary tracking-tight"
            >
              Winter<span className="text-golden-yellow">Wear</span>
            </a>
            <span className="font-label text-label-md text-teal-cyan">Admin Control Panel</span>
            {adminEmail && (
              <span className="font-body text-label-sm text-on-primary/70 truncate">{adminEmail}</span>
            )}
          </div>

          <nav aria-label="Admin navigation" className="flex flex-col gap-gutter-xs">
            {navItems.map((item) => {
              const active = pathname === item.to;
              return (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={(e) => handleNav(e, item.to)}
                  className={`flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change ${
                    active
                      ? 'bg-secondary text-on-secondary'
                      : 'text-on-primary/85 hover:bg-on-primary/10'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-gutter-xs border-t border-on-primary/15 pt-gutter-md">
          <div className="px-gutter-md py-gutter-xs font-body text-label-sm text-on-primary/65">
            Storage: {supabaseEnabled ? 'Supabase Connected' : 'Local Store + Seed'}
          </div>
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT text-on-primary/80 hover:bg-on-primary/10 font-label text-label-md"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              storefront
            </span>
            <span>View Storefront</span>
          </a>
          <button
            type="button"
            onClick={() => logoutAdmin()}
            className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT text-on-primary/80 hover:bg-on-primary/10 font-label text-label-md text-left"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Admin Mobile Header (matches Stitch AdminMobile) */}
      <header className="lg:hidden sticky top-0 z-40 bg-primary text-on-primary px-gutter-md py-gutter-sm border-b border-on-primary/10">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              aria-label="Open admin navigation"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((v) => !v)}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-primary hover:bg-on-primary/10"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {mobileNavOpen ? 'close' : 'menu'}
              </span>
            </button>
            <div className="flex items-center gap-gutter-xs">
              <span className="font-headline text-headline-sm text-on-primary">
                Winter<span className="text-golden-yellow">Wear</span>
              </span>
              <span className="px-gutter-xs py-0.5 rounded-sm bg-on-primary/15 font-label text-label-sm text-golden-yellow">
                Admin
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logoutAdmin()}
            aria-label="Logout"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-primary/80 hover:bg-on-primary/10"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              logout
            </span>
          </button>
        </div>

        {mobileNavOpen && (
          <nav aria-label="Admin mobile navigation" className="pt-gutter-sm pb-gutter-xs border-t border-on-primary/15 mt-gutter-sm">
            <ul className="flex flex-col gap-gutter-xs">
              {navItems.map((item) => {
                const active = pathname === item.to;
                return (
                  <li key={item.to}>
                    <a
                      href={item.to}
                      onClick={(e) => handleNav(e, item.to)}
                      className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm font-label text-label-lg ${
                        active
                          ? 'bg-secondary text-on-secondary'
                          : 'text-on-primary/90 hover:bg-on-primary/10'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </a>
                  </li>
                );
              })}
              <li>
                <a
                  href="/"
                  onClick={(e) => handleNav(e, '/')}
                  className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-sm text-on-primary/80 hover:bg-on-primary/10 font-label text-label-lg"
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="hidden lg:flex bg-surface border-b border-outline-variant/40 px-gutter-xl py-gutter-md items-center justify-between gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-md text-primary">{title}</h1>
            {badgeText && (
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-teal-cyan-tint text-tertiary font-label text-label-md">
                {badgeText}
              </span>
            )}
          </div>
          {headerActions && <div className="flex items-center gap-gutter-sm">{headerActions}</div>}
        </header>

        <main className="flex-1 flex flex-col gap-gutter-lg lg:gap-gutter-xl px-gutter-md py-gutter-lg lg:p-gutter-xl pb-section">
          {children}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-xl border border-golden-yellow/40 font-label text-label-md flex items-center gap-gutter-sm"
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
