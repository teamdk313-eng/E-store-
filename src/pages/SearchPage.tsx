import React, { useMemo, useState } from 'react';
import { ProductCard } from '@/src/components/ProductCard';
import { useStore } from '@/src/context/StoreContext';
import type { CategoryName } from '@/src/types/store';
import { filterAndSortProducts, type PriceBucket, type SortOption } from '@/src/utils/storeLogic';

export function SearchPage() {
  const { products } = useStore();
  const [query, setQuery] = useState('Jacket');
  const [submittedQuery, setSubmittedQuery] = useState('Jacket');
  const [selectedCategories, setSelectedCategories] = useState<CategoryName[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [priceBucket, setPriceBucket] = useState<PriceBucket>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [forcedState, setForcedState] = useState<'auto' | 'loading' | 'empty'>('auto');

  const toggleCategory = (cat: CategoryName) => {
    setForcedState('auto');
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const toggleSize = (size: string) => {
    setForcedState('auto');
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  };

  const toggleColor = (color: string) => {
    setForcedState('auto');
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color],
    );
  };

  const clearFilters = () => {
    setQuery('');
    setSubmittedQuery('');
    setSelectedCategories([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setPriceBucket('all');
    setInStockOnly(false);
    setForcedState('auto');
  };

  const results = useMemo(
    () =>
      filterAndSortProducts(products, {
        searchQuery: submittedQuery,
        categories: selectedCategories,
        sizes: selectedSizes,
        colors: selectedColors,
        priceBucket,
        inStockOnly,
        sortBy,
      }),
    [products, submittedQuery, selectedCategories, selectedSizes, selectedColors, priceBucket, inStockOnly, sortBy],
  );

  const effectiveViewState: 'results' | 'loading' | 'empty' =
    forcedState === 'loading'
      ? 'loading'
      : forcedState === 'empty' || results.length === 0
      ? 'empty'
      : 'results';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForcedState('loading');
    setSubmittedQuery(query);
    window.setTimeout(() => setForcedState('auto'), 220);
  };

  const allCategories: CategoryName[] = [
    'Jackets & Coats',
    'Sweaters & Jerseys',
    'Accessories',
    'Trousers & Waistcoats',
  ];

  return (
    <main className="flex-1 max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl pb-section flex flex-col gap-gutter-lg lg:gap-gutter-xl">
      {/* Search Bar + Summary Row */}
      <section className="flex flex-col gap-gutter-md">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-gutter-sm">
          <div className="relative flex-1">
            <span
              className="material-symbols-outlined text-title-lg text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSubmittedQuery(e.target.value);
                setForcedState('auto');
              }}
              aria-label="Search winterwear"
              placeholder="Search jackets, sweaters, overcoats..."
              className="w-full pl-12 pr-gutter-md py-gutter-sm rounded-full border border-outline-variant bg-surface-container-low font-body text-body-md lg:text-body-lg text-on-surface focus:border-primary focus:ring-primary"
            />
          </div>
          <button
            type="submit"
            className="px-gutter-lg lg:px-gutter-xl py-gutter-sm rounded-full bg-secondary text-on-secondary font-label text-label-md lg:text-label-lg hover:bg-warm-orange"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-sm lg:text-headline-md text-primary">
              {results.length} {results.length === 1 ? 'result' : 'results'}
              {submittedQuery.trim() ? ` for "${submittedQuery.trim()}"` : ''}
            </h1>
            <div className="flex items-center gap-gutter-xs" role="tablist" aria-label="Search view states">
              {(
                [
                  { id: 'results', label: 'Results' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'empty', label: 'Empty' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={effectiveViewState === t.id}
                  onClick={() => setForcedState(t.id === 'results' ? 'auto' : t.id)}
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
                    effectiveViewState === t.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <label htmlFor="sort-search" className="font-label text-label-md text-on-surface-variant">
              Sort by:
            </label>
            <select
              id="sort-search"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-full border border-outline-variant bg-surface px-gutter-md py-gutter-xs font-label text-label-md text-on-surface"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Mobile Quick Filter Chips */}
        <div className="lg:hidden flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs">
          {allCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => toggleCategory(cat)}
              className={`shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
                selectedCategories.includes(cat)
                  ? 'bg-secondary text-on-secondary'
                  : 'bg-surface-container-low text-on-surface border border-outline-variant'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Filters Sidebar + Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Desktop Filters Sidebar */}
        <aside className="hidden lg:flex lg:col-span-3 bg-surface-container-low rounded-md p-gutter-lg border border-outline-variant/40 flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-primary">Filters</h2>
            <button
              type="button"
              onClick={clearFilters}
              className="font-label text-label-md text-secondary hover:underline"
            >
              Clear All
            </button>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-lg text-on-surface">Category</h3>
            {allCategories.map((cat) => (
              <label key={cat} className="flex items-center gap-gutter-xs font-body text-body-md text-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(cat)}
                  onChange={() => toggleCategory(cat)}
                  className="rounded text-secondary focus:ring-secondary"
                />
                <span>{cat}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-lg text-on-surface">Size</h3>
            <div className="flex flex-wrap gap-gutter-xs">
              {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${
                    selectedSizes.includes(sz)
                      ? 'bg-secondary text-on-secondary'
                      : 'border border-outline-variant bg-surface text-on-surface'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-lg text-on-surface">Color</h3>
            {['Deep Navy', 'Charcoal Grey', 'Olive', 'Rust Orange'].map((clr) => (
              <label key={clr} className="flex items-center gap-gutter-xs font-body text-body-md text-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedColors.includes(clr)}
                  onChange={() => toggleColor(clr)}
                  className="rounded text-secondary focus:ring-secondary"
                />
                <span>{clr}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-lg text-on-surface">Price (PKR)</h3>
            {(
              [
                { id: 'all', label: 'Any Price' },
                { id: 'under-2000', label: 'Under PKR 2,000' },
                { id: '2000-5000', label: 'PKR 2,000 – 5,000' },
                { id: 'above-5000', label: 'Above PKR 5,000' },
              ] as { id: PriceBucket; label: string }[]
            ).map((pb) => (
              <label key={pb.id} className="flex items-center gap-gutter-xs font-body text-body-md text-on-surface-variant cursor-pointer">
                <input
                  type="radio"
                  name="price-bucket"
                  checked={priceBucket === pb.id}
                  onChange={() => {
                    setForcedState('auto');
                    setPriceBucket(pb.id);
                  }}
                  className="text-secondary focus:ring-secondary"
                />
                <span>{pb.label}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-lg text-on-surface">Availability</h3>
            <label className="flex items-center gap-gutter-xs font-body text-body-md text-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setForcedState('auto');
                  setInStockOnly(e.target.checked);
                }}
                className="rounded text-secondary focus:ring-secondary"
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        {/* Results Area */}
        <div className="lg:col-span-9">
          {effectiveViewState === 'results' && (
            <section className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-sm lg:gap-gutter-lg items-stretch">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} actionMode="view-details" />
              ))}
            </section>
          )}

          {effectiveViewState === 'loading' && (
            <section className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-sm lg:gap-gutter-lg">
              {[1, 2, 3].map((k) => (
                <div
                  key={k}
                  className="rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm animate-pulse"
                >
                  <div className="h-44 lg:h-60 rounded-sm bg-surface-container-high" />
                  <div className="h-5 w-3/4 rounded-sm bg-surface-container-high" />
                  <div className="h-6 w-1/2 rounded-sm bg-surface-container-high" />
                  <div className="h-10 w-full rounded-full bg-surface-container-high" />
                </div>
              ))}
            </section>
          )}

          {effectiveViewState === 'empty' && (
            <section className="bg-surface-container-low rounded-md p-gutter-xl border border-outline-variant/40 flex flex-col items-center gap-gutter-md text-center">
              <span className="material-symbols-outlined text-display-lg text-on-surface-variant" aria-hidden="true">
                search_off
              </span>
              <h2 className="font-headline text-headline-sm text-primary">No Matching Products</h2>
              <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
                No winterwear items matched your active filters. Reset filters or try searching for &quot;Sweater&quot; or &quot;Overcoat&quot;.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-gutter-xl py-gutter-sm rounded-full bg-secondary text-on-secondary font-label text-label-lg"
              >
                Clear Filters
              </button>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
