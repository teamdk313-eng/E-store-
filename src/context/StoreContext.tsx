import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_STORE_SETTINGS,
  SEED_ORDERS,
  SEED_PRODUCTS,
} from '@/src/data/seedCatalog';
import {
  createOrderInSupabase,
  deleteProductInSupabase,
  fetchOrdersForAdminFromSupabase,
  fetchProductsFromSupabase,
  fetchStoreSettingsFromSupabase,
  getActiveSupabaseAdminSession,
  isSupabaseConfigured,
  mapSupabaseUserToAdminProfile,
  signOutAdminFromSupabase,
  submitContactToSupabase,
  supabase,
  trackOrderFromSupabase,
  updateOrderStatusInSupabase,
  updateSupabaseAdminEmail,
  updateSupabaseAdminPassword,
  updateSupabaseAdminProfile,
  upsertProductInSupabase,
  upsertStoreSettingsInSupabase,
  verifySupabaseAdminRole,
} from '@/src/lib/supabase';
import type {
  AdminProfile,
  CartItem,
  CodStatus,
  ContactSubmission,
  OrderRecord,
  OrderStatus,
  Product,
  StoreSettings,
} from '@/src/types/store';
import {
  calculateCartTotals,
  findOrderByIdAndMobile,
  generateNextOrderCode,
  getEffectivePrice,
} from '@/src/utils/storeLogic';

const PRODUCTS_STORAGE_KEY = 'winterwear_products_v1';
const ORDERS_STORAGE_KEY = 'winterwear_orders_v1';
const CART_STORAGE_KEY = 'winterwear_cart_v1';
const SETTINGS_STORAGE_KEY = 'winterwear_settings_v1';

const DEFAULT_CART: CartItem[] = [
  {
    productId: SEED_PRODUCTS[0].id,
    name: SEED_PRODUCTS[0].name,
    size: 'M',
    color: 'Deep Navy',
    quantity: 1,
    unitPrice: getEffectivePrice(SEED_PRODUCTS[0]),
    imageUrl: SEED_PRODUCTS[0].imageUrl,
  },
  {
    productId: SEED_PRODUCTS[2].id,
    name: SEED_PRODUCTS[2].name,
    size: 'L',
    color: 'Rust Orange',
    quantity: 1,
    unitPrice: getEffectivePrice(SEED_PRODUCTS[2]),
    imageUrl: SEED_PRODUCTS[2].imageUrl,
  },
];

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  products: Product[];
  orders: OrderRecord[];
  cart: CartItem[];
  promoCode: string;
  setPromoCode: (code: string) => void;
  cartTotals: {
    itemCount: number;
    subtotal: number;
    discountAmount: number;
    shippingCost: number;
    total: number;
  };
  settings: StoreSettings;
  updateSettings: (next: Partial<StoreSettings>) => void;
  addToCart: (product: Product, size?: string, color?: string, quantity?: number) => void;
  updateCartQty: (productId: string, size: string, color: string, delta: number) => void;
  removeCartItem: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  placeCodOrder: (input: {
    customerName: string;
    mobile: string;
    whatsapp: string;
    city: string;
    postalCode: string;
    address: string;
    notes: string;
    channel?: 'website' | 'whatsapp';
  }) => Promise<OrderRecord>;
  lastPlacedOrder: OrderRecord | null;
  saveProduct: (product: Omit<Product, 'id' | 'slug' | 'createdAt' | 'soldCount'> & { id?: string }) => Promise<Product>;
  deleteProduct: (productId: string) => Promise<void>;
  updateOrderStatus: (orderCode: string, status: OrderStatus) => Promise<void>;
  submitContactMessage: (input: Omit<ContactSubmission, 'id' | 'createdAt'>) => Promise<void>;
  lookupOrder: (orderCode: string, mobile?: string) => Promise<OrderRecord | null>;
  adminToken: string | null;
  adminEmail: string | null;
  adminRole: string | null;
  adminAuthProvider: 'supabase' | 'server' | null;
  adminProfile: AdminProfile | null;
  adminLoading: boolean;
  setAdminSession: (
    token: string | null,
    email: string | null,
    role?: string | null,
    provider?: 'supabase' | 'server' | null,
    profile?: AdminProfile | null,
  ) => void;
  updateAdminProfile: (input: {
    fullName: string;
    displayName: string;
    phone: string;
    avatarUrl: string;
  }) => Promise<AdminProfile>;
  updateAdminEmail: (newEmail: string) => Promise<{
    pendingEmail: string | null;
    emailChangedImmediately: boolean;
    message: string;
  }>;
  updateAdminPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
  advisorOpen: boolean;
  setAdvisorOpen: (open: boolean) => void;
  supabaseEnabled: boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/',
  );
  const [products, setProducts] = useState<Product[]>(() =>
    safeReadJson<Product[]>(PRODUCTS_STORAGE_KEY, SEED_PRODUCTS),
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    safeReadJson<OrderRecord[]>(ORDERS_STORAGE_KEY, SEED_ORDERS),
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadJson<CartItem[]>(CART_STORAGE_KEY, DEFAULT_CART),
  );
  const [promoCode, setPromoCode] = useState<string>('');
  const [settings, setSettings] = useState<StoreSettings>(() =>
    safeReadJson<StoreSettings>(SETTINGS_STORAGE_KEY, DEFAULT_STORE_SETTINGS),
  );
  const [lastPlacedOrder, setLastPlacedOrder] = useState<OrderRecord | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [adminAuthProvider, setAdminAuthProvider] = useState<'supabase' | 'server' | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [adminLoading, setAdminLoading] = useState<boolean>(isSupabaseConfigured);
  const [toast, setToast] = useState<string | null>(null);
  const [advisorOpen, setAdvisorOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAdminLoading(false);
      return;
    }
    let active = true;
    setAdminLoading(true);
    fetchProductsFromSupabase().then((remoteProducts) => {
      if (active && remoteProducts && remoteProducts.length > 0) {
        setProducts(remoteProducts);
      }
    });
    fetchStoreSettingsFromSupabase().then((remoteSettings) => {
      if (active && remoteSettings) {
        setSettings((prev) => ({ ...prev, ...remoteSettings }));
      }
    });

    getActiveSupabaseAdminSession()
      .then((session) => {
        if (!active) return;
        if (session) {
          setAdminToken(session.accessToken);
          setAdminEmail(session.email);
          setAdminRole(session.role);
          setAdminAuthProvider('supabase');
          setAdminProfile(session.profile);
          fetchOrdersForAdminFromSupabase().then((remoteOrders) => {
            if (active && remoteOrders) setOrders(remoteOrders);
          });
        }
      })
      .finally(() => {
        if (active) setAdminLoading(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session?.user) {
        setAdminToken((prev) => (adminAuthProvider === 'supabase' ? null : prev));
        setAdminProfile((prev) => (adminAuthProvider === 'supabase' ? null : prev));
        return;
      }
      verifySupabaseAdminRole(
        session.user.id,
        session.user.app_metadata as Record<string, unknown> | undefined,
      ).then((check) => {
        if (!active) return;
        if (check.isAdmin && check.role) {
          setAdminToken(session.access_token);
          setAdminEmail(session.user.email || '');
          setAdminRole(check.role);
          setAdminAuthProvider('supabase');
          setAdminProfile(mapSupabaseUserToAdminProfile(session.user, check.role));
          fetchOrdersForAdminFromSupabase().then((remoteOrders) => {
            if (active && remoteOrders) setOrders(remoteOrders);
          });
        } else {
          signOutAdminFromSupabase();
          setAdminToken(null);
          setAdminEmail(null);
          setAdminRole(null);
          setAdminAuthProvider(null);
          setAdminProfile(null);
        }
      });
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [adminAuthProvider]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const navigate = useCallback((to: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname + window.location.search !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const cartTotals = useMemo(
    () => calculateCartTotals(cart, promoCode, settings, true),
    [cart, promoCode, settings],
  );

  const addToCart = useCallback(
    (product: Product, size?: string, color?: string, quantity = 1) => {
      const chosenSize = size || product.sizes[0] || 'M';
      const chosenColor = color || product.colors[0] || 'Deep Navy';
      const unitPrice = getEffectivePrice(product);
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.size === chosenSize && i.color === chosenColor,
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
          return copy;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            size: chosenSize,
            color: chosenColor,
            quantity,
            unitPrice,
            imageUrl: product.imageUrl,
          },
        ];
      });
      showToast(`Added ${product.name} (${chosenSize}) to bag`);
    },
    [showToast],
  );

  const updateCartQty = useCallback((productId: string, size: string, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.size === size && item.color === color) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const removeCartItem = useCallback((productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size && item.color === color)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode('');
  }, []);

  const placeCodOrder = useCallback(
    async (input: {
      customerName: string;
      mobile: string;
      whatsapp: string;
      city: string;
      postalCode: string;
      address: string;
      notes: string;
      channel?: 'website' | 'whatsapp';
    }) => {
      const totals = calculateCartTotals(cart, promoCode, settings, true);
      const orderCode = generateNextOrderCode(orders);
      const newOrder: OrderRecord = {
        id: crypto.randomUUID(),
        orderCode,
        customerName: input.customerName.trim(),
        mobile: input.mobile.trim(),
        whatsapp: input.whatsapp.trim() || input.mobile.trim(),
        city: input.city,
        postalCode: input.postalCode.trim(),
        address: input.address.trim(),
        notes: input.notes.trim(),
        promoCode: promoCode.trim().toUpperCase(),
        discountAmount: totals.discountAmount,
        subtotal: totals.subtotal,
        shippingCost: totals.shippingCost,
        total: totals.total,
        paymentMethod: 'Cash on Delivery (COD)',
        codStatus: 'Pending',
        status: 'Pending',
        channel: input.channel || 'website',
        items: cart.map((c) => ({
          productId: c.productId,
          productName: c.name,
          size: c.size,
          color: c.color,
          quantity: c.quantity,
          unitPrice: c.unitPrice,
          imageUrl: c.imageUrl,
        })),
        createdAt: new Date().toISOString(),
      };

      await createOrderInSupabase(newOrder);
      setOrders((prev) => [newOrder, ...prev]);
      setLastPlacedOrder(newOrder);
      clearCart();
      return newOrder;
    },
    [cart, clearCart, orders, promoCode, settings],
  );

  const saveProduct = useCallback(
    async (input: Omit<Product, 'id' | 'slug' | 'createdAt' | 'soldCount'> & { id?: string }) => {
      const existing = input.id ? products.find((p) => p.id === input.id) : undefined;
      const slug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const saved: Product = {
        ...input,
        id: existing ? existing.id : `ww-prod-${Date.now()}`,
        slug: existing ? existing.slug : `${slug}-${Date.now().toString().slice(-4)}`,
        soldCount: existing ? existing.soldCount : 0,
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
      };
      await upsertProductInSupabase(saved);
      setProducts((prev) =>
        existing ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev],
      );
      showToast(existing ? `Updated "${saved.name}"` : `Added "${saved.name}" to catalog`);
      return saved;
    },
    [products, showToast],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      await deleteProductInSupabase(productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showToast('Product removed from catalog');
    },
    [showToast],
  );

  const updateOrderStatus = useCallback(
    async (orderCode: string, status: OrderStatus) => {
      const codStatus: CodStatus = status === 'Delivered' ? 'Collected' : 'Pending';
      await updateOrderStatusInSupabase(orderCode, status, codStatus);
      setOrders((prev) =>
        prev.map((o) => (o.orderCode === orderCode ? { ...o, status, codStatus } : o)),
      );
      showToast(`Order #${orderCode} updated to ${status}`);
    },
    [showToast],
  );

  const updateSettings = useCallback(
    (next: Partial<StoreSettings>) => {
      setSettings((prev) => ({ ...prev, ...next }));
      if (isSupabaseConfigured) {
        upsertStoreSettingsInSupabase(next).catch(() => {});
      }
      showToast('Store settings saved');
    },
    [showToast],
  );

  const submitContactMessage = useCallback(async (input: Omit<ContactSubmission, 'id' | 'createdAt'>) => {
    const submission: ContactSubmission = {
      ...input,
      id: `msg-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    await submitContactToSupabase(submission);
  }, []);

  const lookupOrder = useCallback(
    async (orderCode: string, mobile?: string): Promise<OrderRecord | null> => {
      const local = findOrderByIdAndMobile(orders, orderCode, mobile);
      if (local) return local;

      if (isSupabaseConfigured) {
        const rpcOrder = await trackOrderFromSupabase(orderCode, mobile);
        if (rpcOrder) return rpcOrder;
      }

      try {
        const res = await fetch('/api/orders/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderCode, mobile: mobile || '' }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { order?: OrderRecord | null };
          if (payload.order) return payload.order;
        }
      } catch {
        // Offline / local fallback
      }
      return null;
    },
    [orders],
  );

  const setAdminSession = useCallback(
    (
      token: string | null,
      email: string | null,
      role: string | null = 'admin',
      provider: 'supabase' | 'server' | null = isSupabaseConfigured ? 'supabase' : 'server',
      profile: AdminProfile | null = null,
    ) => {
      setAdminToken(token);
      setAdminEmail(email);
      setAdminRole(token ? role : null);
      setAdminAuthProvider(token ? provider : null);

      if (!token) {
        setAdminProfile(null);
        return;
      }

      if (profile) {
        setAdminProfile(profile);
      } else if (email) {
        const fallbackName = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Store Admin';
        setAdminProfile({
          fullName: fallbackName,
          displayName: fallbackName,
          phone: '',
          email,
          pendingEmail: null,
          avatarUrl: '',
          role: role || 'admin',
        });
      }

      if (provider === 'supabase' && isSupabaseConfigured) {
        fetchOrdersForAdminFromSupabase().then((remoteOrders) => {
          if (remoteOrders) setOrders(remoteOrders);
        });
      } else if (provider === 'server') {
        fetch('/api/admin/profile', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((payload: { profile?: AdminProfile } | null) => {
            if (payload?.profile) {
              setAdminProfile(payload.profile);
            }
          })
          .catch(() => {});
      }
    },
    [],
  );

  const updateAdminProfile = useCallback(
    async (input: {
      fullName: string;
      displayName: string;
      phone: string;
      avatarUrl: string;
    }): Promise<AdminProfile> => {
      if (!adminToken) {
        throw new Error('Administrator authentication is required.');
      }

      if (adminAuthProvider === 'supabase' && isSupabaseConfigured) {
        const updated = await updateSupabaseAdminProfile(input);
        setAdminProfile(updated);
        showToast('Profile details saved');
        return updated;
      }

      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(input),
      });
      const payload = (await res.json()) as { profile?: AdminProfile; error?: string };
      if (!res.ok || !payload.profile) {
        throw new Error(payload.error || 'Failed to update administrator profile.');
      }
      setAdminProfile(payload.profile);
      showToast('Profile details saved');
      return payload.profile;
    },
    [adminAuthProvider, adminToken, showToast],
  );

  const updateAdminEmail = useCallback(
    async (
      newEmail: string,
    ): Promise<{ pendingEmail: string | null; emailChangedImmediately: boolean; message: string }> => {
      if (!adminToken) {
        throw new Error('Administrator authentication is required.');
      }

      if (adminAuthProvider === 'supabase' && isSupabaseConfigured) {
        const result = await updateSupabaseAdminEmail(newEmail);
        setAdminProfile(result.profile);
        setAdminEmail(result.profile.email);
        const msg = result.emailChangedImmediately
          ? 'Email address updated successfully.'
          : `Verification email sent to ${result.pendingEmail || newEmail}. Confirm the link to finalize your login email change.`;
        showToast(result.emailChangedImmediately ? 'Email address updated' : 'Confirmation email sent');
        return {
          pendingEmail: result.pendingEmail,
          emailChangedImmediately: result.emailChangedImmediately,
          message: msg,
        };
      }

      const currentProfile = adminProfile || {
        fullName: adminEmail || 'Store Admin',
        displayName: adminEmail || 'Store Admin',
        phone: '',
        avatarUrl: '',
      };

      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          fullName: currentProfile.fullName,
          displayName: currentProfile.displayName,
          phone: currentProfile.phone,
          avatarUrl: currentProfile.avatarUrl,
          email: newEmail.trim().toLowerCase(),
        }),
      });
      const payload = (await res.json()) as {
        profile?: AdminProfile;
        token?: string;
        error?: string;
      };
      if (!res.ok || !payload.profile) {
        throw new Error(payload.error || 'Failed to update administrator email.');
      }
      if (payload.token) setAdminToken(payload.token);
      setAdminEmail(payload.profile.email);
      setAdminProfile(payload.profile);
      showToast('Email address updated');
      return {
        pendingEmail: null,
        emailChangedImmediately: true,
        message: 'Administrator email address updated.',
      };
    },
    [adminAuthProvider, adminEmail, adminProfile, adminToken, showToast],
  );

  const updateAdminPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<void> => {
      if (!adminToken) {
        throw new Error('Administrator authentication is required.');
      }

      if (adminAuthProvider === 'supabase' && isSupabaseConfigured) {
        await updateSupabaseAdminPassword(currentPassword, newPassword);
        showToast('Password updated securely');
        return;
      }

      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const payload = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(payload.error || 'Unable to update administrator password.');
      }
      showToast('Password updated securely');
    },
    [adminAuthProvider, adminToken, showToast],
  );

  const logoutAdmin = useCallback(async () => {
    if (adminAuthProvider === 'supabase' || isSupabaseConfigured) {
      await signOutAdminFromSupabase();
    }
    if (adminToken && adminAuthProvider === 'server') {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setAdminToken(null);
    setAdminEmail(null);
    setAdminRole(null);
    setAdminAuthProvider(null);
    setAdminProfile(null);
    navigate('/admin/login');
  }, [adminAuthProvider, adminToken, navigate]);

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        products,
        orders,
        cart,
        promoCode,
        setPromoCode,
        cartTotals,
        settings,
        updateSettings,
        addToCart,
        updateCartQty,
        removeCartItem,
        clearCart,
        placeCodOrder,
        lastPlacedOrder,
        saveProduct,
        deleteProduct,
        updateOrderStatus,
        submitContactMessage,
        lookupOrder,
        adminToken,
        adminEmail,
        adminRole,
        adminAuthProvider,
        adminProfile,
        adminLoading,
        setAdminSession,
        updateAdminProfile,
        updateAdminEmail,
        updateAdminPassword,
        logoutAdmin,
        toast,
        showToast,
        advisorOpen,
        setAdvisorOpen,
        supabaseEnabled: isSupabaseConfigured,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
