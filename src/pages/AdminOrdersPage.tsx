import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/src/components/AdminLayout';
import { useStore } from '@/src/context/StoreContext';
import type { OrderStatus } from '@/src/types/store';
import { formatPKR } from '@/src/utils/storeLogic';

const STATUS_TABS: ('All' | OrderStatus)[] = [
  'All',
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
];

function badgeMeta(status: OrderStatus): { cls: string; icon: string } {
  switch (status) {
    case 'Pending':
      return { cls: 'bg-golden-yellow-tint text-primary', icon: 'schedule' };
    case 'Confirmed':
      return { cls: 'bg-teal-cyan-tint text-tertiary', icon: 'verified' };
    case 'Packed':
      return { cls: 'bg-surface-container text-primary', icon: 'inventory_2' };
    case 'Shipped':
      return { cls: 'bg-warm-orange-tint text-secondary', icon: 'local_shipping' };
    case 'Delivered':
      return { cls: 'bg-whatsapp-green-dark text-on-primary', icon: 'check_circle' };
    default:
      return { cls: 'bg-surface-container-low text-on-surface-variant', icon: 'cancel' };
  }
}

export function AdminOrdersPage() {
  const { orders, updateOrderStatus, adminLoading } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [selectedCode, setSelectedCode] = useState<string>(orders[0]?.orderCode || '');
  const [page, setPage] = useState(1);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: orders.length };
    for (const s of STATUS_TABS) {
      if (s !== 'All') counts[s] = 0;
    }
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== 'All' && ord.status !== statusFilter) return false;
      if (
        q &&
        !`${ord.orderCode} ${ord.customerName} ${ord.city} ${ord.mobile}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleOrders = filteredOrders.slice((safePage - 1) * pageSize, safePage * pageSize);

  const activeOrder =
    filteredOrders.find((o) => o.orderCode === selectedCode) || filteredOrders[0] || orders[0] || null;

  if (adminLoading) {
    return (
      <AdminLayout title="Order Management" subtitle="Track & fulfill COD and WhatsApp orders">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 rounded-md admin-skeleton" />
          <div className="lg:col-span-5 h-96 rounded-md admin-skeleton" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Order Management"
      subtitle="Verify COD orders, update fulfillment stages, and inspect customer shipping"
      badgeText={`${orders.length} Orders`}
      headerActions={
        <div className="relative w-72">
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
            }}
            placeholder="Search Order ID or customer..."
            aria-label="Search orders"
            className="w-full pl-10 pr-4 py-2 rounded-full border border-outline-variant bg-surface-container-low font-body text-body-md focus:border-primary focus:bg-surface transition-colors"
          />
        </div>
      }
    >
      {/* Mobile Heading & Search */}
      <section className="lg:hidden flex items-center justify-between gap-3">
        <h1 className="font-headline text-headline-lg-mobile text-primary">Orders</h1>
        <span className="font-label text-label-md text-tertiary">{orders.length} Total</span>
      </section>

      <div className="lg:hidden relative">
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
          }}
          placeholder="Search Order ID or customer..."
          aria-label="Search orders"
          className="w-full pl-10 pr-4 py-2.5 rounded-full border border-outline-variant bg-surface font-body text-body-md"
        />
      </div>

      {/* Status Filter Segmented Bar */}
      <section className="flex items-center gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-label-md transition-colors whitespace-nowrap ${
                active
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface text-on-surface border border-outline-variant/60 hover:bg-surface-container-low'
              }`}
            >
              <span>{status === 'All' ? 'All Orders' : status}</span>
              <span
                className={`text-label-sm tabular-nums ${
                  active ? 'text-golden-yellow' : 'text-on-surface-variant'
                }`}
              >
                {statusCounts[status] ?? 0}
              </span>
            </button>
          );
        })}
      </section>

      {/* Desktop Two-Column Split with Sticky Inspector */}
      <div className="hidden lg:grid grid-cols-12 gap-6 lg:gap-8 items-start">
        <section className="col-span-7 bg-surface rounded-md p-6 border border-outline-variant/45 shadow-sm flex flex-col gap-4">
          {visibleOrders.length === 0 ? (
            <div className="py-14 px-4 flex flex-col items-center gap-3 text-center">
              <span className="material-symbols-outlined text-display-lg text-on-surface-variant" aria-hidden="true">
                receipt_long
              </span>
              <h2 className="font-headline text-title-lg text-primary">No Matching Orders</h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                No orders matched your current search or status filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('All');
                  setPage(1);
                }}
                className="mt-1 px-5 py-2 rounded-full bg-secondary text-on-secondary font-label text-label-md hover:bg-warm-orange transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/50">
                    <th className="py-2.5 pr-3 font-label text-label-md text-on-surface-variant">Order ID</th>
                    <th className="py-2.5 pr-3 font-label text-label-md text-on-surface-variant">Customer</th>
                    <th className="py-2.5 pr-3 font-label text-label-md text-on-surface-variant">Date</th>
                    <th className="py-2.5 pr-3 font-label text-label-md text-on-surface-variant text-right">Amount</th>
                    <th className="py-2.5 px-3 font-label text-label-md text-on-surface-variant">COD</th>
                    <th className="py-2.5 pl-3 font-label text-label-md text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {visibleOrders.map((ord) => {
                    const selected = activeOrder?.orderCode === ord.orderCode;
                    const meta = badgeMeta(ord.status);
                    return (
                      <tr
                        key={ord.id}
                        onClick={() => setSelectedCode(ord.orderCode)}
                        className={`cursor-pointer transition-colors ${
                          selected ? 'bg-surface-container-low' : 'hover:bg-surface-container-low/60'
                        }`}
                      >
                        <td className="py-3 pr-3 font-mono text-label-md text-primary tabular-nums whitespace-nowrap">
                          #{ord.orderCode}
                        </td>
                        <td className="py-3 pr-3 font-body text-body-md text-on-surface">
                          {ord.customerName}
                        </td>
                        <td className="py-3 pr-3 font-mono text-label-md text-on-surface-variant tabular-nums whitespace-nowrap">
                          {ord.createdAt.slice(0, 10)}
                        </td>
                        <td className="py-3 pr-3 font-headline text-title-md text-secondary tabular-nums text-right whitespace-nowrap">
                          {formatPKR(ord.total)}
                        </td>
                        <td
                          className={`py-3 px-3 font-label text-label-sm whitespace-nowrap ${
                            ord.codStatus === 'Collected' ? 'text-whatsapp-green-dark' : 'text-on-surface-variant'
                          }`}
                        >
                          {ord.codStatus}
                        </td>
                        <td className="py-3 pl-3">
                          <span
                            className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-md font-label text-label-sm ${meta.cls}`}
                          >
                            <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                              {meta.icon}
                            </span>
                            <span>{ord.status}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-outline-variant/30">
            <span className="font-body text-label-md text-on-surface-variant tabular-nums">
              Showing {visibleOrders.length} of {filteredOrders.length} orders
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

        {/* RIGHT: Sticky Order Details Panel */}
        {activeOrder && (
          <aside className="col-span-5 lg:sticky lg:top-24 bg-surface rounded-md p-6 border border-outline-variant/45 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-on-surface-variant">Order Details</span>
                <h2 className="font-headline text-headline-sm text-primary font-mono tabular-nums">
                  #{activeOrder.orderCode}
                </h2>
              </div>
              {(() => {
                const meta = badgeMeta(activeOrder.status);
                return (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-label-md ${meta.cls}`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {meta.icon}
                    </span>
                    <span>{activeOrder.status}</span>
                  </span>
                );
              })()}
            </div>

            <div className="bg-surface-container-low rounded-DEFAULT p-4 border border-outline-variant/30 flex flex-col gap-1.5">
              <h3 className="font-title text-label-lg text-primary pb-0.5">Customer &amp; Shipping</h3>
              <p className="font-body text-body-md text-on-surface">Name: {activeOrder.customerName}</p>
              <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                Phone: {activeOrder.mobile}
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                Address: {activeOrder.address}, {activeOrder.city}
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                Payment: {activeOrder.paymentMethod} ({activeOrder.codStatus})
              </p>
              {activeOrder.notes && (
                <p className="font-body text-label-md text-tertiary pt-1">
                  Notes: {activeOrder.notes}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="font-title text-label-lg text-primary">Items</h3>
              {activeOrder.items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex items-center justify-between gap-3 text-body-md"
                >
                  <span className="text-on-surface">
                    {item.productName} ({item.size}) × {item.quantity}
                  </span>
                  <span className="font-label text-label-lg text-on-surface tabular-nums shrink-0">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2.5 border-t border-outline-variant/40 mt-1">
                <span className="font-headline text-title-md text-primary">Total</span>
                <span className="font-headline text-title-lg text-secondary tabular-nums">
                  {formatPKR(activeOrder.total)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-3 border-t border-outline-variant/40">
              <span className="font-label text-label-md text-on-surface-variant">Update Order Status</span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Confirmed')}
                  className="py-2 px-3 rounded-full bg-secondary text-on-secondary font-label text-label-md hover:bg-warm-orange transition-colors whitespace-nowrap"
                >
                  Confirm Order
                </button>
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Packed')}
                  className="py-2 px-3 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md hover:bg-surface-container transition-colors whitespace-nowrap"
                >
                  Mark Packed
                </button>
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Shipped')}
                  className="py-2 px-3 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md hover:bg-surface-container transition-colors whitespace-nowrap"
                >
                  Mark Shipped
                </button>
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Delivered')}
                  className="py-2 px-3 rounded-full bg-whatsapp-green-dark text-on-primary font-label text-label-md hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  Mark Delivered
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Orders List */}
      <section className="lg:hidden flex flex-col gap-3">
        {visibleOrders.length === 0 ? (
          <div className="bg-surface rounded-md p-8 border border-outline-variant/40 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-display-lg text-on-surface-variant" aria-hidden="true">
              receipt_long
            </span>
            <h2 className="font-headline text-title-lg text-primary">No Matching Orders</h2>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setPage(1);
              }}
              className="px-5 py-2 rounded-full bg-secondary text-on-secondary font-label text-label-md"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          visibleOrders.map((ord) => {
            const isSelected = activeOrder?.orderCode === ord.orderCode;
            const meta = badgeMeta(ord.status);
            return (
              <article
                key={ord.id}
                onClick={() => setSelectedCode(ord.orderCode)}
                className={`bg-surface rounded-md p-4 shadow-sm flex flex-col gap-3.5 transition-colors ${
                  isSelected ? 'border-2 border-primary' : 'border border-outline-variant/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-mono text-title-md text-primary tabular-nums">
                        #{ord.orderCode}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label text-label-sm ${meta.cls}`}
                      >
                        <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                          {meta.icon}
                        </span>
                        <span>{ord.status}</span>
                      </span>
                    </div>
                    <p className="font-body text-label-md text-on-surface-variant">
                      {ord.customerName} · {ord.createdAt.slice(0, 10)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 shrink-0">
                    <span className="font-headline text-title-md text-secondary tabular-nums">
                      {formatPKR(ord.total)}
                    </span>
                    <span
                      className={`font-label text-label-sm ${
                        ord.codStatus === 'Collected' ? 'text-whatsapp-green-dark' : 'text-on-surface-variant'
                      }`}
                    >
                      COD {ord.codStatus}
                    </span>
                  </div>
                </div>

                {isSelected && (
                  <>
                    <div className="bg-surface-container-low rounded-DEFAULT p-3 border border-outline-variant/30 flex flex-col gap-1">
                      <h3 className="font-label text-label-md text-primary">Shipping Information</h3>
                      <p className="font-body text-label-md text-on-surface-variant tabular-nums">
                        Phone: {ord.mobile}
                      </p>
                      <p className="font-body text-label-md text-on-surface-variant">
                        Address: {ord.address}, {ord.city}
                      </p>
                      <p className="font-body text-label-md text-on-surface pt-1">
                        Items: {ord.items.map((i) => `${i.productName} (${i.size}) x${i.quantity}`).join(', ')}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="font-label text-label-md text-on-surface-variant">Update Status</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateOrderStatus(ord.orderCode, 'Confirmed');
                          }}
                          className="py-2 px-3 rounded-full bg-secondary text-on-secondary font-label text-label-md"
                        >
                          Confirm Order
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateOrderStatus(ord.orderCode, 'Packed');
                          }}
                          className="py-2 px-3 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md"
                        >
                          Mark Packed
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateOrderStatus(ord.orderCode, 'Shipped');
                          }}
                          className="py-2 px-3 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md"
                        >
                          Mark Shipped
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateOrderStatus(ord.orderCode, 'Delivered');
                          }}
                          className="py-2 px-3 rounded-full bg-whatsapp-green-dark text-on-primary font-label text-label-md"
                        >
                          Mark Delivered
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })
        )}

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
    </AdminLayout>
  );
}
