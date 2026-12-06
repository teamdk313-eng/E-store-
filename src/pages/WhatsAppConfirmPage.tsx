import React, { useMemo, useState } from 'react';
import { WhatsAppSvg } from '@/src/components/StoreChrome';
import { useStore } from '@/src/context/StoreContext';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatDisplayPakistanMobile,
  formatPKR,
  isValidPakistanMobile,
} from '@/src/utils/storeLogic';

export function WhatsAppConfirmPage() {
  const { cart, cartTotals, lastPlacedOrder, settings, placeCodOrder, navigate, showToast } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [recordedCode, setRecordedCode] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const activeItems = useMemo(() => {
    if (cart.length > 0) return cart;
    if (lastPlacedOrder) {
      return lastPlacedOrder.items.map((item) => ({
        productId: item.productId,
        name: item.productName,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        imageUrl: item.imageUrl || '',
      }));
    }
    return [];
  }, [cart, lastPlacedOrder]);

  const activeTotals = useMemo(() => {
    if (cart.length > 0) return cartTotals;
    if (lastPlacedOrder) {
      return {
        itemCount: lastPlacedOrder.items.reduce((s, i) => s + i.quantity, 0),
        subtotal: lastPlacedOrder.subtotal,
        discountAmount: lastPlacedOrder.discountAmount,
        shippingCost: lastPlacedOrder.shippingCost,
        total: lastPlacedOrder.total,
      };
    }
    return { itemCount: 0, subtotal: 0, discountAmount: 0, shippingCost: 0, total: 0 };
  }, [cart.length, cartTotals, lastPlacedOrder]);

  const generatedMessage = useMemo(() => {
    if (activeItems.length === 0) {
      return 'Assalam-o-Alaikum WinterWear PK, I would like assistance choosing winterwear items.';
    }
    return buildWhatsAppOrderMessage(activeItems, activeTotals, {
      name: customerName.trim() || lastPlacedOrder?.customerName,
      phone: customerPhone.trim() || lastPlacedOrder?.mobile,
      city: city.trim() || lastPlacedOrder?.city,
      address: address.trim() || lastPlacedOrder?.address,
    });
  }, [activeItems, activeTotals, address, city, customerName, customerPhone, lastPlacedOrder]);

  const [customMessage, setCustomMessage] = useState<string | null>(null);
  const effectiveMessage = customMessage !== null ? customMessage : generatedMessage;
  const whatsappUrl = buildWhatsAppUrl(settings.storeWhatsAppDigits, effectiveMessage);

  const handleSaveWhatsAppOrder = async () => {
    if (cart.length === 0) return;
    if (!customerName.trim() || !isValidPakistanMobile(customerPhone) || !city.trim() || !address.trim()) {
      showToast('Enter Name, valid Mobile, City & Address to register a trackable Order ID');
      return;
    }
    setSavingDraft(true);
    try {
      const order = await placeCodOrder({
        customerName,
        mobile: formatDisplayPakistanMobile(customerPhone),
        whatsapp: formatDisplayPakistanMobile(customerPhone),
        city,
        postalCode: '',
        address,
        notes: 'Initiated via WhatsApp Order Confirmation',
        channel: 'whatsapp',
      });
      setRecordedCode(order.orderCode);
      showToast(`Registered Order #${order.orderCode} for tracking`);
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <main className="flex-1 max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl pb-section flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        {/* Page Header */}
        <section className="flex flex-col gap-gutter-xs">
          <div className="inline-flex items-center">
            <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-teal-cyan-tint text-tertiary font-label text-label-lg">
              WhatsApp Order
            </span>
          </div>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Review &amp; Send on WhatsApp
          </h1>
          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
            Review your order summary and pre-filled WhatsApp message before continuing to WhatsApp.
          </p>
        </section>

        {/* Pending Notice */}
        <section className="p-gutter-md lg:p-gutter-lg rounded-md bg-golden-yellow-tint border border-golden-yellow flex items-start gap-gutter-md">
          <span className="material-symbols-outlined text-headline-md text-primary shrink-0" aria-hidden="true">
            info
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md lg:text-title-lg text-primary">
              Order Pending Confirmation
            </h2>
            <p className="font-body text-body-md text-on-surface max-w-prose text-pretty">
              Your order is not confirmed until you send the message in WhatsApp and our store team responds to confirm stock availability and delivery details.
            </p>
          </div>
        </section>

        {recordedCode && (
          <section className="p-gutter-md rounded-md bg-teal-cyan-tint text-tertiary border border-teal-cyan flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                check_circle
              </span>
              <span className="font-body text-body-md">
                Order <strong>#{recordedCode}</strong> has been logged in our system. Send the WhatsApp message on the right to confirm dispatch!
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/track?id=${encodeURIComponent(recordedCode)}`)}
              className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md shrink-0"
            >
              Track #{recordedCode}
            </button>
          </section>
        )}

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
          {/* LEFT: Order Summary */}
          <section className="lg:col-span-7 bg-surface-container-low rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg lg:text-headline-sm text-primary">Order Summary</h2>
              <span className="font-label text-label-md lg:text-label-lg text-on-surface-variant tabular-nums">
                {activeTotals.itemCount} {activeTotals.itemCount === 1 ? 'Item' : 'Items'}
              </span>
            </div>

            {activeItems.length === 0 ? (
              <div className="bg-surface p-gutter-lg rounded-DEFAULT border border-outline-variant/30 text-center flex flex-col items-center gap-gutter-sm">
                <p className="font-body text-body-md text-on-surface-variant">
                  Your bag is currently empty. You can still message us directly on WhatsApp or add products first.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/category/all')}
                  className="px-gutter-lg py-gutter-xs rounded-full bg-secondary text-on-secondary font-label text-label-md"
                >
                  Browse WinterWear
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-sm lg:gap-gutter-md">
                {activeItems.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex items-center gap-gutter-md bg-surface p-gutter-sm lg:p-gutter-md rounded-DEFAULT border border-outline-variant/30"
                  >
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-16 h-20 lg:w-20 lg:h-24 rounded-sm object-cover shrink-0 bg-surface-container-low"
                      />
                    )}
                    <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                      <h3 className="font-title text-label-lg lg:text-title-md text-on-surface">{item.name}</h3>
                      <p className="font-body text-label-md lg:text-body-md text-on-surface-variant">
                        Size {item.size} · Color: {item.color} · Quantity: {item.quantity}
                      </p>
                    </div>
                    <span className="font-headline text-title-md lg:text-title-lg text-secondary tabular-nums shrink-0">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-gutter-xs border-t border-outline-variant/40 pt-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface-variant">Subtotal</span>
                <span className="font-label text-label-lg text-on-surface tabular-nums">
                  {formatPKR(activeTotals.subtotal)}
                </span>
              </div>
              {activeTotals.discountAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-whatsapp-green-dark">Promo Discount</span>
                  <span className="font-label text-label-lg text-whatsapp-green-dark tabular-nums">
                    -{formatPKR(activeTotals.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-body text-body-md text-on-surface-variant">Shipping</span>
                <span className="font-body text-label-lg text-tertiary tabular-nums">
                  {activeTotals.shippingCost === 0 ? 'Free / Configured by store' : formatPKR(activeTotals.shippingCost)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant/40 mt-gutter-xs">
                <span className="font-headline text-title-lg text-primary">Estimated Total</span>
                <span className="font-headline text-headline-md text-secondary tabular-nums">
                  {formatPKR(activeTotals.total)}
                </span>
              </div>
            </div>

            {cart.length > 0 && (
              <div className="bg-surface rounded-DEFAULT p-gutter-md border border-outline-variant/40 flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-label-lg text-primary">Optional: Attach Delivery Info &amp; Generate Trackable Order ID</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={customerName}
                    onChange={(e) => {
                      setCustomMessage(null);
                      setCustomerName(e.target.value);
                    }}
                    className="rounded-DEFAULT border border-outline-variant px-gutter-md py-gutter-xs font-body text-body-md"
                  />
                  <input
                    type="tel"
                    placeholder="Mobile (03XX-XXXXXXX)"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomMessage(null);
                      setCustomerPhone(e.target.value);
                    }}
                    className="rounded-DEFAULT border border-outline-variant px-gutter-md py-gutter-xs font-body text-body-md tabular-nums"
                  />
                  <input
                    type="text"
                    placeholder="City (e.g. Lahore)"
                    value={city}
                    onChange={(e) => {
                      setCustomMessage(null);
                      setCity(e.target.value);
                    }}
                    className="rounded-DEFAULT border border-outline-variant px-gutter-md py-gutter-xs font-body text-body-md"
                  />
                  <input
                    type="text"
                    placeholder="Delivery Address"
                    value={address}
                    onChange={(e) => {
                      setCustomMessage(null);
                      setAddress(e.target.value);
                    }}
                    className="rounded-DEFAULT border border-outline-variant px-gutter-md py-gutter-xs font-body text-body-md"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingDraft}
                  onClick={handleSaveWhatsAppOrder}
                  className="self-start px-gutter-lg py-gutter-xs rounded-full border border-primary text-primary font-label text-label-md hover:bg-surface-container-low disabled:opacity-60"
                >
                  {savingDraft ? 'Generating ID...' : 'Save Order ID for Tracking'}
                </button>
              </div>
            )}
          </section>

          {/* RIGHT: WhatsApp Preview & Actions */}
          <aside className="lg:col-span-5 bg-surface rounded-md p-gutter-lg border border-outline-variant/50 shadow-md flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-headline-sm text-whatsapp-green-dark" aria-hidden="true">
                  chat
                </span>
                <h2 className="font-headline text-title-lg text-primary">WhatsApp Message Preview</h2>
              </div>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {settings.storePhone}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="wa-message-preview" className="font-label text-label-md text-on-surface-variant">
                Pre-filled message (editable)
              </label>
              <textarea
                id="wa-message-preview"
                rows={7}
                value={effectiveMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full bg-surface-container-low rounded-DEFAULT p-gutter-md border border-outline-variant/40 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-gutter-sm bg-whatsapp-green-dark text-on-primary font-label text-label-lg px-gutter-lg py-gutter-md rounded-full shadow-md hover:opacity-90 transition-opacity duration-state-change"
              >
                <WhatsAppSvg />
                <span>Continue to WhatsApp</span>
              </a>

              <div className="flex items-center justify-between pt-gutter-xs">
                <a
                  href="/cart"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/cart');
                  }}
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Back to Cart</span>
                </a>
                <a
                  href="/category/all"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/category/all');
                  }}
                  className="font-label text-label-md text-secondary hover:underline"
                >
                  Continue Shopping
                </a>
              </div>
            </div>
          </aside>
        </div>
    </main>
  );
}
