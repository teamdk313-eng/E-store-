import React, { useState } from 'react';
import { WhatsAppSvg } from '@/src/components/StoreChrome';
import { useStore } from '@/src/context/StoreContext';
import { formatPKR } from '@/src/utils/storeLogic';

export function CartPage() {
  const {
    cart,
    promoCode,
    setPromoCode,
    cartTotals,
    updateCartQty,
    removeCartItem,
    navigate,
  } = useStore();
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoStatus, setPromoStatus] = useState<'idle' | 'applied' | 'invalid'>('idle');

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      setPromoCode('');
      setPromoStatus('idle');
      return;
    }
    if (cleaned === 'WINTER10' || cleaned === 'COZY500') {
      setPromoCode(cleaned);
      setPromoStatus('applied');
    } else {
      setPromoCode('');
      setPromoStatus('invalid');
    }
  };

  return (
    <main id="top" className="flex-1 max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl pb-section flex flex-col gap-gutter-lg">
      {/* Breadcrumb & Page Title */}
      <div className="flex flex-col gap-gutter-xs">
        <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs text-on-surface-variant font-body text-label-md">
          <button type="button" onClick={() => navigate('/')} className="hover:text-primary">
            Home
          </button>
          <span aria-hidden="true">&gt;</span>
          <span className="text-primary font-label">Shopping Cart</span>
        </nav>
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Shopping Cart
          </h1>
          <span className="font-label text-label-md lg:text-label-lg text-on-surface-variant tabular-nums">
            {cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'Item' : 'Items'}
          </span>
        </div>
      </div>

      {cart.length === 0 ? (
        <section className="bg-surface-container-low rounded-md border border-outline-variant/40 p-gutter-xl flex flex-col items-center gap-gutter-md text-center">
          <span className="material-symbols-outlined text-display-lg text-on-surface-variant" aria-hidden="true">
            shopping_bag
          </span>
          <h2 className="font-headline text-headline-sm text-primary">Your Shopping Cart is Empty</h2>
          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose">
            Add winter jackets, wool overcoats, or knitwear to place a Cash on Delivery or WhatsApp order.
          </p>
          <button
            type="button"
            onClick={() => navigate('/category/all')}
            className="px-gutter-xl py-gutter-sm rounded-full bg-secondary text-on-secondary font-label text-label-lg hover:bg-warm-orange"
          >
            Shop Collection
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
          {/* Left: Cart Items */}
          <section aria-label="Cart items" className="lg:col-span-8 flex flex-col gap-gutter-sm lg:gap-gutter-md">
            {cart.map((item) => (
              <article
                key={`${item.productId}-${item.size}-${item.color}`}
                className="bg-surface rounded-md shadow-sm border border-outline-variant/40 p-gutter-sm lg:p-gutter-md flex items-start lg:items-center gap-gutter-sm lg:gap-gutter-lg"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-20 h-24 lg:w-24 lg:h-28 rounded-DEFAULT object-cover bg-surface-container-low shrink-0"
                />
                <div className="flex-1 flex flex-col gap-gutter-xs min-w-0">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <h2 className="font-title text-label-lg lg:text-title-lg text-on-surface">
                      {item.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => removeCartItem(item.productId, item.size, item.color)}
                      aria-label={`Remove ${item.name}`}
                      className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-full text-error hover:bg-surface-container-low shrink-0"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>
                  <p className="font-body text-label-md lg:text-body-md text-on-surface-variant">
                    Size: {item.size} · Color: {item.color}
                  </p>
                  <span className="hidden lg:block font-body text-label-md text-on-surface-variant tabular-nums">
                    Unit price: {formatPKR(item.unitPrice)}
                  </span>

                  {/* Mobile qty + subtotal */}
                  <div className="lg:hidden flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                    <span className="font-headline text-title-md text-secondary tabular-nums">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </span>
                    <div className="inline-flex items-center border border-outline-variant rounded-full bg-surface">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateCartQty(item.productId, item.size, item.color, -1)}
                        className="w-8 h-8 flex items-center justify-center text-on-surface font-label text-label-lg"
                      >
                        −
                      </button>
                      <span className="px-gutter-sm font-label text-label-md tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateCartQty(item.productId, item.size, item.color, 1)}
                        className="w-8 h-8 flex items-center justify-center text-on-surface font-label text-label-lg"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Desktop qty + line total + remove */}
                <div className="hidden lg:inline-flex items-center border border-outline-variant rounded-full bg-surface">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => updateCartQty(item.productId, item.size, item.color, -1)}
                    className="w-10 h-10 flex items-center justify-center text-on-surface font-label text-title-md"
                  >
                    −
                  </button>
                  <span className="px-gutter-md font-label text-label-lg tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => updateCartQty(item.productId, item.size, item.color, 1)}
                    className="w-10 h-10 flex items-center justify-center text-on-surface font-label text-title-md"
                  >
                    +
                  </button>
                </div>
                <span className="hidden lg:block font-headline text-title-lg text-secondary tabular-nums w-28 text-right">
                  {formatPKR(item.unitPrice * item.quantity)}
                </span>
                <button
                  type="button"
                  onClick={() => removeCartItem(item.productId, item.size, item.color)}
                  aria-label={`Remove ${item.name}`}
                  className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full text-error hover:bg-surface-container-low shrink-0"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </article>
            ))}
          </section>

          {/* Right: Order Summary */}
          <aside
            aria-label="Order summary"
            className="lg:col-span-4 bg-surface-container-low rounded-md border border-outline-variant/40 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-sm text-primary">Order Summary</h2>

            <form onSubmit={handleApplyPromo} className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-gutter-xs">
                <input
                  type="text"
                  aria-label="Promo code"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (try WINTER10)"
                  className="flex-1 rounded-DEFAULT border border-outline-variant bg-surface px-gutter-sm py-gutter-xs font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                />
                <button
                  type="submit"
                  className="px-gutter-md py-gutter-xs rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90"
                >
                  Apply
                </button>
              </div>
              {promoStatus === 'applied' && (
                <span className="font-body text-label-md text-success">
                  Code {promoCode} applied ({formatPKR(cartTotals.discountAmount)} off)
                </span>
              )}
              {promoStatus === 'invalid' && (
                <span className="font-body text-label-md text-error">
                  Invalid code. Valid demo codes: WINTER10 or COZY500.
                </span>
              )}
            </form>

            <div className="flex flex-col gap-gutter-sm border-t border-outline-variant/40 pt-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface-variant">Subtotal</span>
                <span className="font-label text-label-lg text-on-surface tabular-nums">
                  {formatPKR(cartTotals.subtotal)}
                </span>
              </div>
              {cartTotals.discountAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-success">Promo Discount</span>
                  <span className="font-label text-label-lg text-success tabular-nums">
                    -{formatPKR(cartTotals.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface-variant">Shipping</span>
                <span className="font-body text-label-md text-tertiary tabular-nums">
                  {cartTotals.shippingCost === 0 ? 'Free (PKR 6,000+)' : formatPKR(cartTotals.shippingCost)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-outline-variant/40 pt-gutter-md">
                <span className="font-headline text-title-lg text-primary">Total</span>
                <span className="font-headline text-headline-md text-secondary tabular-nums">
                  {formatPKR(cartTotals.total)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-label-lg px-gutter-lg py-gutter-sm rounded-full shadow-md hover:bg-warm-orange"
              >
                <span>Proceed to Checkout</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/whatsapp-confirm')}
                className="w-full inline-flex items-center justify-center gap-gutter-sm bg-whatsapp-green-dark text-on-primary font-label text-label-lg px-gutter-lg py-gutter-sm rounded-full shadow-md hover:opacity-90"
              >
                <WhatsAppSvg />
                <span>Order via WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/category/all')}
                className="text-center font-label text-label-md text-primary hover:underline pt-gutter-xs"
              >
                Continue Shopping
              </button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
