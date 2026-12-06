import React from 'react';
import { WhatsAppSvg } from '@/src/components/StoreChrome';
import { useStore } from '@/src/context/StoreContext';
import type { Product } from '@/src/types/store';
import { formatPKR, getEffectivePrice } from '@/src/utils/storeLogic';

interface ProductCardProps {
  product: Product;
  actionMode?: 'add-to-cart' | 'view-details';
}

export function ProductCard({ product, actionMode = 'view-details' }: ProductCardProps) {
  const { navigate, addToCart } = useStore();
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = product.salePrice !== null && product.salePrice < product.price;

  const handleOpenProduct = () => {
    navigate(`/product/${product.id}`);
  };

  const handleQuickWhatsApp = () => {
    addToCart(product, product.sizes[0], product.colors[0], 1);
    navigate('/whatsapp-confirm');
  };

  return (
    <article className="h-full bg-surface rounded-md shadow-md overflow-hidden border border-outline-variant/40 flex flex-col justify-between">
      <div
        onClick={handleOpenProduct}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleOpenProduct();
        }}
        className="relative h-44 sm:h-56 lg:h-64 bg-surface-container-low overflow-hidden cursor-pointer group"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {product.badge === 'Sale' && (
          <span className="absolute top-3 left-3 px-gutter-md py-gutter-xs rounded-full bg-error text-on-error font-label text-label-md">
            Sale
          </span>
        )}
        {product.badge === 'New' && (
          <span className="absolute top-3 left-3 px-gutter-md py-gutter-xs rounded-full bg-tertiary text-on-tertiary font-label text-label-md">
            New
          </span>
        )}
        {product.badge === 'Best Seller' && (
          <span className="absolute top-3 left-3 px-gutter-md py-gutter-xs rounded-full bg-golden-yellow text-on-surface font-label text-label-md">
            Best Seller
          </span>
        )}
      </div>

      <div className="p-gutter-sm lg:p-gutter-md flex flex-col gap-gutter-sm flex-1 justify-between">
        <div className="flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={handleOpenProduct}
            className="text-left font-title text-label-lg lg:text-title-md text-on-surface hover:text-secondary transition-colors"
          >
            {product.name}
          </button>
          <div className="flex items-baseline gap-gutter-sm flex-wrap">
            <span className="font-headline text-title-md lg:text-title-lg text-secondary tabular-nums">
              {formatPKR(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="font-body text-label-md lg:text-body-md text-on-surface-variant line-through tabular-nums">
                {formatPKR(product.price)}
              </span>
            )}
          </div>
        </div>

        <footer className="flex items-center gap-gutter-xs lg:gap-gutter-sm pt-gutter-xs">
          {actionMode === 'add-to-cart' ? (
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product)}
              className="flex-1 inline-flex items-center justify-center bg-secondary text-on-secondary font-label text-label-md lg:text-label-lg px-gutter-sm lg:px-gutter-md py-gutter-xs lg:py-gutter-sm rounded-full hover:bg-warm-orange transition-colors duration-state-change disabled:opacity-50"
            >
              <span>{product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenProduct}
              className="flex-1 inline-flex items-center justify-center bg-primary text-on-primary font-label text-label-md lg:text-label-lg px-gutter-sm lg:px-gutter-md py-gutter-xs lg:py-gutter-sm rounded-full hover:opacity-90 transition-opacity"
            >
              <span>View Details</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleQuickWhatsApp}
            aria-label={`Order ${product.name} via WhatsApp`}
            className="inline-flex items-center justify-center w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-whatsapp-green-dark text-on-primary hover:opacity-90 shrink-0 transition-opacity"
          >
            <WhatsAppSvg className="w-4 h-4 lg:w-5 lg:h-5 fill-current" />
          </button>
        </footer>
      </div>
    </article>
  );
}
