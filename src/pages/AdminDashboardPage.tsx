import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/src/components/AdminLayout';
import { useStore } from '@/src/context/StoreContext';
import type { OrderStatus } from '@/src/types/store';
import { formatPKR } from '@/src/utils/storeLogic';

function statusBadgeStyle(status: OrderStatus): { badge: string; icon: string } {
  switch (status) {
    case 'Pending':
      return { badge: 'bg-golden-yellow-tint text-primary', icon: 'schedule' };
    case 'Confirmed':
      return { badge: 'bg-teal-cyan-tint text-tertiary', icon: 'verified' };
    case 'Packed':
      return { badge: 'bg-surface-container text-primary', icon: 'inventory_2' };
    case 'Shipped':
      return { badge: 'bg-warm-orange-tint text-secondary', icon: 'local_shipping' };
    case 'Delivered':
      return { badge: 'bg-whatsapp-green-dark text-on-primary', icon: 'check_circle' };
    default:
      return { badge: 'bg-surface-container-low text-on-surface-variant', icon: 'cancel' };
  }
}

const WEEKLY_DISTRIBUTION = [
  { day: 'Mon', heightPercent: 45, barClass: 'bg-teal-cyan', multiplier: 0.45 },
  { day: 'Tue', heightPercent: 62, barClass: 'bg-teal-cyan', multiplier: 0.62 },
  { day: 'Wed', heightPercent: 55, barClass: 'bg-primary', multiplier: 0.55 },
  { day: 'Thu', heightPercent: 80, barClass: 'bg-secondary', multiplier: 0.8 },
  { day: 'Fri', heightPercent: 100, barClass: 'bg-secondary', multiplier: 1 },
  { day: 'Sat', heightPercent: 82, barClass: 'bg-golden-yellow', multiplier: 0.82 },
  { day: 'Sun', heightPercent: 58, barClass: 'bg-primary', multiplier: 0.58 },
];

export function AdminDashboardPage() {
  const { products, orders, settings, updateSettings, navigate, supabaseEnabled, adminLoading } = useStore();
  const [shippingInput, setShippingInput] = useState(String(settings.shippingFee));
  const [thresholdInput, setThresholdInput] = useState(String(settings.freeShippingThreshold));
  const [selectedDay, setSelectedDay] = useState<string>('Fri');

  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const lowStockCount = products.filter((p) => p.stock <= 8).length;
    const totalProducts = products.length;
    return { totalOrders, totalRevenue, pendingOrders, totalProducts, lowStockCount };
  }, [orders, products]);

  const activeDaySummary = useMemo(() => {
    const dayObj = WEEKLY_DISTRIBUTION.find((d) => d.day === selectedDay) || WEEKLY_DISTRIBUTION[4];
    const estimatedAmount = Math.round(metrics.totalRevenue * dayObj.multiplier * 0.25);
    return { day: dayObj.day, estimatedAmount };
  }, [metrics.totalRevenue, selectedDay]);

  const handleSaveShipping = (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Math.max(0, Number(shippingInput) || 0);
    const threshold = Math.max(0, Number(thresholdInput) || 0);
    updateSettings({ shippingFee: fee, freeShippingThreshold: threshold });
  };

  if (adminLoading) {
    return (
      <AdminLayout title="Dashboard" subtitle="Store overview & daily operations">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-32 rounded-md admin-skeleton" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-72 rounded-md admin-skeleton" />
          <div className="lg:col-span-7 h-72 rounded-md admin-skeleton" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="Store performance, COD orders, and shipping rules"
      badgeText={supabaseEnabled ? 'Live Database' : 'Live Store State'}
      headerActions={
        <>
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="inline-flex items-center gap-2 bg-secondary text-on-secondary font-label text-label-md px-4 py-2 rounded-full shadow-sm hover:bg-warm-orange transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add_circle
            </span>
            <span>Add New Product</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/orders')}
            className="inline-flex items-center gap-2 bg-primary text-on-primary font-label text-label-md px-4 py-2 rounded-full hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              pending_actions
            </span>
            <span>Manage Orders</span>
          </button>
        </>
      }
    >
      {/* Mobile Page Title & Quick Actions */}
      <section className="lg:hidden flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-headline text-headline-lg-mobile text-primary">Admin Dashboard</h1>
          <span className="font-label text-label-sm text-tertiary">
            {supabaseEnabled ? 'Live DB' : 'Live State'}
          </span>
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          Store overview for WinterWear Pakistan.
        </p>
      </section>

      <section className="lg:hidden grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigate('/admin/products')}
          className="inline-flex items-center justify-center gap-1.5 bg-secondary text-on-secondary font-label text-label-md px-4 py-2.5 rounded-full shadow-sm hover:bg-warm-orange transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add_circle
          </span>
          <span>Add Product</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/admin/orders')}
          className="inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary font-label text-label-md px-4 py-2.5 rounded-full shadow-sm hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            pending_actions
          </span>
          <span>Pending Orders</span>
        </button>
      </section>

      {/* KPI Row (2x2 mobile, 4-col desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <article className="admin-card-enter admin-card-hover bg-surface rounded-md p-5 lg:p-6 border border-outline-variant/45 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-variant">Total Orders</span>
            <span className="w-9 h-9 rounded-DEFAULT bg-teal-cyan-tint text-tertiary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                shopping_bag
              </span>
            </span>
          </div>
          <p className="font-headline text-headline-md lg:text-headline-lg text-primary tabular-nums">
            {metrics.totalOrders}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            COD &amp; WhatsApp combined
          </span>
        </article>

        <article className="admin-card-enter admin-card-hover bg-surface rounded-md p-5 lg:p-6 border border-outline-variant/45 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-variant">Total Revenue</span>
            <span className="w-9 h-9 rounded-DEFAULT bg-warm-orange-tint text-secondary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                payments
              </span>
            </span>
          </div>
          <p className="font-headline text-title-lg lg:text-headline-md text-secondary tabular-nums">
            {formatPKR(metrics.totalRevenue)}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            Active PKR order volume
          </span>
        </article>

        <article className="admin-card-enter admin-card-hover bg-surface rounded-md p-5 lg:p-6 border border-outline-variant/45 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-variant">Pending Orders</span>
            <span className="w-9 h-9 rounded-DEFAULT bg-golden-yellow-tint text-primary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                schedule
              </span>
            </span>
          </div>
          <p className="font-headline text-headline-md lg:text-headline-lg text-primary tabular-nums">
            {metrics.pendingOrders}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            Awaiting COD verification
          </span>
        </article>

        <article className="admin-card-enter admin-card-hover bg-surface rounded-md p-5 lg:p-6 border border-outline-variant/45 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-variant">Total Products</span>
            <span className="w-9 h-9 rounded-DEFAULT bg-surface-container text-primary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                checkroom
              </span>
            </span>
          </div>
          <p className="font-headline text-headline-md lg:text-headline-lg text-primary tabular-nums">
            {metrics.totalProducts}
          </p>
          <span className="font-body text-label-sm lg:text-label-md text-on-surface-variant">
            {metrics.lowStockCount > 0
              ? `${metrics.lowStockCount} low-stock alert${metrics.lowStockCount === 1 ? '' : 's'}`
              : 'All catalog stock healthy'}
          </span>
        </article>
      </section>

      {/* Chart + Recent Orders Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Weekly Sales Overview */}
        <section className="lg:col-span-5 bg-surface rounded-md p-6 border border-outline-variant/45 shadow-sm flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-title-lg text-primary">Sales Overview</h2>
              <p className="font-body text-label-md text-on-surface-variant">
                {activeDaySummary.day} estimate: <span className="font-mono text-primary tabular-nums">{formatPKR(activeDaySummary.estimatedAmount)}</span>
              </p>
            </div>
            <span className="font-label text-label-md text-on-surface-variant">Weekly PKR</span>
          </div>

          <div className="grid grid-cols-7 gap-2 lg:gap-3 items-end h-44 lg:h-56 pt-4 border-b border-outline-variant/40 pb-2">
            {WEEKLY_DISTRIBUTION.map((bar) => {
              const isSelected = bar.day === selectedDay;
              return (
                <button
                  key={bar.day}
                  type="button"
                  onClick={() => setSelectedDay(bar.day)}
                  onMouseEnter={() => setSelectedDay(bar.day)}
                  aria-label={`${bar.day} estimated sales ${formatPKR(metrics.totalRevenue * bar.multiplier * 0.25)}`}
                  className="flex flex-col items-center gap-2 h-full justify-end group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm"
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      style={{ height: `${bar.heightPercent}%` }}
                      className={`w-full rounded-t-sm transition-all duration-200 ${bar.barClass} ${
                        isSelected ? 'opacity-100 ring-2 ring-primary/30' : 'opacity-75 group-hover:opacity-100'
                      }`}
                    />
                  </div>
                  <span
                    className={`font-label text-label-sm lg:text-label-md ${
                      isSelected ? 'text-primary font-semibold' : 'text-on-surface-variant'
                    }`}
                  >
                    {bar.day}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="font-body text-label-md text-on-surface-variant">
            Weekly dispatch distribution across Lahore, Islamabad, Karachi, and Rawalpindi.
          </p>
        </section>

        {/* Recent Orders Table (Desktop) & Cards (Mobile) */}
        <section className="lg:col-span-7 bg-surface rounded-md p-6 border border-outline-variant/45 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-title-lg text-primary">Recent Orders</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/orders')}
              className="inline-flex items-center gap-1 font-label text-label-md text-secondary hover:underline whitespace-nowrap"
            >
              <span>View All Orders</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-headline-lg text-on-surface-variant" aria-hidden="true">
                receipt_long
              </span>
              <p className="font-body text-body-md text-on-surface-variant">
                No orders recorded yet. New COD and WhatsApp orders appear here automatically.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/50">
                      <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant">Order ID</th>
                      <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant">Customer</th>
                      <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant">City</th>
                      <th className="py-2.5 pr-4 font-label text-label-md text-on-surface-variant text-right">Amount</th>
                      <th className="py-2.5 pl-4 font-label text-label-md text-on-surface-variant">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {orders.slice(0, 6).map((order) => {
                      const st = statusBadgeStyle(order.status);
                      return (
                        <tr
                          key={order.id}
                          onClick={() => navigate('/admin/orders')}
                          className="cursor-pointer hover:bg-surface-container-low transition-colors"
                        >
                          <td className="py-3 pr-4 font-mono text-label-md text-primary tabular-nums whitespace-nowrap">
                            #{order.orderCode}
                          </td>
                          <td className="py-3 pr-4 font-body text-body-md text-on-surface">
                            {order.customerName}
                          </td>
                          <td className="py-3 pr-4 font-body text-body-md text-on-surface-variant">
                            {order.city}
                          </td>
                          <td className="py-3 pr-4 font-headline text-title-md text-secondary tabular-nums text-right whitespace-nowrap">
                            {formatPKR(order.total)}
                          </td>
                          <td className="py-3 pl-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-label text-label-sm whitespace-nowrap ${st.badge}`}
                            >
                              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                                {st.icon}
                              </span>
                              <span>{order.status}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden flex flex-col gap-2.5">
                {orders.slice(0, 5).map((order) => {
                  const st = statusBadgeStyle(order.status);
                  return (
                    <article
                      key={order.id}
                      onClick={() => navigate('/admin/orders')}
                      className="p-3.5 rounded-DEFAULT bg-surface-container-low border border-outline-variant/35 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-label-md text-primary tabular-nums">
                            #{order.orderCode}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label text-label-sm ${st.badge}`}
                          >
                            <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                              {st.icon}
                            </span>
                            <span>{order.status}</span>
                          </span>
                        </div>
                        <span className="font-body text-label-md text-on-surface-variant truncate">
                          {order.customerName} · {order.city}
                        </span>
                      </div>
                      <span className="font-headline text-title-md text-secondary tabular-nums shrink-0">
                        {formatPKR(order.total)}
                      </span>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Store Shipping Configuration */}
      <section className="bg-surface rounded-md p-6 border border-outline-variant/45 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-outline-variant/35 pb-3">
          <h2 className="font-headline text-title-lg text-primary">COD Shipping Configuration</h2>
          <span className="font-label text-label-md text-tertiary">Applies to Cart &amp; Checkout</span>
        </div>
        <form onSubmit={handleSaveShipping} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Standard COD Shipping (PKR)</span>
            <input
              type="number"
              min={0}
              value={shippingInput}
              onChange={(e) => setShippingInput(e.target.value)}
              className="rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">Free Shipping Above (PKR)</span>
            <input
              type="number"
              min={0}
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
              className="rounded-DEFAULT border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-body-md tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Save Shipping Rules
          </button>
        </form>
      </section>
    </AdminLayout>
  );
}
