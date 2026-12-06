import React from 'react';
import { ProductCard } from '@/src/components/ProductCard';
import { FacebookSvg, InstagramSvg, WhatsAppSvg } from '@/src/components/StoreChrome';
import { useStore } from '@/src/context/StoreContext';
import { STORE_IMAGES } from '@/src/data/seedCatalog';
import { buildWhatsAppUrl } from '@/src/utils/storeLogic';

export function HomePage() {
  const { products, navigate, settings } = useStore();

  const jacketCount = products.filter((p) => p.category === 'Jackets & Coats').length;
  const sweaterCount = products.filter((p) => p.category === 'Sweaters & Jerseys').length;
  const trousersCount = products.filter((p) => p.category === 'Trousers & Waistcoats').length;

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 4);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 4);

  const waChatUrl = buildWhatsAppUrl(
    settings.storeWhatsAppDigits,
    'Assalam-o-Alaikum WinterWear PK! I would like to explore your Men Winter Collection.',
  );

  return (
    <main id="top" className="flex-1 flex flex-col gap-gutter-xl lg:gap-section pb-section">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl pt-gutter-md lg:pt-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-center">
          {/* LEFT: Male Model + Geometric Shapes */}
          <div className="lg:col-span-6 relative h-80 lg:h-[480px] rounded-md lg:rounded-xl bg-surface-container-low overflow-hidden flex items-end justify-center">
            <div
              className="absolute top-5 right-5 lg:top-8 lg:right-8 w-36 h-48 lg:w-56 lg:h-72 rounded-md bg-teal-cyan opacity-95"
              aria-hidden="true"
            />
            <svg
              className="absolute bottom-4 left-4 lg:bottom-6 lg:left-6 w-40 h-40 lg:w-60 lg:h-60"
              viewBox="0 0 100 100"
              aria-hidden="true"
            >
              <polygon points="10,90 55,10 95,90" fill="#E8471A" />
            </svg>
            <img
              src={STORE_IMAGES.heroNavyJacketImg}
              alt="Confident male model wearing a tailored deep navy winter jacket"
              className="relative z-10 h-76 lg:h-[440px] w-auto object-contain object-bottom rounded-md"
            />
          </div>

          {/* RIGHT: Headline, Badges, Social, CTA */}
          <div className="lg:col-span-6 flex flex-col gap-gutter-sm lg:gap-gutter-md">
            <div className="flex items-center">
              <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-golden-yellow text-on-surface font-label text-label-md lg:text-label-lg">
                Winter Collection
              </span>
            </div>

            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-primary text-balance">
              STAY WARM. STAY STYLISH.
            </h1>

            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Premium men&apos;s winter collection — Jackets, Coats, Jerseys &amp; more.
            </p>

            {/* CTA + Social Icons */}
            <div className="flex items-center justify-between lg:justify-start gap-gutter-md lg:gap-gutter-lg pt-gutter-sm lg:pt-gutter-md">
              <button
                type="button"
                onClick={() => navigate('/category/all')}
                className="inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-label-lg lg:text-title-md px-gutter-xl py-gutter-sm lg:py-gutter-md rounded-full shadow-lg hover:bg-warm-orange transition-colors duration-state-change"
              >
                <span>Shop Now</span>
                <span className="material-symbols-outlined text-title-md lg:text-title-lg" aria-hidden="true">
                  arrow_forward
                </span>
              </button>

              <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm">
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WinterWear on Facebook"
                  className="inline-flex items-center justify-center w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-surface-container-low text-primary hover:bg-surface-container transition-colors"
                >
                  <FacebookSvg className="w-4 h-4 lg:w-5 lg:h-5 fill-current" />
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WinterWear on Instagram"
                  className="inline-flex items-center justify-center w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-surface-container-low text-primary hover:bg-surface-container transition-colors"
                >
                  <InstagramSvg className="w-4 h-4 lg:w-5 lg:h-5 fill-current" />
                </a>
                <a
                  href={waChatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  className="inline-flex items-center justify-center w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-whatsapp-green-dark text-on-primary hover:opacity-90 transition-opacity"
                >
                  <WhatsAppSvg className="w-4 h-4 lg:w-5 lg:h-5 fill-current" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Cards Row (4 cards, colorful) */}
      <section id="categories" className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl flex flex-col gap-gutter-md lg:gap-gutter-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Shop by Category
          </h2>
          <button
            type="button"
            onClick={() => navigate('/category/all')}
            className="font-label text-label-md lg:text-label-lg text-secondary hover:underline"
          >
            View All
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-lg items-stretch">
          {/* Card 1: Dark Navy */}
          <button
            type="button"
            onClick={() => navigate('/category/jackets')}
            className="text-left h-full bg-primary text-on-primary rounded-md shadow-md overflow-hidden flex flex-col justify-between hover:-translate-y-1 transition-transform duration-state-change"
          >
            <div className="h-28 lg:h-44 w-full overflow-hidden">
              <img
                src={STORE_IMAGES.pufferJacketImg}
                alt="Male model in winter jacket"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="p-gutter-sm lg:p-gutter-md flex items-center justify-between gap-gutter-sm w-full">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-label-md lg:text-title-lg text-on-primary">
                  Jackets &amp; Coats
                </h3>
                <span className="font-body text-label-md lg:text-body-md text-on-primary/80">
                  {jacketCount} Styles
                </span>
              </div>
              <span className="hidden lg:inline-block material-symbols-outlined text-title-lg" aria-hidden="true">
                arrow_forward
              </span>
            </div>
          </button>

          {/* Card 2: Teal */}
          <button
            type="button"
            onClick={() => navigate('/category/sweaters')}
            className="text-left h-full bg-tertiary text-on-tertiary rounded-md shadow-md overflow-hidden flex flex-col justify-between border-b-4 border-teal-cyan hover:-translate-y-1 transition-transform duration-state-change"
          >
            <div className="h-28 lg:h-44 w-full overflow-hidden">
              <img
                src={STORE_IMAGES.cableSweaterImg}
                alt="Male model in knit winter sweater"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="p-gutter-sm lg:p-gutter-md flex items-center justify-between gap-gutter-sm w-full">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-label-md lg:text-title-lg text-on-tertiary">
                  Sweaters &amp; Jerseys
                </h3>
                <span className="font-body text-label-md lg:text-body-md text-on-tertiary/80">
                  {sweaterCount} Styles
                </span>
              </div>
              <span className="hidden lg:inline-block material-symbols-outlined text-title-lg" aria-hidden="true">
                arrow_forward
              </span>
            </div>
          </button>

          {/* Card 3: Orange */}
          <button
            type="button"
            onClick={() => navigate('/category/accessories')}
            className="text-left h-full bg-secondary text-on-secondary rounded-md shadow-md overflow-hidden flex flex-col justify-between border-b-4 border-warm-orange hover:-translate-y-1 transition-transform duration-state-change"
          >
            <div className="h-28 lg:h-44 w-full overflow-hidden">
              <img
                src={STORE_IMAGES.winterAccessoriesImg}
                alt="Men winter muffler, cap, and wool socks"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-gutter-sm lg:p-gutter-md flex items-center justify-between gap-gutter-sm w-full">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-label-md lg:text-title-lg text-on-secondary">
                  Accessories
                </h3>
                <span className="font-body text-label-md lg:text-body-md text-on-secondary/90">
                  Mufflers, Caps &amp; Socks
                </span>
              </div>
              <span className="hidden lg:inline-block material-symbols-outlined text-title-lg" aria-hidden="true">
                arrow_forward
              </span>
            </div>
          </button>

          {/* Card 4: Golden */}
          <button
            type="button"
            onClick={() => navigate('/category/trousers')}
            className="text-left h-full bg-golden-yellow text-on-surface rounded-md shadow-md overflow-hidden flex flex-col justify-between hover:-translate-y-1 transition-transform duration-state-change"
          >
            <div className="h-28 lg:h-44 w-full overflow-hidden">
              <img
                src={STORE_IMAGES.woolOvercoatImg}
                alt="Male model wearing winter waistcoat and formal trousers"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="p-gutter-sm lg:p-gutter-md flex items-center justify-between gap-gutter-sm w-full">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-label-md lg:text-title-lg text-on-surface">
                  Trousers &amp; Waistcoats
                </h3>
                <span className="font-body text-label-md lg:text-body-md text-on-surface/80">
                  {trousersCount} Styles
                </span>
              </div>
              <span className="hidden lg:inline-block material-symbols-outlined text-title-lg" aria-hidden="true">
                arrow_forward
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Featured Products Section */}
      <section id="featured" className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl flex flex-col gap-gutter-md lg:gap-gutter-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Best Sellers This Winter
          </h2>
          <button
            type="button"
            onClick={() => navigate('/sale')}
            className="font-label text-label-md lg:text-label-lg text-secondary hover:underline"
          >
            View Winter Sale
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-lg items-stretch">
          {displayProducts.map((product) => (
            <ProductCard key={product.id} product={product} actionMode="add-to-cart" />
          ))}
        </div>
      </section>
    </main>
  );
}
