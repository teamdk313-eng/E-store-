import React, { useMemo, useState } from 'react';
import { ProductCard } from '@/src/components/ProductCard';
import { useStore } from '@/src/context/StoreContext';
import type { CategoryName } from '@/src/types/store';
import {
  filterAndSortProducts,
  type PriceBucket,
  type SortOption,
} from '@/src/utils/storeLogic';

interface CategoryPageProps {
  slug: string;
}

function resolveCategoryHeading(slug: string): {
  title: string;
  filterCategory: CategoryName | 'All' | 'New Arrivals' | 'Sale';
} {
  switch (slug) {
    case 'jackets':
      return { title: 'Jackets & Coats', filterCategory: 'Jackets & Coats' };
    case 'sweaters':
      return { title: 'Sweaters & Jerseys', filterCategory: 'Sweaters & Jerseys' };
    case 'accessories':
      return { title: 'Accessories', filterCategory: 'Accessories' };
    case 'trousers':
      return { title: 'Trousers & Waistcoats', filterCategory: 'Trousers & Waistcoats' };
    case 'new-arrivals':
      return { title: 'New Arrivals', filterCategory: 'New Arrivals' };
    case 'sale':
      return { title: 'Winter Sale', filterCategory: 'Sale' };
    default:
      return { title: 'All Categories', filterCategory: 'All' };
  }
}

export function CategoryPage({ slug }: CategoryPageProps) {
  const { products, navigate } = useStore();
  const [priceBucket, setPriceBucket] = useState<PriceBucket>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);

  const { title, filterCategory } = resolveCategoryHeading(slug);

  const filtered = useMemo(
    () =>
      filterAndSortProducts(products, {
        category: filterCategory,
        priceBucket,
        sortBy,
      }),
    [products, filterCategory, priceBucket, sortBy],
  );

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const categoryTabs = [
    { label: 'All Categories', to: '/category/all', active: slug === 'all' },
    { label: 'Jackets & Coats', to: '/category/jackets', active: slug === 'jackets' },
    { label: 'Sweaters & Jerseys', to: '/category/sweaters', active: slug === 'sweaters' },
    { label: 'Accessories', to: '/category/accessories', active: slug === 'accessories' },
    { label: 'Trousers & Waistcoats', to: '/category/trousers', active: slug === 'trousers' },
  ];

  return (
    <main id="top" className="flex-1 flex flex-col gap-gutter-lg lg:gap-gutter-xl pb-section">
      {/* Colorful Page Title Bar */}
      <section className="bg-primary text-on-primary relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl relative z-10 flex flex-wrap items-center justify-between gap-gutter-md lg:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs text-on-primary/80 font-body text-label-md">
              <button type="button" onClick={() => navigate('/')} className="hover:text-on-primary">
                Home
              </button>
              <span aria-hidden="true">&gt;</span>
              <span className="text-golden-yellow">{title}</span>
            </nav>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary">
              {title}
            </h1>
          </div>

          <span className="inline-flex items-center px-gutter-lg py-gutter-sm rounded-full bg-golden-yellow text-on-surface font-label text-label-md lg:text-label-lg tabular-nums">
            {filtered.length} Products
          </span>
        </div>
        <div
          className="absolute right-8 lg:right-24 -top-10 w-32 h-32 lg:w-44 lg:h-44 rounded-full bg-warm-orange opacity-85"
          aria-hidden="true"
        />
        <div
          className="absolute right-36 lg:right-64 -bottom-10 w-20 h-20 lg:w-28 lg:h-28 rounded-md bg-teal-cyan opacity-85 rotate-12"
          aria-hidden="true"
        />
      </section>

      {/* Category Switcher Strip */}
      {slug !== 'new-arrivals' && slug !== 'sale' && (
        <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs">
          {categoryTabs.map((tab) => (
            <button
              key={tab.to}
              type="button"
              onClick={() => {
                setPage(1);
                navigate(tab.to);
              }}
              className={`shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors ${
                tab.active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </section>
      )}

      {/* Filter Bar + Sort */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md lg:gap-gutter-lg">
        <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm overflow-x-auto pb-gutter-xs lg:pb-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'under-2000', label: 'Under PKR 2000' },
              { id: '2000-5000', label: 'PKR 2000-5000' },
              { id: 'above-5000', label: 'Above PKR 5000' },
            ] as { id: PriceBucket; label: string }[]
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setPriceBucket(b.id);
                setPage(1);
              }}
              className={`shrink-0 px-gutter-md lg:px-gutter-lg py-gutter-xs rounded-full font-label text-label-md lg:text-label-lg transition-colors ${
                priceBucket === b.id
                  ? 'bg-secondary text-on-secondary'
                  : 'bg-surface-container-low text-on-surface border border-outline-variant/60 hover:bg-surface-container'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-gutter-sm self-start lg:self-auto">
          <label htmlFor="sort-category" className="font-label text-label-md lg:text-label-lg text-on-surface-variant">
            Sort by
          </label>
          <select
            id="sort-category"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-xs font-label text-label-md lg:text-label-lg text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="newest">Newest</option>
            <option value="price-asc">Price Low-High</option>
            <option value="price-desc">Price High-Low</option>
            <option value="best-selling">Best Selling</option>
          </select>
        </div>
      </section>

      {/* Product Grid */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl">
        {paginated.length === 0 ? (
          <div className="bg-surface-container-low rounded-md p-gutter-xl border border-outline-variant/40 flex flex-col items-center gap-gutter-md text-center">
            <span className="material-symbols-outlined text-display-lg text-on-surface-variant" aria-hidden="true">
              inventory_2
            </span>
            <h2 className="font-headline text-headline-sm text-primary">No Products Match This Filter</h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Try resetting your price filter or exploring all WinterWear categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setPriceBucket('all');
                navigate('/category/all');
              }}
              className="px-gutter-xl py-gutter-sm rounded-full bg-secondary text-on-secondary font-label text-label-lg"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-lg items-stretch">
            {paginated.map((product) => (
              <ProductCard key={product.id} product={product} actionMode="view-details" />
            ))}
          </div>
        )}
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav aria-label="Pagination" className="max-w-7xl mx-auto w-full px-gutter-xl flex items-center justify-center gap-gutter-sm">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="w-10 h-10 rounded-full border border-outline-variant text-on-surface-variant flex items-center justify-center hover:bg-surface-container-low disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              chevron_left
            </span>
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
            <button
              key={num}
              type="button"
              aria-current={num === currentPage ? 'page' : undefined}
              onClick={() => setPage(num)}
              className={`w-10 h-10 rounded-full font-label text-label-lg tabular-nums ${
                num === currentPage
                  ? 'bg-secondary text-on-secondary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="w-10 h-10 rounded-full border border-outline-variant text-on-surface flex items-center justify-center hover:bg-surface-container-low disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </nav>
      )}
    </main>
  );
}
