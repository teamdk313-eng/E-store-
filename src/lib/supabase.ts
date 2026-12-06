import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ContactSubmission, OrderItemRecord, OrderRecord, Product, StoreSettings } from '@/src/types/store';

// Frontend ONLY uses the public Supabase URL and publishable/anon key.
// NEVER place SUPABASE_SERVICE_ROLE_KEY or ADMIN_PASSCODE in client code.
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

interface SupabaseProductRow {
  id: string;
  slug: string;
  name: string;
  category: Product['category'];
  description: string;
  price: number;
  sale_price: number | null;
  sizes: string[];
  colors: string[];
  stock: number;
  image_url: string;
  gallery: string[];
  badge: Product['badge'];
  is_featured: boolean;
  is_new_arrival: boolean;
  created_at: string;
}

interface SupabaseOrderItemRow {
  product_id: string | null;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  unit_price: number;
}

interface SupabaseOrderRow {
  id: string;
  order_code: string;
  customer_name: string;
  mobile: string;
  whatsapp: string;
  city: string;
  postal_code: string | null;
  address: string;
  notes: string | null;
  promo_code: string | null;
  discount_amount: number;
  subtotal: number;
  shipping_cost: number;
  total: number;
  payment_method: string;
  cod_status: OrderRecord['codStatus'];
  status: OrderRecord['status'];
  channel: OrderRecord['channel'];
  created_at: string;
  order_items?: SupabaseOrderItemRow[];
}

export interface AdminAuthSession {
  accessToken: string;
  email: string;
  role: string;
  provider: 'supabase' | 'server';
}

export async function verifySupabaseAdminRole(
  userId: string,
  appMetadata?: Record<string, unknown>,
): Promise<{ isAdmin: boolean; role: string | null }> {
  if (!supabase) return { isAdmin: false, role: null };

  const metaRole = typeof appMetadata?.role === 'string' ? appMetadata.role : null;
  if (metaRole === 'admin' || metaRole === 'super_admin') {
    return { isAdmin: true, role: metaRole };
  }

  const { data, error } = await supabase
    .from('admin_users')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) {
    return { isAdmin: false, role: null };
  }

  const dbRole = typeof data.role === 'string' ? data.role : null;
  const allowed = dbRole === 'admin' || dbRole === 'super_admin';
  return { isAdmin: allowed, role: allowed ? dbRole : null };
}

export async function signInAdminWithSupabase(
  email: string,
  password: string,
): Promise<AdminAuthSession> {
  if (!supabase) {
    throw new Error('Supabase client environment variables are not configured.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user || !data.session) {
    throw new Error(error?.message || 'Invalid Supabase administrator email or password.');
  }

  const roleCheck = await verifySupabaseAdminRole(
    data.user.id,
    data.user.app_metadata as Record<string, unknown> | undefined,
  );

  if (!roleCheck.isAdmin || !roleCheck.role) {
    await supabase.auth.signOut();
    throw new Error('Access denied: this Supabase account is not assigned an admin role.');
  }

  return {
    accessToken: data.session.access_token,
    email: data.user.email || email.trim(),
    role: roleCheck.role,
    provider: 'supabase',
  };
}

export async function getActiveSupabaseAdminSession(): Promise<AdminAuthSession | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) return null;

  const roleCheck = await verifySupabaseAdminRole(
    data.session.user.id,
    data.session.user.app_metadata as Record<string, unknown> | undefined,
  );

  if (!roleCheck.isAdmin || !roleCheck.role) {
    await supabase.auth.signOut();
    return null;
  }

  return {
    accessToken: data.session.access_token,
    email: data.session.user.email || '',
    role: roleCheck.role,
    provider: 'supabase',
  };
}

export async function signOutAdminFromSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchProductsFromSupabase(): Promise<Product[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return null;
  return (data as SupabaseProductRow[]).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description,
    price: row.price,
    salePrice: row.sale_price,
    sizes: row.sizes || ['M', 'L'],
    colors: row.colors || ['Deep Navy'],
    stock: row.stock,
    imageUrl: row.image_url,
    gallery: row.gallery || [row.image_url],
    badge: row.badge,
    isFeatured: row.is_featured,
    isNewArrival: row.is_new_arrival,
    soldCount: 25,
    createdAt: row.created_at,
  }));
}

export async function upsertProductInSupabase(product: Product): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('products').upsert({
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    description: product.description,
    price: product.price,
    sale_price: product.salePrice,
    sizes: product.sizes,
    colors: product.colors,
    stock: product.stock,
    image_url: product.imageUrl,
    gallery: product.gallery,
    badge: product.badge,
    is_featured: product.isFeatured,
    is_new_arrival: product.isNewArrival,
  });
  return !error;
}

export async function deleteProductInSupabase(productId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('products').delete().eq('id', productId);
  return !error;
}

export async function createOrderInSupabase(order: OrderRecord): Promise<boolean> {
  if (!supabase) return false;
  const { error: orderErr } = await supabase.from('orders').insert({
    id: order.id,
    order_code: order.orderCode,
    customer_name: order.customerName,
    mobile: order.mobile,
    whatsapp: order.whatsapp,
    city: order.city,
    postal_code: order.postalCode,
    address: order.address,
    notes: order.notes,
    promo_code: order.promoCode,
    discount_amount: order.discountAmount,
    subtotal: order.subtotal,
    shipping_cost: order.shippingCost,
    total: order.total,
    payment_method: order.paymentMethod,
    cod_status: order.codStatus,
    status: order.status,
    channel: order.channel,
  });
  if (orderErr) return false;

  if (order.items.length > 0) {
    const { error: itemsErr } = await supabase.from('order_items').insert(
      order.items.map((item) => ({
        order_id: order.id,
        product_id: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.productId)
          ? item.productId
          : null,
        product_name: item.productName,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        unit_price: item.unitPrice,
      })),
    );
    if (itemsErr) return false;
  }
  return true;
}

export async function fetchOrdersForAdminFromSupabase(): Promise<OrderRecord[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });

  if (error || !data) return null;

  return (data as SupabaseOrderRow[]).map((row) => ({
    id: row.id,
    orderCode: row.order_code,
    customerName: row.customer_name,
    mobile: row.mobile,
    whatsapp: row.whatsapp,
    city: row.city,
    postalCode: row.postal_code || '',
    address: row.address,
    notes: row.notes || '',
    promoCode: row.promo_code || '',
    discountAmount: row.discount_amount,
    subtotal: row.subtotal,
    shippingCost: row.shipping_cost,
    total: row.total,
    paymentMethod: 'Cash on Delivery (COD)',
    codStatus: row.cod_status,
    status: row.status,
    channel: row.channel,
    items: (row.order_items || []).map(
      (i): OrderItemRecord => ({
        productId: i.product_id || '',
        productName: i.product_name,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        unitPrice: i.unit_price,
      }),
    ),
    createdAt: row.created_at,
  }));
}

export async function trackOrderFromSupabase(
  orderCode: string,
  mobile?: string,
): Promise<OrderRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('track_order_public', {
    p_order_code: orderCode,
    p_mobile: mobile || '',
  });
  if (error || !data) return null;
  return data as OrderRecord;
}

export async function updateOrderStatusInSupabase(
  orderCode: string,
  status: OrderRecord['status'],
  codStatus: OrderRecord['codStatus'],
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('orders')
    .update({ status, cod_status: codStatus })
    .eq('order_code', orderCode);
  return !error;
}

export async function fetchStoreSettingsFromSupabase(): Promise<Partial<StoreSettings> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('store_settings').select('*').eq('id', 1).single();
  if (error || !data) return null;
  return {
    storeName: data.store_name,
    storePhone: data.store_phone,
    storeWhatsAppDigits: data.store_whatsapp,
    storeEmail: data.store_email,
    storeAddress: data.store_address,
    shippingFee: data.shipping_fee,
    freeShippingThreshold: data.free_shipping_threshold,
  };
}

export async function upsertStoreSettingsInSupabase(settings: Partial<StoreSettings>): Promise<boolean> {
  if (!supabase) return false;
  const payload: Record<string, unknown> = { id: 1 };
  if (settings.storeName !== undefined) payload.store_name = settings.storeName;
  if (settings.storePhone !== undefined) payload.store_phone = settings.storePhone;
  if (settings.storeWhatsAppDigits !== undefined) payload.store_whatsapp = settings.storeWhatsAppDigits;
  if (settings.storeEmail !== undefined) payload.store_email = settings.storeEmail;
  if (settings.storeAddress !== undefined) payload.store_address = settings.storeAddress;
  if (settings.shippingFee !== undefined) payload.shipping_fee = settings.shippingFee;
  if (settings.freeShippingThreshold !== undefined) {
    payload.free_shipping_threshold = settings.freeShippingThreshold;
  }

  const { error } = await supabase.from('store_settings').upsert(payload);
  return !error;
}

export async function submitContactToSupabase(sub: ContactSubmission): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('contact_messages').insert({
    full_name: sub.fullName,
    mobile: sub.mobile,
    email: sub.email,
    subject: sub.subject,
    message: sub.message,
  });
  return !error;
}
