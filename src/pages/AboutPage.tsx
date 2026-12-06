import React from 'react';
import { useStore } from '@/src/context/StoreContext';
import { STORE_IMAGES } from '@/src/data/seedCatalog';

export function AboutPage() {
  const { navigate } = useStore();

  return (
    <main className="flex-1 flex flex-col gap-gutter-xl lg:gap-section pb-section">
        {/* Editorial Hero */}
        <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl pt-gutter-lg lg:pt-gutter-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <div className="inline-flex items-center">
                <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-golden-yellow text-on-surface font-label text-label-md lg:text-label-lg">
                  Men&apos;s Winterwear
                </span>
              </div>
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-primary text-balance">
                Built for Warmth &amp; Everyday Style
              </h1>
              <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
                WinterWear is a Pakistani men&apos;s winter clothing store focused on dependable outerwear, knitwear, and everyday cold-weather layers with clear PKR pricing.
              </p>
              <div className="pt-gutter-xs">
                <a
                  href="/category/all"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/category/all');
                  }}
                  className="inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-label-lg px-gutter-xl py-gutter-md rounded-full shadow-md hover:bg-warm-orange"
                >
                  <span>Shop Collection</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 h-72 lg:h-[420px] rounded-xl overflow-hidden bg-surface-container-low relative">
              <div className="absolute top-4 right-4 lg:top-6 lg:right-6 w-32 h-40 lg:w-44 lg:h-56 rounded-md bg-teal-cyan opacity-90" aria-hidden="true" />
              <img
                src={STORE_IMAGES.heroNavyJacketImg}
                alt="Male model wearing deep navy winter jacket"
                className="relative z-10 w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </section>

        {/* Our Focus & Quality */}
        <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl grid grid-cols-1 md:grid-cols-2 gap-gutter-lg lg:gap-gutter-xl items-stretch">
          <article className="h-full bg-surface-container-low rounded-md p-gutter-lg lg:p-gutter-xl border border-outline-variant/40 flex flex-col gap-gutter-sm">
            <span className="material-symbols-outlined text-display-lg text-secondary" aria-hidden="true">
              checkroom
            </span>
            <h2 className="font-headline text-headline-sm text-primary">Our Focus</h2>
            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
              We focus strictly on men&apos;s winter essentials—from insulated puffer jackets and wool overcoats to breathable sweaters and winter trousers.
            </p>
          </article>

          <article className="h-full bg-surface-container-low rounded-md p-gutter-lg lg:p-gutter-xl border border-outline-variant/40 flex flex-col gap-gutter-sm">
            <span className="material-symbols-outlined text-display-lg text-tertiary" aria-hidden="true">
              verified
            </span>
            <h2 className="font-headline text-headline-sm text-primary">Quality &amp; Comfort</h2>
            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Every piece is chosen for practical warmth, clean tailoring, and comfortable layering across mild city evenings and colder northern weather.
            </p>
          </article>
        </section>

        {/* Winterwear Collection */}
        <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl flex flex-col gap-gutter-md lg:gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-primary">Winterwear Collection</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <article
              onClick={() => navigate('/category/jackets')}
              className="cursor-pointer h-full rounded-md overflow-hidden bg-surface-container-low border border-outline-variant/40 flex flex-col hover:shadow-md transition-shadow"
            >
              <img
                src={STORE_IMAGES.pufferJacketImg}
                alt="Men's winter jackets and coats"
                className="w-full h-56 object-cover object-top"
              />
              <div className="p-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-lg text-primary">Jackets &amp; Coats</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Puffers, wool overcoats, and bomber silhouettes.
                </p>
              </div>
            </article>
            <article
              onClick={() => navigate('/category/sweaters')}
              className="cursor-pointer h-full rounded-md overflow-hidden bg-surface-container-low border border-outline-variant/40 flex flex-col hover:shadow-md transition-shadow"
            >
              <img
                src={STORE_IMAGES.cableSweaterImg}
                alt="Men's cable-knit sweaters"
                className="w-full h-56 object-cover object-top"
              />
              <div className="p-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-lg text-primary">Sweaters &amp; Fleece</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Cable-knit crewnecks and half-zip fleece layers.
                </p>
              </div>
            </article>
            <article
              onClick={() => navigate('/category/trousers')}
              className="cursor-pointer h-full rounded-md overflow-hidden bg-surface-container-low border border-outline-variant/40 flex flex-col hover:shadow-md transition-shadow"
            >
              <img
                src={STORE_IMAGES.woolOvercoatImg}
                alt="Men's winter trousers and waistcoats"
                className="w-full h-56 object-cover object-top"
              />
              <div className="p-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-lg text-primary">Trousers &amp; Essentials</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Brushed fleece joggers, quilted waistcoats, and cold-weather gear.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* How to Order */}
        <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl">
          <div className="bg-primary text-on-primary rounded-xl p-gutter-lg lg:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-center">
            <div className="lg:col-span-8 flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-golden-yellow">How to Order</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
                <div className="flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-headline-sm text-teal-cyan shrink-0" aria-hidden="true">
                    shopping_bag
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-md text-on-primary">Website COD Checkout</h3>
                    <p className="font-body text-body-md text-on-primary/85">
                      Place your order online and pay via Cash on Delivery nationwide.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-headline-sm text-whatsapp-green shrink-0" aria-hidden="true">
                    chat
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-md text-on-primary">WhatsApp Ordering</h3>
                    <p className="font-body text-body-md text-on-primary/85">
                      Send your cart directly to our team to confirm sizing and dispatch.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <a
                href="/category/all"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/category/all');
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-label-lg px-gutter-xl py-gutter-md rounded-full shadow-md hover:bg-warm-orange"
              >
                <span>Shop Collection</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </a>
            </div>
          </div>
        </section>
    </main>
  );
}
