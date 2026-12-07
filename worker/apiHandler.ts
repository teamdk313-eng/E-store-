/**
 * Trusted server-side Cloudflare Worker API handler.
 * Secrets (SUPABASE_SERVICE_ROLE_KEY, ADMIN_PASSCODE, ADMIN_TOKEN_SECRET, GEMINI_API_KEY)
 * exist ONLY in Cloudflare Worker environment bindings (`env`) and are never
 * exposed to client-side Vite/React bundles or HTML.
 */

export interface CloudflareWorkerEnv {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  ADMIN_PASSCODE?: string;
  ADMIN_TOKEN_SECRET?: string;
  GEMINI_API_KEY?: string;
  APP_URL?: string;
}

const ALLOWED_ORDER_STATUSES = new Set([
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
]);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256Bytes(input: string): Promise<Uint8Array<ArrayBuffer>> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return new Uint8Array(digest as ArrayBuffer);
}

async function getHmacKey(env: CloudflareWorkerEnv): Promise<CryptoKey | null> {
  const rawSecret = (env.ADMIN_TOKEN_SECRET || env.ADMIN_PASSCODE || '').trim();
  if (!rawSecret) return null;
  const keyBytes = await sha256Bytes(`winterwear-worker:${rawSecret}`);
  return crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

async function issueWorkerAdminToken(
  email: string,
  role: string,
  env: CloudflareWorkerEnv,
): Promise<string> {
  const key = await getHmacKey(env);
  if (!key) {
    throw new Error('Server ADMIN_TOKEN_SECRET or ADMIN_PASSCODE secret is not configured.');
  }
  const nonceBytes = new Uint8Array(12);
  crypto.getRandomValues(nonceBytes);
  const payloadJson = JSON.stringify({
    email,
    role,
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: toBase64Url(nonceBytes),
  });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payloadJson));
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url(new Uint8Array(sigBuf))}`;
}

async function verifyWorkerAdminToken(
  token: string,
  env: CloudflareWorkerEnv,
): Promise<{ email: string; role: string } | null> {
  const key = await getHmacKey(env);
  if (!key) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  try {
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(payloadB64),
    );
    if (!valid) return null;
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (!decoded.email || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return { email: decoded.email, role: decoded.role || 'admin' };
  } catch {
    return null;
  }
}

function getSupabaseServerConfig(env: CloudflareWorkerEnv): { url: string; serviceKey: string } | null {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function verifySupabaseAdminJwt(
  token: string,
  env: CloudflareWorkerEnv,
): Promise<{ email: string; role: string } | null> {
  const cfg = getSupabaseServerConfig(env);
  if (!cfg) return null;

  const userRes = await fetch(`${cfg.url}/auth/v1/user`, {
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!userRes.ok) return null;

  const user = (await userRes.json()) as {
    id?: string;
    email?: string;
    app_metadata?: { role?: string };
  };
  if (!user.id) return null;

  const metaRole = user.app_metadata?.role;
  if (metaRole === 'admin' || metaRole === 'super_admin') {
    return { email: user.email || '', role: metaRole };
  }

  const adminRes = await fetch(
    `${cfg.url}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(user.id)}&select=role`,
    {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
    },
  );
  if (!adminRes.ok) return null;

  const rows = (await adminRes.json()) as Array<{ role?: string }>;
  const dbRole = rows[0]?.role;
  if (dbRole === 'admin' || dbRole === 'super_admin') {
    return { email: user.email || '', role: dbRole };
  }
  return null;
}

async function authenticateAdmin(
  request: Request,
  env: CloudflareWorkerEnv,
): Promise<{ email: string; role: string } | null> {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;

  const hmacSession = await verifyWorkerAdminToken(token, env);
  if (hmacSession) return hmacSession;

  return verifySupabaseAdminJwt(token, env);
}

function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length >= 12) return digits.slice(2);
  if (digits.startsWith('0') && digits.length >= 11) return digits.slice(1);
  return digits;
}

export async function handleApiRequest(
  request: Request,
  env: CloudflareWorkerEnv,
): Promise<Response> {
  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  if (method === 'GET' && subPath === 'health') {
    return jsonResponse({
      ok: true,
      service: 'winterwear-pk-worker',
      supabaseServerConfigured: Boolean(getSupabaseServerConfig(env)),
    });
  }

  if (method === 'GET' && subPath === 'admin/bootstrap-status') {
    const usesEnvPasscode = Boolean(env.ADMIN_PASSCODE && env.ADMIN_PASSCODE.trim());
    return jsonResponse({
      bootstrapRequired: false,
      claimedEmail: null,
      usesEnvPasscode,
    });
  }

  if (method === 'POST' && subPath === 'admin/claim') {
    return jsonResponse(
      {
        error:
          'Cloudflare production deployment requires Supabase Auth admin RBAC or server secret ADMIN_PASSCODE.',
      },
      409,
    );
  }

  if (method === 'POST' && subPath === 'admin/login') {
    const expectedPasscode = (env.ADMIN_PASSCODE || '').trim();
    if (!expectedPasscode) {
      return jsonResponse(
        {
          error:
            'Server passcode login is disabled. Sign in with your Supabase administrator account or set ADMIN_PASSCODE as a Cloudflare Secret.',
        },
        409,
      );
    }

    let body: { email?: unknown; password?: unknown } = {};
    try {
      body = (await request.json()) as { email?: unknown; password?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      return jsonResponse({ error: 'Email and password are required.' }, 400);
    }

    const [a, b] = await Promise.all([sha256Bytes(password), sha256Bytes(expectedPasscode)]);
    if (!timingSafeEqualBytes(a, b)) {
      return jsonResponse({ error: 'Invalid admin credentials.' }, 401);
    }

    const token = await issueWorkerAdminToken(email, 'admin', env);
    return jsonResponse({ token, email, role: 'admin' });
  }

  if (method === 'GET' && subPath === 'admin/session') {
    const session = await authenticateAdmin(request, env);
    if (!session) return jsonResponse({ authenticated: false }, 401);
    return jsonResponse({ authenticated: true, email: session.email, role: session.role });
  }

  if (method === 'GET' && subPath === 'admin/profile') {
    const session = await authenticateAdmin(request, env);
    if (!session) return jsonResponse({ error: 'Administrator authentication required.' }, 401);
    const fallbackName = session.email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Store Admin';
    return jsonResponse({
      profile: {
        fullName: fallbackName,
        displayName: fallbackName,
        phone: '',
        email: session.email,
        pendingEmail: null,
        avatarUrl: '',
        role: session.role,
      },
    });
  }

  if (method === 'POST' && subPath === 'admin/logout') {
    return jsonResponse({ ok: true });
  }

  if (method === 'POST' && subPath === 'orders/track') {
    const cfg = getSupabaseServerConfig(env);
    if (!cfg) return jsonResponse({ order: null });

    let body: { orderCode?: unknown; mobile?: unknown } = {};
    try {
      body = (await request.json()) as { orderCode?: unknown; mobile?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const cleanCode =
      typeof body.orderCode === 'string' ? body.orderCode.replace(/^#/, '').trim().toUpperCase() : '';
    const cleanMobile =
      typeof body.mobile === 'string' ? normalizePhoneDigits(body.mobile) : '';

    if (!cleanCode || cleanCode.length > 32) {
      return jsonResponse({ error: 'Valid Order ID is required.' }, 400);
    }

    const restRes = await fetch(
      `${cfg.url}/rest/v1/orders?order_code=ilike.${encodeURIComponent(cleanCode)}&select=*,order_items(*)&limit=1`,
      {
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
      },
    );
    if (!restRes.ok) return jsonResponse({ order: null });

    const rows = (await restRes.json()) as Array<Record<string, unknown>>;
    const row = rows[0];
    if (!row) return jsonResponse({ order: null });

    if (cleanMobile && !normalizePhoneDigits(String(row.mobile || '')).endsWith(cleanMobile)) {
      return jsonResponse({ order: null });
    }

    const rawItems = Array.isArray(row.order_items)
      ? (row.order_items as Array<Record<string, unknown>>)
      : [];

    return jsonResponse({
      order: {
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
        items: rawItems.map((item) => ({
          productId: String(item.product_id || ''),
          productName: String(item.product_name || ''),
          size: String(item.size || ''),
          color: String(item.color || ''),
          quantity: Number(item.quantity || 1),
          unitPrice: Number(item.unit_price || 0),
        })),
        createdAt: row.created_at,
      },
    });
  }

  if (method === 'GET' && subPath === 'admin/orders') {
    const admin = await authenticateAdmin(request, env);
    if (!admin) return jsonResponse({ error: 'Administrator authentication required.' }, 401);
    const cfg = getSupabaseServerConfig(env);
    if (!cfg) {
      return jsonResponse(
        { error: 'SUPABASE_SERVICE_ROLE_KEY is not configured in Cloudflare Worker Secrets.' },
        503,
      );
    }

    const restRes = await fetch(
      `${cfg.url}/rest/v1/orders?select=*,order_items(*)&order=created_at.desc`,
      {
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
      },
    );
    if (!restRes.ok) {
      return jsonResponse({ error: 'Failed to load orders from Supabase.' }, restRes.status);
    }
    const orders = await restRes.json();
    return jsonResponse({ orders });
  }

  if (method === 'PATCH' && subPath.startsWith('admin/orders/')) {
    const admin = await authenticateAdmin(request, env);
    if (!admin) return jsonResponse({ error: 'Administrator authentication required.' }, 401);
    const cfg = getSupabaseServerConfig(env);
    if (!cfg) {
      return jsonResponse(
        { error: 'SUPABASE_SERVICE_ROLE_KEY is not configured in Cloudflare Worker Secrets.' },
        503,
      );
    }

    const orderCode = decodeURIComponent(subPath.slice('admin/orders/'.length)).trim();
    let body: { status?: unknown } = {};
    try {
      body = (await request.json()) as { status?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }
    const status = typeof body.status === 'string' ? body.status : '';
    if (!orderCode || !ALLOWED_ORDER_STATUSES.has(status)) {
      return jsonResponse({ error: 'Invalid order code or status.' }, 400);
    }

    const codStatus = status === 'Delivered' ? 'Collected' : 'Pending';
    const restRes = await fetch(
      `${cfg.url}/rest/v1/orders?order_code=eq.${encodeURIComponent(orderCode)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, cod_status: codStatus }),
      },
    );
    if (!restRes.ok) {
      return jsonResponse({ error: 'Failed to update order status.' }, restRes.status);
    }
    return jsonResponse({ ok: true, orderCode, status, codStatus });
  }

  if (method === 'POST' && subPath === 'ai/advise') {
    const apiKey = (env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return jsonResponse(
        { error: 'GEMINI_API_KEY secret is not configured on the Cloudflare Worker.' },
        503,
      );
    }

    let body: { prompt?: unknown; catalogSummary?: unknown } = {};
    try {
      body = (await request.json()) as { prompt?: unknown; catalogSummary?: unknown };
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const catalogSummary =
      typeof body.catalogSummary === 'string' ? body.catalogSummary.slice(0, 4000) : '';

    if (!prompt || prompt.length > 1500) {
      return jsonResponse({ error: 'Please enter a concise question (1-1500 characters).' }, 400);
    }

    const fullText = catalogSummary
      ? `Store Catalog Context:\n${catalogSummary}\n\nCustomer Question:\n${prompt}`
      : prompt;

    const geminiRes = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-4-carbon:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: 'You are the WinterWear PK winterwear styling, layering, and sizing specialist for men across Pakistan (Lahore, Islamabad, Karachi, Murree, Skardu, Gilgit). Recommend specific products from the store catalog when provided, give clear chest/size advice (S-XXL), PKR price awareness, and Cash on Delivery / WhatsApp ordering guidance in concise, practical bullet points.',
              },
            ],
          },
          contents: [{ role: 'user', parts: [{ text: fullText }] }],
          generationConfig: {
            thinkingConfig: { thinkingLevel: 'HIGH' },
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return jsonResponse(
        { error: `Gemini (${geminiRes.status}): ${errText.slice(0, 400)}` },
        geminiRes.status,
      );
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const advice =
      payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || 'No recommendation returned.';

    return jsonResponse({ advice, model: 'gemini-4-carbon' });
  }

  return jsonResponse({ error: 'API route not found.' }, 404);
}
