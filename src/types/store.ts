export type CategoryName =
  | 'Jackets & Coats'
  | 'Sweaters & Jerseys'
  | 'Accessories'
  | 'Trousers & Waistcoats';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type CodStatus = 'Pending' | 'Collected' | 'Waived';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: CategoryName;
  description: string;
  price: number;
  salePrice: number | null;
  sizes: string[];
  colors: string[];
  stock: number;
  imageUrl: string;
  gallery: string[];
  badge: 'New' | 'Sale' | 'Best Seller' | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  soldCount: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  imageUrl: string;
}

export interface OrderItemRecord {
  productId: string;
  productName: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  mobile: string;
  whatsapp: string;
  city: string;
  postalCode: string;
  address: string;
  notes: string;
  promoCode: string;
  discountAmount: number;
  subtotal: number;
  shippingCost: number;
  total: number;
  paymentMethod: 'Cash on Delivery (COD)';
  codStatus: CodStatus;
  status: OrderStatus;
  channel: 'website' | 'whatsapp';
  items: OrderItemRecord[];
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  storePhone: string;
  storeWhatsAppDigits: string;
  storeEmail: string;
  storeAddress: string;
  shippingFee: number;
  freeShippingThreshold: number;
}

export interface ContactSubmission {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AdminProfile {
  fullName: string;
  displayName: string;
  phone: string;
  email: string;
  pendingEmail?: string | null;
  avatarUrl: string;
  role: string;
  updatedAt?: string;
}

