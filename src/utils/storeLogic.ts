import type {
  CartItem,
  CategoryName,
  OrderRecord,
  OrderStatus,
  Product,
  StoreSettings,
} from '@/src/types/store';

export function formatPKR(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  return `PKR ${rounded.toLocaleString('en-US')}`;
}

export function getEffectivePrice(product: Pick<Product, 'price' | 'salePrice'>): number {
  if (product.salePrice !== null && product.salePrice > 0 && product.salePrice < product.price) {
    return product.salePrice;
  }
  return product.price;
}

export function normalizePakistanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length >= 12) {
    return digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length >= 11) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidPakistanMobile(raw: string): boolean {
  const normalized = normalizePakistanPhone(raw);
  return /^3\d{9}$/.test(normalized);
}

export function formatDisplayPakistanMobile(raw: string): string {
  const normalized = normalizePakistanPhone(raw);
  if (/^3\d{9}$/.test(normalized)) {
    return `+92 ${normalized.slice(0, 3)} ${normalized.slice(3)}`;
  }
  return raw.trim();
}

export function calculatePromoDiscount(subtotal: number, promoCode: string): number {
  const code = promoCode.trim().toUpperCase();
  if (!code || subtotal <= 0) return 0;
  if (code === 'WINTER10') return Math.round(subtotal * 0.1);
  if (code === 'COZY500' && subtotal >= 3000) return 500;
  return 0;
}

export function calculateCartTotals(
  items: CartItem[],
  promoCode: string,
  settings: Pick<StoreSettings, 'shippingFee' | 'freeShippingThreshold'>,
  includeShipping: boolean,
) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = calculatePromoDiscount(subtotal, promoCode);
  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingCost =
    !includeShipping || netSubtotal === 0 || netSubtotal >= settings.freeShippingThreshold
      ? 0
      : settings.shippingFee;
  const total = netSubtotal + shippingCost;
  return { itemCount, subtotal, discountAmount, shippingCost, total };
}

export type PriceBucket = 'all' | 'under-2000' | '2000-5000' | 'above-5000';
export type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'best-selling';

export interface ProductFilterOptions {
  category?: CategoryName | 'All' | 'New Arrivals' | 'Sale';
  searchQuery?: string;
  priceBucket?: PriceBucket;
  categories?: CategoryName[];
  sizes?: string[];
  colors?: string[];
  inStockOnly?: boolean;
  sortBy?: SortOption;
}

export function filterAndSortProducts(products: Product[], options: ProductFilterOptions): Product[] {
  const q = (options.searchQuery || '').trim().toLowerCase();
  const filtered = products.filter((p) => {
    const effPrice = getEffectivePrice(p);

    if (options.category && options.category !== 'All') {
      if (options.category === 'New Arrivals' && !p.isNewArrival && p.badge !== 'New') return false;
      if (options.category === 'Sale' && !(p.salePrice !== null && p.salePrice < p.price)) return false;
      if (
        options.category !== 'New Arrivals' &&
        options.category !== 'Sale' &&
        p.category !== options.category
      ) {
        return false;
      }
    }

    if (options.categories && options.categories.length > 0 && !options.categories.includes(p.category)) {
      return false;
    }

    if (options.sizes && options.sizes.length > 0) {
      const hasSize = options.sizes.some((s) => p.sizes.includes(s));
      if (!hasSize) return false;
    }

    if (options.colors && options.colors.length > 0) {
      const hasColor = options.colors.some((c) => p.colors.includes(c));
      if (!hasColor) return false;
    }

    if (options.inStockOnly && p.stock <= 0) {
      return false;
    }

    if (options.priceBucket === 'under-2000' && effPrice >= 2000) return false;
    if (options.priceBucket === '2000-5000' && (effPrice < 2000 || effPrice > 5000)) return false;
    if (options.priceBucket === 'above-5000' && effPrice <= 5000) return false;

    if (q) {
      const hay = `${p.name} ${p.category} ${p.description} ${p.colors.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (options.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
      break;
    case 'price-desc':
      sorted.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
      break;
    case 'newest':
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'best-selling':
      sorted.sort((a, b) => b.soldCount - a.soldCount);
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.soldCount - a.soldCount);
      break;
  }

  return sorted;
}

export function buildWhatsAppOrderMessage(
  items: CartItem[],
  totals: { subtotal: number; discountAmount: number; total: number },
  customer?: { name?: string; phone?: string; city?: string; address?: string },
): string {
  const lines: string[] = ['Assalam-o-Alaikum WinterWear, I would like to place an order:'];
  items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.name} (Size ${item.size}, ${item.color}) x ${item.quantity} — ${formatPKR(
        item.unitPrice * item.quantity,
      )}`,
    );
  });
  if (totals.discountAmount > 0) {
    lines.push(`Promo Discount: -${formatPKR(totals.discountAmount)}`);
  }
  lines.push(`Estimated Total: ${formatPKR(totals.total)} (COD)`);
  if (customer?.name || customer?.city) {
    lines.push('');
    if (customer.name) lines.push(`Name: ${customer.name}`);
    if (customer.phone) lines.push(`Phone: ${customer.phone}`);
    if (customer.city) lines.push(`City: ${customer.city}`);
    if (customer.address) lines.push(`Address: ${customer.address}`);
  }
  return lines.join('\n');
}

export function buildWhatsAppUrl(storeWhatsAppDigits: string, message: string): string {
  const digits = storeWhatsAppDigits.replace(/\D/g, '') || '923004128890';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function generateNextOrderCode(existingOrders: Pick<OrderRecord, 'orderCode'>[]): string {
  let maxNum = 1042;
  for (const ord of existingOrders) {
    const m = ord.orderCode.match(/WW-(\d+)/i);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `WW-${maxNum + 1}`;
}

export const ORDER_TIMELINE_STEPS: { status: OrderStatus; label: string; sublabel: string; icon: string }[] = [
  { status: 'Pending', label: 'Pending', sublabel: 'Order received', icon: 'check' },
  { status: 'Confirmed', label: 'Confirmed', sublabel: 'Verified for COD', icon: 'verified' },
  { status: 'Packed', label: 'Packed', sublabel: 'Ready for courier', icon: 'inventory_2' },
  { status: 'Shipped', label: 'Shipped', sublabel: 'With delivery partner', icon: 'local_shipping' },
  { status: 'Delivered', label: 'Delivered', sublabel: 'COD collected', icon: 'home' },
];

export function getOrderStepIndex(status: OrderStatus): number {
  const idx = ORDER_TIMELINE_STEPS.findIndex((s) => s.status === status);
  return idx >= 0 ? idx : 0;
}

export function findOrderByIdAndMobile(
  orders: OrderRecord[],
  orderCodeInput: string,
  mobileInput?: string,
): OrderRecord | null {
  const cleanCode = orderCodeInput.replace(/^#/, '').trim().toUpperCase();
  if (!cleanCode) return null;
  const targetPhone = mobileInput ? normalizePakistanPhone(mobileInput) : '';

  return (
    orders.find((ord) => {
      const matchesCode = ord.orderCode.toUpperCase() === cleanCode;
      if (!matchesCode) return false;
      if (!targetPhone) return true;
      return normalizePakistanPhone(ord.mobile) === targetPhone;
    }) || null
  );
}
