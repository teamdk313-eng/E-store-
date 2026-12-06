import React, { useState } from 'react';
import { useStore } from '@/src/context/StoreContext';
import { buildWhatsAppUrl } from '@/src/utils/storeLogic';

export function WhatsAppSvg({ className = 'w-5 h-5 fill-current' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.28-5.06-4.48-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.06.92 2.21.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.45.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.34.07.12.07.7-.17 1.38z" />
    </svg>
  );
}

export function FacebookSvg({ className = 'w-5 h-5 fill-current' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
    </svg>
  );
}

export function InstagramSvg({ className = 'w-5 h-5 fill-current' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
    </svg>
  );
}

export function StoreShell({ children }: { children: React.ReactNode }) {
  const { route, navigate, cartTotals, settings, toast, setAdvisorOpen } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pathname = route.split('?')[0];
  const isHome = pathname === '/';
  const isNewArrivals = pathname === '/new-arrivals';
  const isSale = pathname === '/sale';
  const isCategories = pathname.startsWith('/category');
  const isCart = pathname === '/cart';

  const handleLink = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(to);
  };

  const quickWhatsAppUrl = buildWhatsAppUrl(
    settings.storeWhatsAppDigits,
    'Assalam-o-Alaikum WinterWear PK! I have a question about winterwear sizing / Cash on Delivery.',
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      {/* Desktop & Mobile Header (matches Stitch shell) */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant/40">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl py-gutter-sm lg:py-gutter-md flex items-center justify-between gap-gutter-sm lg:gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="font-headline text-headline-sm lg:text-headline-md text-primary tracking-tight"
            >
              Winter<span className="text-warm-orange">Wear</span>
            </a>
          </div>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-gutter-xl">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className={`font-label text-label-lg transition-colors duration-state-change ${
                isHome ? 'text-secondary' : 'text-on-surface hover:text-secondary'
              }`}
            >
              Home
            </a>
            <a
              href="/new-arrivals"
              onClick={(e) => handleLink(e, '/new-arrivals')}
              className={`font-label text-label-lg transition-colors duration-state-change ${
                isNewArrivals ? 'text-secondary' : 'text-on-surface hover:text-secondary'
              }`}
            >
              New Arrivals
            </a>
            <a
              href="/sale"
              onClick={(e) => handleLink(e, '/sale')}
              className={`font-label text-label-lg transition-colors duration-state-change ${
                isSale ? 'text-secondary' : 'text-on-surface hover:text-secondary'
              }`}
            >
              Sale
            </a>
            <a
              href="/category/all"
              onClick={(e) => handleLink(e, '/category/all')}
              className={`font-label text-label-lg transition-colors duration-state-change ${
                isCategories ? 'text-secondary' : 'text-on-surface hover:text-secondary'
              }`}
            >
              Categories
            </a>
            <a
              href="/track"
              onClick={(e) => handleLink(e, '/track')}
              className={`font-label text-label-lg transition-colors duration-state-change ${
                pathname === '/track' ? 'text-secondary' : 'text-on-surface hover:text-secondary'
              }`}
            >
              Track Order
            </a>
          </nav>

          <div className="flex items-center gap-gutter-xs lg:gap-gutter-md">
            <button
              type="button"
              aria-label="Search winterwear"
              onClick={() => navigate('/search')}
              className="inline-flex items-center justify-center w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                search
              </span>
            </button>

            <button
              type="button"
              aria-label="Winter Style and Sizing Advisor"
              onClick={() => setAdvisorOpen(true)}
              className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-teal-cyan-tint text-tertiary font-label text-label-md hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span>Style Advisor</span>
            </button>

            <a
              href="/cart"
              onClick={(e) => handleLink(e, '/cart')}
              aria-label={`Shopping cart with ${cartTotals.itemCount} items`}
              className={`relative inline-flex items-center justify-center w-10 h-10 lg:w-11 lg:h-11 rounded-full transition-colors duration-state-change ${
                isCart
                  ? 'bg-warm-orange-tint text-secondary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                shopping_bag
              </span>
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-gutter-xs rounded-full bg-secondary text-on-secondary font-label text-label-md tabular-nums"
              >
                {cartTotals.itemCount}
              </span>
            </a>
          </div>
        </div>

        {/* Collapsible Mobile Nav Drawer (matches Stitch Mobile Header) */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Primary"
            className="lg:hidden pt-gutter-sm pb-gutter-xs border-t border-outline-variant/30 mt-gutter-sm px-gutter-md"
          >
            <ul className="flex flex-col gap-gutter-xs">
              {[
                { label: 'Home', to: '/' },
                { label: 'New Arrivals', to: '/new-arrivals' },
                { label: 'Sale', to: '/sale' },
                { label: 'Categories', to: '/category/all' },
                { label: 'Search Store', to: '/search' },
                { label: 'Track Order', to: '/track' },
                { label: 'About Us', to: '/about' },
                { label: 'Contact Us', to: '/contact' },
                { label: 'Admin Panel', to: '/admin/login' },
              ].map((link) => (
                <li key={link.to}>
                  <a
                    href={link.to}
                    onClick={(e) => handleLink(e, link.to)}
                    className={`block px-gutter-sm py-gutter-xs rounded-sm font-label text-label-lg ${
                      pathname === link.to
                        ? 'text-secondary bg-warm-orange-tint'
                        : 'text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAdvisorOpen(true);
                  }}
                  className="w-full text-left px-gutter-sm py-gutter-xs rounded-sm font-label text-label-lg text-tertiary bg-teal-cyan-tint"
                >
                  Style & Sizing Advisor
                </button>
              </li>
            </ul>
          </nav>
        )}
      </header>

      {/* Main Content */}
      {children}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-6 z-50 bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-xl border border-golden-yellow/40 font-label text-label-md flex items-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-golden-yellow text-title-md" aria-hidden="true">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}

      {/* Footer (matches Stitch Desktop & Mobile shells) */}
      <footer className="bg-primary text-on-primary">
        {/* Desktop Footer */}
        <div className="hidden lg:grid max-w-7xl mx-auto px-gutter-xl py-section grid-cols-12 gap-gutter-xl items-start">
          <div className="col-span-4 flex flex-col gap-gutter-sm">
            <span className="font-headline text-headline-md text-on-primary">
              Winter<span className="text-golden-yellow">Wear</span>
            </span>
            <p className="font-body text-body-md text-on-primary/80 max-w-prose">
              Premium men&apos;s winter essentials crafted for warmth and bold everyday style across Pakistan.
            </p>
            <span className="font-body text-label-md text-on-primary/60 pt-gutter-xs">
              © 2026 WinterWear PK
            </span>
          </div>

          <div className="col-span-3 flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-lg text-golden-yellow mb-gutter-xs">Store Links</h3>
            <a href="/" onClick={(e) => handleLink(e, '/')} className="font-body text-body-md text-on-primary/90 hover:text-on-primary">
              Home
            </a>
            <a href="/about" onClick={(e) => handleLink(e, '/about')} className="font-body text-body-md text-on-primary/90 hover:text-on-primary">
              About
            </a>
            <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="font-body text-body-md text-on-primary/90 hover:text-on-primary">
              Contact
            </a>
            <a href="/track" onClick={(e) => handleLink(e, '/track')} className="font-body text-body-md text-on-primary/90 hover:text-on-primary">
              Track Order
            </a>
            <a href="/admin/login" onClick={(e) => handleLink(e, '/admin/login')} className="font-body text-label-md text-teal-cyan hover:underline pt-gutter-xs">
              Admin Panel
            </a>
          </div>

          <div className="col-span-3 flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-lg text-golden-yellow mb-gutter-xs">Contact</h3>
            <p className="font-body text-body-md text-on-primary/90 tabular-nums">
              WhatsApp: {settings.storePhone}
            </p>
            <p className="font-body text-body-md text-on-primary/90">{settings.storeEmail}</p>
            <p className="font-body text-body-md text-on-primary/90">{settings.storeAddress}</p>
          </div>

          <div className="col-span-2 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-lg text-golden-yellow">Follow Us</h3>
            <div className="flex items-center gap-gutter-sm">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="text-on-primary/80 hover:text-on-primary"
              >
                <FacebookSvg />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="text-on-primary/80 hover:text-on-primary"
              >
                <InstagramSvg />
              </a>
              <a
                href={quickWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="text-whatsapp-green hover:opacity-90"
              >
                <WhatsAppSvg />
              </a>
            </div>
          </div>
        </div>

        {/* Mobile Footer */}
        <div className="lg:hidden px-gutter-md py-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-headline-sm text-on-primary">
              Winter<span className="text-golden-yellow">Wear</span>
            </span>
            <p className="font-body text-body-md text-on-primary/80">
              Built for Pakistani winters. Cash on Delivery nationwide.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-lg text-golden-yellow">Quick Links</h3>
              <a href="/" onClick={(e) => handleLink(e, '/')} className="font-body text-body-md text-on-primary/90">
                Home
              </a>
              <a href="/about" onClick={(e) => handleLink(e, '/about')} className="font-body text-body-md text-on-primary/90">
                About
              </a>
              <a href="/contact" onClick={(e) => handleLink(e, '/contact')} className="font-body text-body-md text-on-primary/90">
                Contact
              </a>
              <a href="/track" onClick={(e) => handleLink(e, '/track')} className="font-body text-body-md text-on-primary/90">
                Track Order
              </a>
              <a href="/admin/login" onClick={(e) => handleLink(e, '/admin/login')} className="font-body text-label-md text-teal-cyan">
                Admin Panel
              </a>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-lg text-golden-yellow">Reach Us</h3>
              <p className="font-body text-body-md text-on-primary/90 tabular-nums">{settings.storePhone}</p>
              <p className="font-body text-body-md text-on-primary/90">{settings.storeAddress}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-gutter-md border-t border-on-primary/20">
            <span className="font-body text-label-md text-on-primary/70">© 2026 WinterWear PK</span>
            <div className="flex items-center gap-gutter-sm">
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-on-primary/80 hover:text-on-primary">
                <FacebookSvg />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-on-primary/80 hover:text-on-primary">
                <InstagramSvg />
              </a>
              <a href={quickWhatsAppUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="text-whatsapp-green hover:opacity-90">
                <WhatsAppSvg />
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <button
        type="button"
        onClick={() => navigate('/whatsapp-confirm')}
        aria-label="Order via WhatsApp"
        className="fixed bottom-5 right-5 lg:bottom-6 lg:right-6 z-50 inline-flex items-center justify-center w-14 h-14 rounded-full bg-whatsapp-green-dark text-on-primary shadow-xl hover:scale-105 transition-transform duration-state-change"
      >
        <WhatsAppSvg className="w-7 h-7 fill-current" />
      </button>
    </div>
  );
}
