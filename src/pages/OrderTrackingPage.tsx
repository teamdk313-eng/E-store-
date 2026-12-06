import React, { useEffect, useState } from 'react';
import { useStore } from '@/src/context/StoreContext';
import type { OrderRecord } from '@/src/types/store';
import {
  ORDER_TIMELINE_STEPS,
  findOrderByIdAndMobile,
  formatPKR,
  getOrderStepIndex,
} from '@/src/utils/storeLogic';

type TrackUiState = 'result' | 'loading' | 'error';

function getOrderIdFromRoute(route: string): string | null {
  const queryPart = route.split('?')[1] || '';
  const idParam = new URLSearchParams(queryPart).get('id');
  return idParam ? idParam.trim() : null;
}

export function OrderTrackingPage() {
  const { orders, settings, route, lookupOrder } = useStore();
  const initialQueryId = getOrderIdFromRoute(route);
  const [orderCodeInput, setOrderCodeInput] = useState(initialQueryId || 'WW-1042');
  const [mobileInput, setMobileInput] = useState('');
  const [lookupCode, setLookupCode] = useState(initialQueryId || 'WW-1042');
  const [lookupMobile, setLookupMobile] = useState('');
  const [remoteMatchedOrder, setRemoteMatchedOrder] = useState<OrderRecord | null>(null);
  const [viewState, setViewState] = useState<TrackUiState>(() => {
    const target = initialQueryId || 'WW-1042';
    return findOrderByIdAndMobile(orders, target, '') ? 'result' : 'loading';
  });

  useEffect(() => {
    const idParam = getOrderIdFromRoute(route);
    const targetCode = idParam || 'WW-1042';
    if (idParam) {
      setOrderCodeInput(idParam);
      setMobileInput('');
      setLookupCode(idParam);
      setLookupMobile('');
    }
    const local = findOrderByIdAndMobile(orders, targetCode, '');
    if (local) {
      setRemoteMatchedOrder(null);
      setViewState('result');
      return;
    }
    let active = true;
    lookupOrder(targetCode, '').then((found) => {
      if (!active) return;
      setRemoteMatchedOrder(found);
      setViewState(found ? 'result' : 'error');
    });
    return () => {
      active = false;
    };
  }, [lookupOrder, orders, route]);

  const localMatch = React.useMemo(
    () => findOrderByIdAndMobile(orders, lookupCode, lookupMobile),
    [orders, lookupCode, lookupMobile],
  );
  const matchedOrder = localMatch || remoteMatchedOrder;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setViewState('loading');
    const code = orderCodeInput;
    const phone = mobileInput;
    lookupOrder(code, phone).then((found) => {
      setLookupCode(code);
      setLookupMobile(phone);
      setRemoteMatchedOrder(found);
      setViewState(found ? 'result' : 'error');
    });
  };

  const handleTabClick = (next: TrackUiState) => {
    setViewState(next);
    if (next === 'result' && !matchedOrder) {
      const fallbackCode = orders[0]?.orderCode || 'WW-1042';
      setOrderCodeInput(fallbackCode);
      setLookupCode(fallbackCode);
      setLookupMobile('');
      setRemoteMatchedOrder(null);
    }
  };

  const currentStepIdx = matchedOrder ? getOrderStepIndex(matchedOrder.status) : 0;

  return (
    <main className="flex-1 max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl pb-section flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        {/* Page Heading + Lookup Bar */}
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              Track Your Order
            </h1>
            <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Enter your Order ID and mobile number to view the latest store-recorded status of your order.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="bg-surface-container-low rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-end"
          >
            <div className="lg:col-span-5 flex flex-col gap-gutter-xs">
              <label htmlFor="track-order-id" className="font-label text-label-md lg:text-label-lg text-on-surface">
                Order ID
              </label>
              <input
                id="track-order-id"
                type="text"
                value={orderCodeInput}
                onChange={(e) => setOrderCodeInput(e.target.value)}
                placeholder="e.g. WW-1042"
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
              />
            </div>
            <div className="lg:col-span-5 flex flex-col gap-gutter-xs">
              <label htmlFor="track-phone" className="font-label text-label-md lg:text-label-lg text-on-surface">
                Mobile Number (optional)
              </label>
              <input
                id="track-phone"
                type="tel"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:ring-primary"
              />
            </div>
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-xs bg-secondary text-on-secondary font-label text-label-lg px-gutter-md py-gutter-sm rounded-full shadow-md hover:bg-warm-orange"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  search
                </span>
                <span>Track Order</span>
              </button>
            </div>
          </form>

          {/* State Switcher (matches Stitch states) */}
          <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Order lookup states">
            <button
              type="button"
              role="tab"
              aria-selected={viewState === 'result'}
              onClick={() => handleTabClick('result')}
              className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
                viewState === 'result'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              Order Found
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewState === 'loading'}
              onClick={() => handleTabClick('loading')}
              className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
                viewState === 'loading'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              Loading
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewState === 'error'}
              onClick={() => handleTabClick('error')}
              className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
                viewState === 'error'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              Not Found
            </button>
          </div>
        </section>

        {/* STATE 1: Order Found */}
        {viewState === 'result' && matchedOrder && (
          <div className="flex flex-col gap-gutter-lg lg:gap-gutter-xl">
            {/* Horizontal / Responsive Status Timeline */}
            <section className="bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/50 shadow-sm flex flex-col gap-gutter-lg">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-md">
                  <h2 className="font-headline text-headline-sm text-primary tabular-nums">
                    Order #{matchedOrder.orderCode}
                  </h2>
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-teal-cyan-tint text-tertiary font-label text-label-md">
                    {matchedOrder.status}
                  </span>
                </div>
                <span className="font-body text-body-md text-on-surface-variant">
                  Store-updated order progress
                </span>
              </div>

              <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm lg:gap-gutter-md">
                {ORDER_TIMELINE_STEPS.map((step, idx) => {
                  const isDone = idx < currentStepIdx;
                  const isCurrent = idx === currentStepIdx;
                  return (
                    <li
                      key={step.status}
                      className={`flex flex-row lg:flex-col items-center lg:items-start gap-gutter-sm lg:gap-gutter-xs p-gutter-md rounded-DEFAULT ${
                        isCurrent
                          ? 'bg-warm-orange-tint border border-secondary/40'
                          : isDone
                            ? 'bg-surface-container-low border border-whatsapp-green-dark/30'
                            : 'bg-surface-container-low'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${
                          isCurrent
                            ? 'bg-secondary text-on-secondary'
                            : isDone
                              ? 'bg-whatsapp-green-dark text-on-primary'
                              : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {isDone ? 'check' : step.icon}
                        </span>
                      </span>
                      <div className="flex flex-col">
                        <span
                          className={`font-title text-title-md ${
                            isCurrent ? 'text-secondary' : isDone ? 'text-on-surface' : 'text-on-surface-variant'
                          }`}
                        >
                          {step.label}
                        </span>
                        <span className="font-body text-label-md text-on-surface-variant">
                          {isCurrent || isDone ? step.sublabel : 'Awaiting stage'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Summary + Delivery Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
              <section className="lg:col-span-7 bg-surface-container-low rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 flex flex-col gap-gutter-md">
                <h2 className="font-headline text-title-lg text-primary">Order Summary</h2>
                {matchedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex items-center justify-between gap-gutter-md bg-surface p-gutter-md rounded-DEFAULT border border-outline-variant/30"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-16 h-16 rounded-sm object-cover bg-surface-container-low shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-on-surface truncate">
                          {item.productName}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant">
                          Size {item.size} · {item.color} · Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-headline text-title-md text-secondary tabular-nums shrink-0">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant/40">
                  <span className="font-headline text-title-lg text-primary">Total (COD)</span>
                  <span className="font-headline text-headline-md text-secondary tabular-nums">
                    {formatPKR(matchedOrder.total)}
                  </span>
                </div>
              </section>

              <aside className="lg:col-span-5 bg-surface-container-low rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 flex flex-col gap-gutter-sm">
                <h2 className="font-headline text-title-lg text-primary">Delivery Information</h2>
                <div className="flex flex-col gap-gutter-xs">
                  <p className="font-body text-body-md text-on-surface">
                    Recipient: {matchedOrder.customerName}
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                    Phone: {matchedOrder.mobile}
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Address: {matchedOrder.address}, {matchedOrder.city}
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Payment Method: {matchedOrder.paymentMethod} ({matchedOrder.codStatus})
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* STATE 2: Loading */}
        {viewState === 'loading' && (
          <div className="bg-surface-container-low rounded-md p-gutter-xl border border-outline-variant/40 flex flex-col items-center gap-gutter-sm text-center">
            <span className="material-symbols-outlined text-display-lg text-tertiary animate-spin" aria-hidden="true">
              progress_activity
            </span>
            <h2 className="font-headline text-headline-sm text-primary">Checking Order Status</h2>
            <p className="font-body text-body-md text-on-surface-variant">Looking up your order details...</p>
          </div>
        )}

        {/* STATE 3: Not Found */}
        {viewState === 'error' && (
          <div className="bg-warm-orange-tint rounded-md p-gutter-xl border border-secondary/40 flex flex-col items-center gap-gutter-sm text-center">
            <span className="material-symbols-outlined text-display-lg text-secondary" aria-hidden="true">
              search_off
            </span>
            <h2 className="font-headline text-headline-sm text-primary">Order Not Found</h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
              We could not find an order matching that Order ID and mobile number. Try sample ID{' '}
              <strong>WW-1042</strong> or reach us on WhatsApp at {settings.storePhone}.
            </p>
          </div>
        )}
    </main>
  );
}
