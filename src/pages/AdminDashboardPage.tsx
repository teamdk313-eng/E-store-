import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/src/components/AdminLayout';
import { useStore } from '@/src/context/StoreContext';
import type { OrderStatus } from '@/src/types/store';
import { formatPKR } from '@/src/utils/storeLogic';

function statusPillClasses(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-golden-yellow-tint text-primary';
    case 'Confirmed':
      return 'bg-teal-cyan-tint text-tertiary';
    case 'Packed':
      return 'bg-surface-container text-primary';
    case 'Shipped':
      return 'bg-warm-orange-tint text-secondary';
    case 'Delivered':
      return 'bg-whatsapp-green-dark text-on-primary';
    default:
      return 'bg-surface-container-low text-on-surface-variant';
  }
}

const WEEKLY_HEIGHTS = [
  { day: 'Mon', heightClass: 'h-14 lg:h-20', colorClass: 'bg-teal-cyan', multiplier: 0.45 },
  { day: 'Tue', heightClass: 'h-20 lg:h-28', colorClass: 'bg-teal-cyan', multiplier: 0.62 },
  { day: 'Wed', heightClass: 'h-16 lg:h-24', colorClass: 'bg-primary', multiplier: 0.55 },
  { day: 'Thu', heightClass: 'h-24 lg:h-36', colorClass: 'bg-secondary', multiplier: 0.8 },
  { day: 'Fri', heightClass: 'h-28 lg:h-44', colorClass: 'bg-secondary', multiplier: 1 },
  { day: 'Sat', heightClass: 'h-24 lg:h-36', colorClass: 'bg-golden-yellow', multiplier: 0.82 },
  { day: 'Sun', heightClass: 'h-16 lg:h-24', colorClass: 'bg-primary', multiplier: 0.58 },
];

export function AdminDashboardPage() {
  const { products, orders, settings, updateSettings, navigate, supabaseEnabled } = useStore();
  const [shippingInput, setShippingInput] = useState(String(settings.shippingFee));
  const [thresholdInput, setThresholdInput] = useState(String(settings.freeShippingThreshold));

  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const totalRevenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const totalProducts = products.length;
    return { totalOrders, totalRevenue, pendingOrders, totalProducts };
  }, [orders, products.length]);

  const handleSaveShipping = (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Math.max(0, Number(shippingInput) || 0);
    const threshold = Math.max(0, Number(thresholdInput) || 0);
    updateSettings({ shippingFee: fee, freeShippingThreshold: threshold });
  };

  return (
    <AdminLayout
      title="Dashboard"
      badgeText={supabaseEnabled ? 'Live Store' : 'Storefront Live Data'}
      headerActions={
        <>
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="inline-flex items-center gap-gutter-xs bg-secondary text-on-secondary font-label text-label-lg px-gutter-lg py-gutter-sm rounded-full shadow-sm hover:bg-warm-orange"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add_circle
            </span>
            <span>Add New Product</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/orders')}
            className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary font-label text-label-lg px-gutter-lg py-gutter-sm rounded-full hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              pending_actions
            </span>
            <span>Manage Orders</span>
          </button>
        </>
      }
    >
      {/* Mobile Page Title & Quick Actions (matches Stitch Mobile Dashboard) */}
      <section className="lg:hidden flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h1 className="font-headline text-headline-lg-mobile text-primary">Admin Dashboard</h1>
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-teal-cyan-tint text-tertiary font-label text-label-sm">
            {supabaseEnabled ? 'Live DB' : 'Live State'}
          </span>
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          Store overview for WinterWear Pakistan.
        </p>
      </section>

      <section className="lg:hidden grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="inline-flex items-center justify-center gap-gutter-xs bg-secondary text-on-secondary font-label text-label-md px-gutter-md py-gutter-sm rounded-full shadow-sm hover:bg-warm-orange"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add_circle
          </span>
          <span>Add Product</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/admin/orders')}
          className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary font-label text-label-md px-gutter-md py-gutter-sm rounded-full shadow-sm hover:opacity-90"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            pending_actions
          </span>
          <span>Pending Orders</span>
        </button>
      </section>

      {/* KPI Row (2x2 mobile, 4-col desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm lg:gap-gutter-lg">
        <article className="bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md lg:text-label-lg text-on-surface-variant">
              Total Orders
            </span>
            <span className="material-symbols-outlined text-title-md lg:text-headline-sm text-tertiary" aria-hidden="true">
              shopping_bag
            </span>
          </div>
          <p className="font-headline text-headline-md lg:text-headline-lg text-primary tabular-nums">
            {metrics.totalOrders}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            Recorded COD &amp; WhatsApp
          </span>
        </article>

        <article className="bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">Total Revenue (PKR)</span>
            <span className="material-symbols-outlined text-title-md lg:text-headline-sm text-secondary" aria-hidden="true">
              payments
            </span>
          </div>
          <p className="font-headline text-title-lg lg:text-headline-md text-secondary tabular-nums">
            {formatPKR(metrics.totalRevenue)}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            Active order volume
          </span>
        </article>

        <article className="bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md lg:text-label-lg text-on-surface-variant">
              Pending Orders
            </span>
            <span className="material-symbols-outlined text-title-md lg:text-headline-sm text-golden-yellow" aria-hidden="true">
              schedule
            </span>
          </div>
          <p className="font-headline text-headline-md lg:text-headline-lg text-primary tabular-nums">
            {metrics.pendingOrders}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            Awaiting COD confirmation
          </span>
        </article>

        <article className="bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md lg:text-label-lg text-on-surface-variant">
              Total Products
            </span>
            <span className="material-symbols-outlined text-title-md lg:text-headline-sm text-primary" aria-hidden="true">
              checkroom
            </span>
          </div>
          <p className="font-headline text-headline-md lg:text-headline-lg text-primary tabular-nums">
            {metrics.totalProducts}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            Active winterwear catalog
          </span>
        </article>
      </section>

      {/* Chart + Recent Orders Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
        {/* Sales Overview Chart */}
        <section className="lg:col-span-5 bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-md lg:gap-gutter-lg">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-primary">Sales Overview</h2>
            <span className="font-label text-label-sm lg:text-label-md text-on-surface-variant">
              Weekly PKR
            </span>
          </div>

          <div className="grid grid-cols-7 gap-gutter-xs lg:gap-gutter-sm items-end h-36 lg:h-56 pt-gutter-md border-b border-outline-variant/40 pb-gutter-xs">
            {WEEKLY_HEIGHTS.map((bar) => (
              <div key={bar.day} className="flex flex-col items-center gap-gutter-xs h-full justify-end">
                <div
                  title={`${bar.day}: ~${formatPKR(metrics.totalRevenue * bar.multiplier * 0.25)}`}
                  className={`w-full rounded-t-sm ${bar.colorClass} ${bar.heightClass}`}
                />
                <span className="font-label text-label-sm lg:text-label-md text-on-surface-variant">
                  {bar.day}
                </span>
              </div>
            ))}
          </div>

          <p className="font-body text-label-md text-on-surface-variant">
            Weekly PKR dispatch distribution across major Pakistani cities.
          </p>
        </section>

        {/* Recent Orders Table (Desktop) & Cards (Mobile) */}
        <section className="lg:col-span-7 bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-primary">Recent Orders</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/orders')}
              className="font-label text-label-md text-secondary hover:underline"
            >
              View All Orders
            </button>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/50">
                  <th className="py-gutter-sm pr-gutter-md font-label text-label-md text-on-surface-variant">Order ID</th>
                  <th className="py-gutter-sm pr-gutter-md font-label text-label-md text-on-surface-variant">Customer</th>
                  <th className="py-gutter-sm pr-gutter-md font-label text-label-md text-on-surface-variant">City</th>
                  <th className="py-gutter-sm pr-gutter-md font-label text-label-md text-on-surface-variant">Amount</th>
                  <th className="py-gutter-sm font-label text-label-md text-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {orders.slice(0, 6).map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => navigate('/admin/orders')}
                    className="cursor-pointer hover:bg-surface-container-low"
                  >
                    <td className="py-gutter-sm pr-gutter-md font-title text-label-lg text-primary tabular-nums whitespace-nowrap">
                      #{order.orderCode}
                    </td>
                    <td className="py-gutter-sm pr-gutter-md font-body text-body-md text-on-surface">
                      {order.customerName}
                    </td>
                    <td className="py-gutter-sm pr-gutter-md font-body text-body-md text-on-surface-variant">
                      {order.city}
                    </td>
                    <td className="py-gutter-sm pr-gutter-md font-headline text-title-md text-secondary tabular-nums">
                      {formatPKR(order.total)}
                    </td>
                    <td className="py-gutter-sm">
                      <span
                        className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${statusPillClasses(
                          order.status,
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden flex flex-col gap-gutter-sm">
            {orders.slice(0, 5).map((order) => (
              <article
                key={order.id}
                onClick={() => navigate('/admin/orders')}
                className="p-gutter-sm rounded-DEFAULT bg-surface-container-low border border-outline-variant/30 flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-title text-label-lg text-primary tabular-nums">
                      #{order.orderCode}
                    </span>
                    <span
                      className={`px-gutter-xs py-0.5 rounded-full font-label text-label-sm ${statusPillClasses(
                        order.status,
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <span className="font-body text-label-md text-on-surface-variant">
                    {order.customerName} · {order.city}
                  </span>
                </div>
                <span className="font-headline text-title-md text-secondary tabular-nums shrink-0">
                  {formatPKR(order.total)}
                </span>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Store Shipping Configuration */}
      <section className="bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-lg text-primary">COD Shipping Configuration</h2>
          <span className="font-label text-label-md text-tertiary">Applies to Cart &amp; Checkout</span>
        </div>
        <form onSubmit={handleSaveShipping} className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-end">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Standard COD Shipping (PKR)</span>
            <input
              type="number"
              min={0}
              value={shippingInput}
              onChange={(e) => setShippingInput(e.target.value)}
              className="rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Free Shipping Above (PKR)</span>
            <input
              type="number"
              min={0}
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
              className="rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md tabular-nums"
            />
          </label>
          <button
            type="submit"
            className="px-gutter-lg py-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
          >
            Save Shipping Rules
          </button>
        </form>
      </section>
    </AdminLayout>
  );
}
