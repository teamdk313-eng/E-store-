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

function badgeClass(status: OrderStatus): string {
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

export function AdminOrdersPage() {
  const { orders, updateOrderStatus } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [selectedCode, setSelectedCode] = useState<string>(orders[0]?.orderCode || '');
  const [page, setPage] = useState(1);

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

  return (
    <AdminLayout
      title="Order Management"
      badgeText={`${orders.length} Orders`}
      headerActions={
        <div className="relative w-72">
          <span
            className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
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
            className="w-full pl-10 pr-gutter-md py-gutter-xs rounded-full border border-outline-variant bg-surface-container-low font-body text-body-md"
          />
        </div>
      }
    >
      {/* Mobile Heading & Search (matches Stitch OrderManagementMobile) */}
      <section className="lg:hidden flex items-center justify-between gap-gutter-sm">
        <h1 className="font-headline text-headline-lg-mobile text-primary">Orders</h1>
        <span className="px-gutter-sm py-gutter-xs rounded-full bg-teal-cyan-tint text-tertiary font-label text-label-sm">
          {orders.length} Total
        </span>
      </section>

      <div className="lg:hidden relative">
        <span
          className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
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
          className="w-full pl-10 pr-gutter-md py-gutter-sm rounded-full border border-outline-variant bg-surface font-body text-body-md"
        />
      </div>

      {/* Status Filter Bar */}
      <section className="flex items-center gap-gutter-xs overflow-x-auto pb-1">
        {STATUS_TABS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => {
              setStatusFilter(status);
              setPage(1);
            }}
            className={`shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
              statusFilter === status
                ? 'bg-primary text-on-primary'
                : 'bg-surface text-on-surface border border-outline-variant'
            }`}
          >
            {status === 'All' ? 'All Orders' : status}
          </button>
        ))}
      </section>

      {/* Desktop Two-Column Split */}
      <div className="hidden lg:grid grid-cols-12 gap-gutter-xl items-start">
        <section className="col-span-7 bg-surface rounded-md p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-md">
          {visibleOrders.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant py-gutter-lg text-center">
              No orders matched your current search or filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/50">
                    <th className="py-gutter-sm pr-gutter-sm font-label text-label-md text-on-surface-variant">Order ID</th>
                    <th className="py-gutter-sm pr-gutter-sm font-label text-label-md text-on-surface-variant">Customer</th>
                    <th className="py-gutter-sm pr-gutter-sm font-label text-label-md text-on-surface-variant">Date</th>
                    <th className="py-gutter-sm pr-gutter-sm font-label text-label-md text-on-surface-variant">Amount</th>
                    <th className="py-gutter-sm pr-gutter-sm font-label text-label-md text-on-surface-variant">COD</th>
                    <th className="py-gutter-sm font-label text-label-md text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {visibleOrders.map((ord) => {
                    const selected = activeOrder?.orderCode === ord.orderCode;
                    return (
                      <tr
                        key={ord.id}
                        onClick={() => setSelectedCode(ord.orderCode)}
                        className={`cursor-pointer ${selected ? 'bg-surface-container-low' : 'hover:bg-surface-container-low/60'}`}
                      >
                        <td className="py-gutter-sm pr-gutter-sm font-title text-label-lg text-primary tabular-nums whitespace-nowrap">
                          #{ord.orderCode}
                        </td>
                        <td className="py-gutter-sm pr-gutter-sm font-body text-body-md text-on-surface">
                          {ord.customerName}
                        </td>
                        <td className="py-gutter-sm pr-gutter-sm font-body text-body-md text-on-surface-variant tabular-nums">
                          {ord.createdAt.slice(0, 10)}
                        </td>
                        <td className="py-gutter-sm pr-gutter-sm font-headline text-title-md text-secondary tabular-nums">
                          {formatPKR(ord.total)}
                        </td>
                        <td
                          className={`py-gutter-sm pr-gutter-sm font-label text-label-sm ${
                            ord.codStatus === 'Collected' ? 'text-whatsapp-green-dark' : 'text-on-surface-variant'
                          }`}
                        >
                          {ord.codStatus}
                        </td>
                        <td className="py-gutter-sm">
                          <span
                            className={`inline-flex items-center whitespace-nowrap px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${badgeClass(
                              ord.status,
                            )}`}
                          >
                            {ord.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between pt-gutter-sm border-t border-outline-variant/30">
            <span className="font-body text-label-md text-on-surface-variant">
              Showing {visibleOrders.length} of {filteredOrders.length} orders
            </span>
            <nav aria-label="Pagination" className="flex items-center gap-gutter-xs">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  aria-current={safePage === pNum ? 'page' : undefined}
                  onClick={() => setPage(pNum)}
                  className={`w-9 h-9 rounded-full font-label text-label-md tabular-nums ${
                    safePage === pNum
                      ? 'bg-secondary text-on-secondary'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                >
                  {pNum}
                </button>
              ))}
            </nav>
          </div>
        </section>

        {/* RIGHT: Order Details Panel */}
        {activeOrder && (
          <aside className="col-span-5 bg-surface rounded-md p-gutter-lg border border-outline-variant/40 shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-outline-variant/40 pb-gutter-sm">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-on-surface-variant">Order Details</span>
                <h2 className="font-headline text-headline-sm text-primary tabular-nums">
                  #{activeOrder.orderCode}
                </h2>
              </div>
              <span
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${badgeClass(
                  activeOrder.status,
                )}`}
              >
                {activeOrder.status}
              </span>
            </div>

            <div className="bg-surface-container-low rounded-DEFAULT p-gutter-md flex flex-col gap-gutter-xs">
              <h3 className="font-title text-label-lg text-primary">Customer &amp; Shipping</h3>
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
                <p className="font-body text-label-md text-tertiary pt-gutter-xs">
                  Notes: {activeOrder.notes}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-title text-label-lg text-primary">Items</h3>
              {activeOrder.items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-md text-on-surface">
                    {item.productName} ({item.size}) × {item.quantity}
                  </span>
                  <span className="font-label text-label-lg text-on-surface tabular-nums shrink-0">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant/40 mt-gutter-xs">
                <span className="font-headline text-title-md text-primary">Total</span>
                <span className="font-headline text-title-lg text-secondary tabular-nums">
                  {formatPKR(activeOrder.total)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline-variant/40">
              <span className="font-label text-label-md text-on-surface-variant">Update Order Status</span>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Confirmed')}
                  className="py-gutter-xs px-gutter-md rounded-full bg-secondary text-on-secondary font-label text-label-md hover:bg-warm-orange"
                >
                  Confirm Order
                </button>
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Packed')}
                  className="py-gutter-xs px-gutter-md rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md hover:bg-surface-container"
                >
                  Mark Packed
                </button>
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Shipped')}
                  className="py-gutter-xs px-gutter-md rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md hover:bg-surface-container"
                >
                  Mark Shipped
                </button>
                <button
                  type="button"
                  onClick={() => updateOrderStatus(activeOrder.orderCode, 'Delivered')}
                  className="py-gutter-xs px-gutter-md rounded-full bg-whatsapp-green-dark text-on-primary font-label text-label-md hover:opacity-90"
                >
                  Mark Delivered
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Orders List (matches Stitch OrderManagementMobile) */}
      <section className="lg:hidden flex flex-col gap-gutter-sm">
        {visibleOrders.map((ord) => {
          const isSelected = activeOrder?.orderCode === ord.orderCode;
          return (
            <article
              key={ord.id}
              onClick={() => setSelectedCode(ord.orderCode)}
              className={`bg-surface rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md ${
                isSelected ? 'border-2 border-primary' : 'border border-outline-variant/40'
              }`}
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs">
                    <h2 className="font-headline text-title-md text-primary tabular-nums">
                      #{ord.orderCode}
                    </h2>
                    <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${badgeClass(ord.status)}`}>
                      {ord.status}
                    </span>
                  </div>
                  <p className="font-body text-label-md text-on-surface-variant">
                    {ord.customerName} · {ord.createdAt.slice(0, 10)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-gutter-xs shrink-0">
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
                  <div className="bg-surface-container-low rounded-DEFAULT p-gutter-sm border border-outline-variant/30 flex flex-col gap-gutter-xs">
                    <h3 className="font-label text-label-md text-primary">Shipping Information</h3>
                    <p className="font-body text-label-md text-on-surface-variant">Phone: {ord.mobile}</p>
                    <p className="font-body text-label-md text-on-surface-variant">
                      Address: {ord.address}, {ord.city}
                    </p>
                    <p className="font-body text-label-md text-on-surface pt-gutter-xs">
                      Items: {ord.items.map((i) => `${i.productName} (${i.size}) x${i.quantity}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface-variant">Update Status</span>
                    <div className="grid grid-cols-2 gap-gutter-xs">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateOrderStatus(ord.orderCode, 'Confirmed');
                        }}
                        className="py-gutter-xs px-gutter-sm rounded-full bg-secondary text-on-secondary font-label text-label-md"
                      >
                        Confirm Order
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateOrderStatus(ord.orderCode, 'Packed');
                        }}
                        className="py-gutter-xs px-gutter-sm rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md"
                      >
                        Mark Packed
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateOrderStatus(ord.orderCode, 'Shipped');
                        }}
                        className="py-gutter-xs px-gutter-sm rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md"
                      >
                        Mark Shipped
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateOrderStatus(ord.orderCode, 'Delivered');
                        }}
                        className="py-gutter-xs px-gutter-sm rounded-full bg-whatsapp-green-dark text-on-primary font-label text-label-md"
                      >
                        Mark Delivered
                      </button>
                    </div>
                  </div>
                </>
              )}
            </article>
          );
        })}

        <nav aria-label="Pagination" className="flex items-center justify-center gap-gutter-xs pt-gutter-sm">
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
