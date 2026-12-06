import React, { useEffect, useState } from 'react';
import { WhatsAppSvg } from '@/src/components/StoreChrome';
import { useStore } from '@/src/context/StoreContext';
import type { OrderRecord } from '@/src/types/store';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  formatDisplayPakistanMobile,
  formatPKR,
  isValidPakistanMobile,
  normalizePakistanPhone,
} from '@/src/utils/storeLogic';

const PAKISTAN_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Other',
];

export function CheckoutPage() {
  const { cart, cartTotals, settings, placeCodOrder, navigate, showToast } = useStore();
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (sameAsMobile) {
      const normalized = normalizePakistanPhone(mobile);
      setWhatsapp(normalized ? `+92 ${normalized}` : '');
    }
  }, [mobile, sameAsMobile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError('Your shopping bag is empty. Add at least one item before checking out.');
      return;
    }
    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidPakistanMobile(mobile)) {
      setFormError('Please enter a valid 10-digit Pakistani mobile number (e.g. 300 4128890).');
      return;
    }
    if (!city) {
      setFormError('Please select your delivery city.');
      return;
    }
    if (!address.trim() || address.trim().length < 8) {
      setFormError('Please enter your complete street/house address.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await placeCodOrder({
        customerName: fullName,
        mobile: formatDisplayPakistanMobile(mobile),
        whatsapp: sameAsMobile
          ? formatDisplayPakistanMobile(mobile)
          : formatDisplayPakistanMobile(whatsapp || mobile),
        city,
        postalCode,
        address,
        notes,
        channel: 'website',
      });
      setConfirmedOrder(created);
      showToast(`Order #${created.orderCode} placed via COD`);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to place COD order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waText = [
      `Assalam-o-Alaikum WinterWear, I just placed COD Order #${confirmedOrder.orderCode}:`,
      ...confirmedOrder.items.map(
        (item, idx) =>
          `${idx + 1}. ${item.productName} (Size ${item.size}, ${item.color}) x ${item.quantity} — ${formatPKR(
            item.unitPrice * item.quantity,
          )}`,
      ),
      `Total Payable (COD): ${formatPKR(confirmedOrder.total)}`,
      `Name: ${confirmedOrder.customerName}`,
      `Phone: ${confirmedOrder.mobile}`,
      `City: ${confirmedOrder.city}`,
      `Address: ${confirmedOrder.address}`,
    ].join('\n');
    const waUrl = buildWhatsAppUrl(settings.storeWhatsAppDigits, waText);

    return (
      <main
          id="top"
          className="flex-1 max-w-4xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-xl pb-section flex flex-col gap-gutter-lg"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
                Order Placed!
              </h1>
              <p className="font-body text-body-md text-on-surface-variant">
                Thank you, {confirmedOrder.customerName}. Your Cash on Delivery order is recorded.
              </p>
            </div>
            <nav
              aria-label="Checkout progress"
              className="flex items-center gap-gutter-xs lg:gap-gutter-sm bg-surface-container-low rounded-full px-gutter-md lg:px-gutter-lg py-gutter-xs self-start lg:self-auto"
            >
              <span className="font-label text-label-md text-on-surface-variant">1. Cart</span>
              <span className="material-symbols-outlined text-title-md text-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
              <span className="font-label text-label-md text-on-surface-variant">2. Details</span>
              <span className="material-symbols-outlined text-title-md text-on-surface-variant" aria-hidden="true">
                chevron_right
              </span>
              <span className="px-gutter-md py-gutter-xs rounded-full bg-whatsapp-green-dark text-on-primary font-label text-label-md">
                3. Confirm
              </span>
            </nav>
          </div>

          <section className="bg-surface rounded-md border border-outline-variant/40 shadow-sm p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant/40">
              <div className="flex items-center gap-gutter-md">
                <span className="w-12 h-12 rounded-full bg-teal-cyan-tint text-tertiary inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    verified
                  </span>
                </span>
                <div>
                  <span className="font-label text-label-md text-on-surface-variant">Order Reference</span>
                  <h2 className="font-headline text-headline-md text-primary tabular-nums">
                    #{confirmedOrder.orderCode}
                  </h2>
                </div>
              </div>
              <span className="self-start sm:self-auto px-gutter-md py-gutter-xs rounded-full bg-golden-yellow-tint text-primary font-label text-label-md">
                {confirmedOrder.status} · COD
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <div className="bg-surface-container-low rounded-DEFAULT p-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-md text-primary">Delivery Details</h3>
                <p className="font-body text-body-md text-on-surface">{confirmedOrder.customerName}</p>
                <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                  Mobile: {confirmedOrder.mobile}
                </p>
                <p className="font-body text-body-md text-on-surface-variant">
                  {confirmedOrder.address}, {confirmedOrder.city}
                  {confirmedOrder.postalCode ? ` (${confirmedOrder.postalCode})` : ''}
                </p>
                <p className="font-label text-label-md text-tertiary pt-gutter-xs">
                  Payment: {confirmedOrder.paymentMethod}
                </p>
              </div>

              <div className="bg-surface-container-low rounded-DEFAULT p-gutter-md flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-md text-primary">Order Summary</h3>
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex items-center justify-between gap-gutter-sm"
                  >
                    <span className="font-body text-body-md text-on-surface">
                      {item.productName} ({item.size}) × {item.quantity}
                    </span>
                    <span className="font-label text-label-md text-on-surface tabular-nums shrink-0">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-outline-variant/40 pt-gutter-sm mt-gutter-xs">
                  <span className="font-headline text-title-md text-primary">Total Payable on Delivery</span>
                  <span className="font-headline text-title-lg text-secondary tabular-nums">
                    {formatPKR(confirmedOrder.total)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm">
              <button
                type="button"
                onClick={() => navigate(`/track?id=${encodeURIComponent(confirmedOrder.orderCode)}`)}
                className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-label-lg px-gutter-lg py-gutter-sm rounded-full shadow-md hover:bg-warm-orange"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  local_shipping
                </span>
                <span>Track Order #{confirmedOrder.orderCode}</span>
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-whatsapp-green-dark text-on-primary font-label text-label-lg px-gutter-lg py-gutter-sm rounded-full shadow-sm hover:opacity-90"
              >
                <WhatsAppSvg />
                <span>Send Copy on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => navigate('/category/all')}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-full border border-outline-variant text-primary font-label text-label-md hover:bg-surface-container-low"
              >
                Continue Shopping
              </button>
            </div>
          </section>
      </main>
    );
  }

  return (
    <main
        id="top"
        className="flex-1 max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl pb-section flex flex-col gap-gutter-lg"
      >
        {/* Breadcrumb & Progress Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md lg:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs text-on-surface-variant font-body text-label-md">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="hover:text-primary"
              >
                Home
              </a>
              <span aria-hidden="true">&gt;</span>
              <a
                href="/cart"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/cart');
                }}
                className="hover:text-primary"
              >
                Shopping Cart
              </a>
              <span aria-hidden="true">&gt;</span>
              <span className="text-primary font-label">Checkout</span>
            </nav>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              Checkout (Cash on Delivery)
            </h1>
          </div>

          <nav
            aria-label="Checkout progress"
            className="flex items-center gap-gutter-xs lg:gap-gutter-sm bg-surface-container-low rounded-full px-gutter-md lg:px-gutter-lg py-gutter-xs self-start lg:self-auto"
          >
            <span className="font-label text-label-md text-on-surface-variant">1. Cart</span>
            <span className="material-symbols-outlined text-title-md text-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
            <span className="px-gutter-md py-gutter-xs rounded-full bg-secondary text-on-secondary font-label text-label-md">
              2. Details
            </span>
            <span className="material-symbols-outlined text-title-md text-on-surface-variant" aria-hidden="true">
              chevron_right
            </span>
            <span className="font-label text-label-md text-on-surface-variant">3. Confirm</span>
          </nav>
        </div>

        {cart.length === 0 ? (
          <section className="bg-surface-container-low rounded-md border border-outline-variant/40 p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <span className="material-symbols-outlined text-display-lg text-on-surface-variant" aria-hidden="true">
              shopping_bag
            </span>
            <h2 className="font-headline text-headline-sm text-primary">Your shopping bag is empty</h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Browse jackets, wool overcoats, and winter sweaters to add items before checking out.
            </p>
            <button
              type="button"
              onClick={() => navigate('/category/all')}
              className="px-gutter-xl py-gutter-sm rounded-full bg-secondary text-on-secondary font-label text-label-lg hover:bg-warm-orange"
            >
              Browse Collection
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
            {/* Left: Delivery Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 bg-surface rounded-md border border-outline-variant/40 shadow-sm p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md"
            >
              <h2 className="font-headline text-headline-sm text-primary">Contact &amp; Delivery Details</h2>

              {formError && (
                <div
                  role="alert"
                  className="p-gutter-md rounded-DEFAULT bg-warm-orange-tint text-secondary border border-secondary/30 flex items-center gap-gutter-sm font-body text-body-md"
                >
                  <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                    error
                  </span>
                  <span>{formError}</span>
                </div>
              )}

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Full Name *</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="checkout-phone" className="font-label text-label-md text-on-surface">
                    Mobile Number *
                  </label>
                  <div className="flex items-center">
                    <span className="px-gutter-sm py-gutter-sm rounded-l-DEFAULT border border-r-0 border-outline-variant bg-surface-container-low font-label text-label-md text-on-surface tabular-nums">
                      +92
                    </span>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      inputMode="numeric"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="3XX XXXXXXX"
                      className="flex-1 rounded-r-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <label htmlFor="checkout-whatsapp" className="font-label text-label-md text-on-surface">
                      WhatsApp Number
                    </label>
                    <label className="inline-flex items-center gap-gutter-xs font-body text-label-md text-on-surface-variant cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sameAsMobile}
                        onChange={(e) => setSameAsMobile(e.target.checked)}
                        className="rounded-sm text-secondary focus:ring-secondary"
                      />
                      <span>Same as mobile</span>
                    </label>
                  </div>
                  <input
                    id="checkout-whatsapp"
                    type="tel"
                    inputMode="numeric"
                    disabled={sameAsMobile}
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+92 3XX XXXXXXX"
                    className="w-full rounded-DEFAULT border border-outline-variant bg-surface disabled:bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">City *</span>
                  <select
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="">Select city</option>
                    {PAKISTAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Postal Code (optional)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="54000"
                    className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Complete Address *</span>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House #, Street, Sector / Block, Landmark"
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Order Notes (optional)</span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any delivery instructions for our rider"
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-title-md px-gutter-xl py-gutter-md rounded-full shadow-md hover:bg-warm-orange disabled:opacity-60 mt-gutter-xs"
              >
                <span>{submitting ? 'Placing COD Order...' : 'Place COD Order'}</span>
              </button>
            </form>

            {/* Right: Order Summary + COD Badge */}
            <aside
              aria-label="Order summary"
              className="lg:col-span-5 bg-surface-container-low rounded-md border border-outline-variant/40 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md"
            >
              <h2 className="font-headline text-headline-sm text-primary">Order Summary</h2>

              <div className="flex flex-col gap-gutter-sm">
                {cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex items-center gap-gutter-sm"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-16 h-20 rounded-DEFAULT object-cover bg-surface shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-title text-label-lg text-on-surface truncate">{item.name}</p>
                      <p className="font-body text-label-md text-on-surface-variant">
                        Size {item.size} · {item.color} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-label text-label-lg text-on-surface tabular-nums shrink-0">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-gutter-xs border-t border-outline-variant/40 pt-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface-variant">Subtotal</span>
                  <span className="font-label text-label-lg text-on-surface tabular-nums">
                    {formatPKR(cartTotals.subtotal)}
                  </span>
                </div>
                {cartTotals.discountAmount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="font-body text-body-md text-whatsapp-green-dark">Promo Discount</span>
                    <span className="font-label text-label-lg text-whatsapp-green-dark tabular-nums">
                      -{formatPKR(cartTotals.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface-variant">Shipping</span>
                  <span className="font-body text-label-md text-tertiary tabular-nums">
                    {cartTotals.shippingCost === 0 ? 'Free Shipping' : formatPKR(cartTotals.shippingCost)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-outline-variant/40 pt-gutter-md mt-gutter-xs">
                  <span className="font-headline text-title-lg text-primary">Total</span>
                  <span className="font-headline text-headline-md text-secondary tabular-nums">
                    {formatPKR(cartTotals.total)}
                  </span>
                </div>
              </div>

              {/* COD Payment Badge */}
              <div className="p-gutter-md rounded-DEFAULT bg-teal-cyan-tint text-tertiary flex items-center justify-between">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    payments
                  </span>
                  <span className="font-label text-label-lg">Cash on Delivery (COD)</span>
                </div>
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  check_circle
                </span>
              </div>

              <a
                href={buildWhatsAppUrl(
                  settings.storeWhatsAppDigits,
                  buildWhatsAppOrderMessage(cart, cartTotals, {
                    name: fullName,
                    phone: mobile,
                    city,
                    address,
                  }),
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-gutter-xs text-whatsapp-green-dark font-label text-label-md hover:underline pt-gutter-xs"
              >
                <WhatsAppSvg className="w-4 h-4 fill-current" />
                <span>Prefer ordering via WhatsApp instead?</span>
              </a>
            </aside>
          </div>
        )}
    </main>
  );
}
