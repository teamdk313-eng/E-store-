import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/src/components/AdminLayout';
import { useStore } from '@/src/context/StoreContext';
import { STORE_IMAGES } from '@/src/data/seedCatalog';
import type { CategoryName, Product } from '@/src/types/store';
import { formatPKR } from '@/src/utils/storeLogic';

type ProductAdminView = 'list' | 'form' | 'delete' | 'empty';

const CATEGORY_OPTIONS: CategoryName[] = [
  'Jackets & Coats',
  'Sweaters & Jerseys',
  'Accessories',
  'Trousers & Waistcoats',
];

const IMAGE_PRESETS = [
  { label: 'Puffer Jacket', url: STORE_IMAGES.pufferJacketImg },
  { label: 'Wool Overcoat', url: STORE_IMAGES.woolOvercoatImg },
  { label: 'Cable-Knit Sweater', url: STORE_IMAGES.cableSweaterImg },
  { label: 'Fleece Bomber', url: STORE_IMAGES.fleeceBomberImg },
  { label: 'Navy Jacket Model', url: STORE_IMAGES.heroNavyJacketImg },
  { label: 'Winter Accessories', url: STORE_IMAGES.winterAccessoriesImg },
];

export function AdminProductsPage() {
  const { products, saveProduct, deleteProduct, showToast, adminLoading } = useStore();
  const [view, setView] = useState<ProductAdminView>('list');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [stockFilter, setStockFilter] = useState<string>('All');
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryName>('Jackets & Coats');
  const [price, setPrice] = useState('5500');
  const [salePrice, setSalePrice] = useState('');
  const [stock, setStock] = useState('12');
  const [sizesStr, setSizesStr] = useState('M, L, XL');
  const [colorsStr, setColorsStr] = useState('Deep Navy, Charcoal Grey');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(STORE_IMAGES.pufferJacketImg);
  const [badge, setBadge] = useState<'New' | 'Sale' | 'Best Seller' | ''>('New');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (stockFilter === 'In Stock' && p.stock <= 0) return false;
      if (stockFilter === 'Low Stock' && p.stock > 8) return false;
      if (q && !`${p.name} ${p.category} ${p.colors.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categoryFilter, products, search, stockFilter]);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleProducts = filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddForm = () => {
    setEditingId(undefined);
    setName('');
    setCategory('Jackets & Coats');
    setPrice('4500');
    setSalePrice('');
    setStock('10');
    setSizesStr('M, L, XL');
    setColorsStr('Deep Navy, Charcoal Grey');
    setDescription('Heavy-weight men’s winter essential tailored for cold Pakistani evenings.');
    setImageUrl(STORE_IMAGES.pufferJacketImg);
    setBadge('New');
    setView('form');
  };

  const openEditForm = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setPrice(String(product.price));
    setSalePrice(product.salePrice ? String(product.salePrice) : '');
    setStock(String(product.stock));
    setSizesStr(product.sizes.join(', '));
    setColorsStr(product.colors.join(', '));
    setDescription(product.description);
    setImageUrl(product.imageUrl);
    setBadge(product.badge || '');
    setView('form');
  };

  const openDeleteConfirm = (product: Product) => {
    setDeleteTarget(product);
    setView('delete');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(100, Number(price) || 0);
    const numericSale = salePrice.trim() ? Number(salePrice) : null;
    if (!name.trim()) {
      showToast('Product name is required');
      return;
    }

    await saveProduct({
      id: editingId,
      name: name.trim(),
      category,
      description: description.trim() || `${name.trim()} — WinterWear PK.`,
      price: numericPrice,
      salePrice: numericSale && numericSale > 0 && numericSale < numericPrice ? numericSale : null,
      sizes: sizesStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors: colorsStr
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      stock: Math.max(0, Number(stock) || 0),
      imageUrl: imageUrl.trim() || STORE_IMAGES.pufferJacketImg,
      gallery: [imageUrl.trim() || STORE_IMAGES.pufferJacketImg],
      badge: badge || null,
      isFeatured: true,
      isNewArrival: badge === 'New',
    });

    setView('list');
  };

  const handleConfirmDelete = async () => {
    const target = deleteTarget || products[0];
    if (target) {
      await deleteProduct(target.id);
    }
    setDeleteTarget(null);
    setView('list');
  };

  const effectiveView: ProductAdminView =
    view === 'list' && filteredProducts.length === 0 ? 'empty' : view;

  if (adminLoading) {
    return (
      <AdminLayout title="Product Management" subtitle="Catalog pricing, sizes, and inventory">
        <div className="h-16 rounded-md admin-skeleton" />
        <div className="h-96 rounded-md admin-skeleton" />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Product Management"
      subtitle="Manage catalog items, seasonal PKR pricing, and winter stock levels"
      badgeText={`${products.length} Items`}
      headerActions={
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-2 bg-secondary text-on-secondary font-label text-label-md px-5 py-2 rounded-full shadow-sm hover:bg-warm-orange transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add_circle
          </span>
          <span>Add New Product</span>
        </button>
      }
    >
      {/* Mobile Header Row */}
      <section className="lg:hidden flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-headline text-headline-lg-mobile text-primary">Products</h1>
          <span className="font-label text-label-sm text-on-surface-variant">{products.length} Catalog Items</span>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-1.5 bg-secondary text-on-secondary font-label text-label-md px-4 py-2 rounded-full shadow-sm hover:bg-warm-orange transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Add Product</span>
        </button>
      </section>

      {/* Search, Filter & View Switcher Toolbar */}
      <section className="bg-surface rounded-md p-4 lg:p-5 border border-outline-variant/45 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 lg:max-w-xs">
            <span
              className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
                if (view === 'empty') setView('list');
              }}
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full pl-10 pr-4 py-2 rounded-full border border-outline-variant bg-surface-container-low font-body text-body-md focus:border-primary focus:bg-surface transition-colors"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-outline-variant bg-surface px-4 py-2 font-label text-label-md focus:border-primary"
          >
            <option value="All">All Categories</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by stock"
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-outline-variant bg-surface px-4 py-2 font-label text-label-md focus:border-primary"
          >
            <option value="All">All Stock</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock (≤ 8)</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => setView('list')}
            className={`shrink-0 px-4 py-2 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
              effectiveView === 'list'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
            }`}
          >
            Catalog ({filteredProducts.length})
          </button>
          <button
            type="button"
            onClick={() => (view === 'form' ? null : openAddForm())}
            className={`shrink-0 px-4 py-2 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
              effectiveView === 'form'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
            }`}
          >
            Add / Edit
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteTarget(filteredProducts[0] || products[0] || null);
              setView('delete');
            }}
            className={`shrink-0 px-4 py-2 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
              effectiveView === 'delete'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
            }`}
          >
            Delete Confirm
          </button>
          <button
            type="button"
            onClick={() => setView('empty')}
            className={`shrink-0 px-4 py-2 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
              effectiveView === 'empty'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
            }`}
          >
            Empty
          </button>
        </div>
      </section>

      {/* VIEW 1: Products Table (Desktop) + Cards (Mobile) */}
      {effectiveView === 'list' && (
        <>
          <section className="hidden lg:flex bg-surface rounded-md p-6 border border-outline-variant/45 shadow-sm flex-col gap-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/50">
                    <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant">Product</th>
                    <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant">Category</th>
                    <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant">Sizes &amp; Colors</th>
                    <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant text-right">Price</th>
                    <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant text-right">Sale Price</th>
                    <th className="py-2.5 px-4 font-label text-label-md text-on-surface-variant">Stock</th>
                    <th className="py-2.5 pl-4 font-label text-label-md text-on-surface-variant text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {visibleProducts.map((product) => {
                    const lowStock = product.stock <= 8;
                    return (
                      <tr key={product.id} className="hover:bg-surface-container-low/60 transition-colors">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="w-12 h-14 rounded-sm object-cover bg-surface-container-low shrink-0 border border-outline-variant/30"
                            />
                            <div className="min-w-0 flex flex-col">
                              <span className="font-title text-label-lg text-primary truncate">{product.name}</span>
                              {product.badge && (
                                <span className="font-label text-label-sm text-tertiary">{product.badge}</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-body text-body-md text-on-surface-variant whitespace-nowrap">
                          {product.category}
                        </td>
                        <td className="py-3 pr-4 font-body text-body-md text-on-surface-variant">
                          {product.sizes.join(', ')} · {product.colors[0]}
                        </td>
                        <td
                          className={`py-3 pr-4 font-body text-body-md tabular-nums text-right whitespace-nowrap ${
                            product.salePrice ? 'text-on-surface-variant line-through' : 'font-headline text-title-md text-primary'
                          }`}
                        >
                          {formatPKR(product.price)}
                        </td>
                        <td className="py-3 pr-4 font-headline text-title-md text-secondary tabular-nums text-right whitespace-nowrap">
                          {product.salePrice ? formatPKR(product.salePrice) : '—'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 font-label text-label-md tabular-nums ${
                              lowStock ? 'text-secondary' : 'text-whatsapp-green-dark'
                            }`}
                          >
                            <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                              {lowStock ? 'warning' : 'check_circle'}
                            </span>
                            <span>
                              {product.stock} {lowStock ? 'Low' : 'In Stock'}
                            </span>
                          </span>
                        </td>
                        <td className="py-3 pl-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(product)}
                              className="px-3.5 py-1.5 rounded-full bg-surface-container-low text-primary font-label text-label-md hover:bg-surface-container transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => openDeleteConfirm(product)}
                              className="px-3.5 py-1.5 rounded-full bg-warm-orange-tint text-secondary font-label text-label-md hover:opacity-90 transition-opacity"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-outline-variant/30">
              <span className="font-body text-label-md text-on-surface-variant tabular-nums">
                Showing {visibleProducts.length} of {filteredProducts.length} items
              </span>
              <nav aria-label="Pagination" className="flex items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    aria-current={safePage === pNum ? 'page' : undefined}
                    onClick={() => setPage(pNum)}
                    className={`w-9 h-9 rounded-full font-label text-label-md tabular-nums transition-colors ${
                      safePage === pNum
                        ? 'bg-secondary text-on-secondary'
                        : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
              </nav>
            </div>
          </section>

          {/* Mobile Cards */}
          <section className="lg:hidden flex flex-col gap-3">
            {visibleProducts.map((product) => (
              <article
                key={product.id}
                className="bg-surface rounded-md p-4 border border-outline-variant/45 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-20 rounded-sm object-cover shrink-0 bg-surface-container-low"
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <h2 className="font-title text-label-lg text-primary">{product.name}</h2>
                    <div className="flex items-baseline gap-2">
                      <span className="font-headline text-title-md text-secondary tabular-nums">
                        {formatPKR(product.salePrice || product.price)}
                      </span>
                      {product.salePrice && (
                        <span className="font-body text-label-md text-on-surface-variant line-through tabular-nums">
                          {formatPKR(product.price)}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-label-md text-on-surface-variant">
                      {product.category} · {product.sizes.join(', ')} · Stock: {product.stock}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 pt-2.5 border-t border-outline-variant/30">
                  <button
                    type="button"
                    onClick={() => openEditForm(product)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-surface-container-low text-primary font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      edit
                    </span>
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDeleteConfirm(product)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-warm-orange-tint text-secondary font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            ))}

            <nav aria-label="Pagination" className="flex items-center justify-center gap-1.5 pt-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  aria-current={safePage === pNum ? 'page' : undefined}
                  onClick={() => setPage(pNum)}
                  className={`w-9 h-9 rounded-full font-label text-label-md tabular-nums ${
                    safePage === pNum
                      ? 'bg-secondary text-on-secondary'
                      : 'bg-surface text-on-surface border border-outline-variant'
                  }`}
                >
                  {pNum}
                </button>
              ))}
            </nav>
          </section>
        </>
      )}

      {/* VIEW 2: Add / Edit Form */}
      {effectiveView === 'form' && (
        <section className="admin-card-enter bg-surface rounded-md p-6 lg:p-8 border border-outline-variant/45 shadow-sm flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-outline-variant/35 pb-4">
            <h2 className="font-headline text-title-lg lg:text-headline-sm text-primary">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h2>
            <button
              type="button"
              onClick={() => setView('list')}
              className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 flex flex-col gap-1.5">
              <label htmlFor="pm-name" className="font-label text-label-md text-on-surface">
                Product Name *
              </label>
              <input
                id="pm-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Skardu Down Parka"
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="lg:col-span-3 flex flex-col gap-1.5">
              <label htmlFor="pm-price" className="font-label text-label-md text-on-surface">
                Regular Price (PKR) *
              </label>
              <input
                id="pm-price"
                type="number"
                required
                min={100}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="lg:col-span-3 flex flex-col gap-1.5">
              <label htmlFor="pm-sale" className="font-label text-label-md text-on-surface">
                Sale Price (PKR)
              </label>
              <input
                id="pm-sale"
                type="number"
                min={0}
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <label htmlFor="pm-cat" className="font-label text-label-md text-on-surface">
                Category
              </label>
              <select
                id="pm-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryName)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <label htmlFor="pm-sizes" className="font-label text-label-md text-on-surface">
                Sizes (comma-separated)
              </label>
              <input
                id="pm-sizes"
                type="text"
                value={sizesStr}
                onChange={(e) => setSizesStr(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <label htmlFor="pm-stock" className="font-label text-label-md text-on-surface">
                Stock Quantity
              </label>
              <input
                id="pm-stock"
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <label htmlFor="pm-colors" className="font-label text-label-md text-on-surface">
                Colors (comma-separated)
              </label>
              <input
                id="pm-colors"
                type="text"
                value={colorsStr}
                onChange={(e) => setColorsStr(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <label htmlFor="pm-badge" className="font-label text-label-md text-on-surface">
                Badge
              </label>
              <select
                id="pm-badge"
                value={badge}
                onChange={(e) => setBadge(e.target.value as 'New' | 'Sale' | 'Best Seller' | '')}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="">None</option>
                <option value="New">New</option>
                <option value="Sale">Sale</option>
                <option value="Best Seller">Best Seller</option>
              </select>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <label htmlFor="pm-image-preset" className="font-label text-label-md text-on-surface">
                Product Photo Preset
              </label>
              <div className="flex items-center gap-3">
                <img
                  src={imageUrl}
                  alt="Selected product preview"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-sm object-cover border border-outline-variant shrink-0 bg-surface-container-low"
                />
                <select
                  id="pm-image-preset"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="flex-1 rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lg:col-span-12 flex flex-col gap-1.5">
              <label htmlFor="pm-desc" className="font-label text-label-md text-on-surface">
                Description
              </label>
              <textarea
                id="pm-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="lg:col-span-12 flex justify-end gap-3 pt-3 border-t border-outline-variant/30">
              <button
                type="button"
                onClick={() => setView('list')}
                className="px-6 py-2.5 rounded-full border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-7 py-2.5 rounded-full bg-secondary text-on-secondary font-label text-label-lg hover:bg-warm-orange transition-colors shadow-sm"
              >
                Save Product
              </button>
            </div>
          </form>
        </section>
      )}

      {/* VIEW 3: Delete Confirmation */}
      {effectiveView === 'delete' && (
        <section className="admin-card-enter bg-warm-orange-tint rounded-md p-8 border border-secondary/35 flex flex-col items-center gap-4 text-center">
          <span className="material-symbols-outlined text-display-lg text-secondary" aria-hidden="true">
            warning
          </span>
          <h2 className="font-headline text-headline-sm text-primary">Confirm Product Deletion</h2>
          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose">
            Are you sure you want to remove &ldquo;{(deleteTarget || products[0])?.name || 'this item'}&rdquo; from the catalog?
          </p>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setDeleteTarget(null);
                setView('list');
              }}
              className="px-6 py-2.5 rounded-full bg-surface text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-6 py-2.5 rounded-full bg-secondary text-on-secondary font-label text-label-lg hover:bg-warm-orange transition-colors"
            >
              Confirm Delete
            </button>
          </div>
        </section>
      )}

      {/* VIEW 4: Empty State */}
      {effectiveView === 'empty' && (
        <section className="admin-card-enter bg-surface rounded-md p-10 border border-outline-variant/45 flex flex-col items-center gap-4 text-center">
          <span className="material-symbols-outlined text-display-lg text-on-surface-variant" aria-hidden="true">
            inventory_2
          </span>
          <h2 className="font-headline text-headline-sm text-primary">No Products Found</h2>
          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose">
            No winterwear catalog items matched your current search or filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryFilter('All');
              setStockFilter('All');
              setView('list');
            }}
            className="px-7 py-2.5 rounded-full bg-secondary text-on-secondary font-label text-label-lg hover:bg-warm-orange transition-colors"
          >
            Reset Filters
          </button>
        </section>
      )}
    </AdminLayout>
  );
}
