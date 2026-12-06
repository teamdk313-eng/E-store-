import React, { useEffect, useState } from 'react';
import { WhatsAppSvg } from '@/src/components/StoreChrome';
import { useStore } from '@/src/context/StoreContext';
import { formatPKR, getEffectivePrice } from '@/src/utils/storeLogic';

const COLOR_SWATCH_CLASS: Record<string, string> = {
  'Deep Navy': 'bg-primary',
  'Charcoal Grey': 'bg-on-surface-variant',
  'Warm Brown': 'bg-warm-orange-dark',
  'Midnight Black': 'bg-on-surface',
  'Rust Orange': 'bg-secondary',
  'Teal Cyan': 'bg-tertiary',
  Olive: 'bg-whatsapp-green-dark',
  'Oatmeal Cream': 'bg-golden-yellow-tint',
};

export function ProductDetailPage({ productId }: { productId: string }) {
  const { products, addToCart, navigate, setAdvisorOpen } = useStore();
  const product = products.find((p) => p.id === productId || p.slug === productId) || products[0];

  const gallery = product.gallery.length > 0 ? product.gallery : [product.imageUrl];
  const [activeImage, setActiveImage] = useState(gallery[0]);
  const [selectedSize, setSelectedSize] = useState(product.sizes[1] || product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Deep Navy');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'size-chart' | 'shipping' | 'reviews'>('description');

  useEffect(() => {
    setActiveImage(product.gallery[0] || product.imageUrl);
    setSelectedSize(product.sizes[1] || product.sizes[0] || 'M');
    setSelectedColor(product.colors[0] || 'Deep Navy');
    setQuantity(1);
  }, [product]);

  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = product.salePrice !== null && product.salePrice < product.price;

  const handleOrderWebsite = () => {
    addToCart(product, selectedSize, selectedColor, quantity);
    navigate('/cart');
  };

  const handleOrderWhatsApp = () => {
    addToCart(product, selectedSize, selectedColor, quantity);
    navigate('/whatsapp-confirm');
  };

  return (
    <main id="top" className="flex-1 max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl lg:gap-section">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs text-on-surface-variant font-body text-label-md">
        <button type="button" onClick={() => navigate('/')} className="hover:text-primary">
          Home
        </button>
        <span aria-hidden="true">&gt;</span>
        <button type="button" onClick={() => navigate('/category/all')} className="hover:text-primary">
          {product.category}
        </button>
        <span aria-hidden="true">&gt;</span>
        <span className="text-primary font-label truncate">{product.name}</span>
      </nav>

      {/* 2-Column Product Detail */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
        {/* LEFT: Main Image + Thumbnails */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="w-full h-80 sm:h-96 lg:h-[480px] rounded-md bg-surface-container-low overflow-hidden border border-outline-variant/40">
            <img src={activeImage} alt={product.name} className="w-full h-full object-cover" />
          </div>
          <div className="grid grid-cols-3 gap-gutter-sm lg:gap-gutter-md">
            {gallery.slice(0, 3).map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImage(imgUrl)}
                className={`h-24 lg:h-28 rounded-DEFAULT overflow-hidden bg-surface-container-low ${
                  activeImage === imgUrl ? 'border-2 border-secondary' : 'border border-outline-variant'
                }`}
              >
                <img src={imgUrl} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT: Product Info */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              {product.name}
            </h1>
            <div className="flex items-baseline gap-gutter-md">
              <span className="font-display text-display-lg-mobile lg:text-display-lg text-secondary tabular-nums">
                {formatPKR(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="font-body text-title-md lg:text-title-lg text-on-surface-variant line-through tabular-nums">
                  {formatPKR(product.price)}
                </span>
              )}
            </div>
          </div>

          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
            {product.description}
          </p>

          {/* Size Selector */}
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-lg text-on-surface">Select Size</span>
              <button
                type="button"
                onClick={() => setAdvisorOpen(true)}
                className="font-label text-label-md text-tertiary hover:underline inline-flex items-center gap-gutter-xs"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Ask AI Size Advisor</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`px-gutter-lg py-gutter-xs rounded-full font-label text-label-lg transition-colors ${
                    selectedSize === size
                      ? 'bg-secondary text-on-secondary'
                      : 'border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Color Selector */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Color: {selectedColor}</span>
            <div className="flex items-center gap-gutter-sm">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={color}
                  onClick={() => setSelectedColor(color)}
                  className={`w-9 h-9 rounded-full ${
                    COLOR_SWATCH_CLASS[color] || 'bg-primary'
                  } ${
                    selectedColor === color
                      ? 'ring-2 ring-offset-2 ring-secondary'
                      : 'border border-outline-variant'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Quantity & Stock */}
          <div className="flex items-center gap-gutter-lg pt-gutter-xs">
            <div className="inline-flex items-center border border-outline-variant rounded-full bg-surface">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-11 h-11 flex items-center justify-center text-on-surface font-label text-title-lg"
              >
                −
              </button>
              <span className="px-gutter-md font-label text-title-md tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="w-11 h-11 flex items-center justify-center text-on-surface font-label text-title-lg"
              >
                +
              </button>
            </div>
            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-success">
                In Stock ({product.stock} left) ✓
              </span>
            ) : (
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-error">
                Out of Stock
              </span>
            )}
          </div>

          {/* Big CTA Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm lg:gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleOrderWebsite}
              className="inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-title-md px-gutter-lg py-gutter-md rounded-full shadow-md hover:bg-warm-orange disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                shopping_bag
              </span>
              <span>Order via Website</span>
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleOrderWhatsApp}
              className="inline-flex items-center justify-center gap-gutter-sm bg-whatsapp-green-dark text-on-primary font-label text-title-md px-gutter-lg py-gutter-md rounded-full shadow-md hover:opacity-90 disabled:opacity-50"
            >
              <WhatsAppSvg />
              <span>Order via WhatsApp</span>
            </button>
          </div>

          <div className="p-gutter-md rounded-DEFAULT bg-teal-cyan-tint text-tertiary flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              local_shipping
            </span>
            <span className="font-label text-label-md lg:text-label-lg">
              Cash on Delivery | Free shipping on orders PKR 6,000+
            </span>
          </div>
        </div>
      </section>

      {/* Below: Product Details Tabs */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-xs lg:gap-gutter-sm border-b border-outline-variant pb-gutter-sm overflow-x-auto" role="tablist">
          {(
            [
              { id: 'description', label: 'Description' },
              { id: 'size-chart', label: 'Size Chart' },
              { id: 'shipping', label: 'Shipping Info' },
              { id: 'reviews', label: 'Reviews' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 px-gutter-lg py-gutter-xs rounded-full font-label text-label-md lg:text-label-lg ${
                activeTab === tab.id
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="p-gutter-lg rounded-md bg-surface-container-low">
          {activeTab === 'description' && (
            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
              {product.description} Tailored specifically for Pakistani winter climates from Karachi sea-breeze nights to northern Murree and Skardu snowfalls.
            </p>
          )}
          {activeTab === 'size-chart' && (
            <div className="overflow-x-auto">
              <table className="w-full max-w-xl text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant">
                    <th className="py-gutter-xs pr-gutter-md font-label text-label-md text-primary">Size</th>
                    <th className="py-gutter-xs pr-gutter-md font-label text-label-md text-primary">Chest (in)</th>
                    <th className="py-gutter-xs pr-gutter-md font-label text-label-md text-primary">Length (in)</th>
                    <th className="py-gutter-xs font-label text-label-md text-primary">Shoulder (in)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40 font-body text-body-md text-on-surface-variant tabular-nums">
                  <tr><td className="py-gutter-xs pr-gutter-md font-label text-primary">S</td><td>38</td><td>26.5</td><td>17.5</td></tr>
                  <tr><td className="py-gutter-xs pr-gutter-md font-label text-primary">M</td><td>40</td><td>27.5</td><td>18.2</td></tr>
                  <tr><td className="py-gutter-xs pr-gutter-md font-label text-primary">L</td><td>42</td><td>28.5</td><td>19.0</td></tr>
                  <tr><td className="py-gutter-xs pr-gutter-md font-label text-primary">XL</td><td>44</td><td>29.5</td><td>19.8</td></tr>
                  <tr><td className="py-gutter-xs pr-gutter-md font-label text-primary">XXL</td><td>46</td><td>30.5</td><td>20.5</td></tr>
                </tbody>
              </table>
            </div>
          )}
          {activeTab === 'shipping' && (
            <div className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface-variant">
              <p>Nationwide Cash on Delivery (COD) across Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, and Peshawar.</p>
              <p>Delivery timeline: 2–3 working days in major cities, 4–5 days for northern areas. 7-day easy size exchange guarantee.</p>
            </div>
          )}
          {activeTab === 'reviews' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="bg-surface p-gutter-md rounded-DEFAULT border border-outline-variant/40">
                <p className="font-label text-label-lg text-primary">Hamza Tariq · Lahore</p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Warmth and stitching quality exceeded expectations for the price. True to Medium size over a sweater.
                </p>
              </div>
              <div className="bg-surface p-gutter-md rounded-DEFAULT border border-outline-variant/40">
                <p className="font-label text-label-lg text-primary">Bilal Ahmed · Islamabad</p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Delivered in 48 hours via COD. Packed neatly and feels great in Islamabad evening cold.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
