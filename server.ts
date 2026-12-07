import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const ADMIN_STATE_FILE = path.resolve(__dirname, '.admin-auth.json');
const EPHEMERAL_TOKEN_KEY = crypto.randomBytes(32);

const ALLOWED_ORDER_STATUSES = new Set([
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
]);

interface AdminProfileRecord {
  fullName: string;
  displayName: string;
  phone: string;
  avatarUrl: string;
  updatedAt?: string;
}

interface AdminRecord {
  email: string;
  salt: string;
  hash: string;
  profile?: AdminProfileRecord;
}

const revokedTokens = new Set<string>();
const ephemeralEnvProfiles = new Map<string, AdminProfileRecord>();

function sanitizeServerAvatarUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 220_000) return '';
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function buildServerProfileResponse(email: string, role: string, storedProfile?: AdminProfileRecord) {
  const fallbackName = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Store Admin';
  const profile = storedProfile || ephemeralEnvProfiles.get(email);
  return {
    fullName: profile?.fullName || fallbackName,
    displayName: profile?.displayName || profile?.fullName || fallbackName,
    phone: profile?.phone || '',
    email,
    pendingEmail: null,
    avatarUrl: profile?.avatarUrl || '',
    role,
    updatedAt: profile?.updatedAt,
  };
}

function getServerSupabaseAdmin() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getTokenSigningKey(): Buffer {
  const configured = (process.env.ADMIN_TOKEN_SECRET || '').trim();
  if (configured) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  const passcode = (process.env.ADMIN_PASSCODE || '').trim();
  if (passcode) {
    return crypto.createHmac('sha256', 'winterwear-admin-session').update(passcode).digest();
  }
  return EPHEMERAL_TOKEN_KEY;
}

function readAdminRecord(): AdminRecord | null {
  try {
    if (!fs.existsSync(ADMIN_STATE_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminRecord>;
    if (parsed.email && parsed.salt && parsed.hash) {
      return {
        email: parsed.email,
        salt: parsed.salt,
        hash: parsed.hash,
        profile: parsed.profile,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashPasscode(passcode: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifySecret(input: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPasscode(input, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function issueSignedToken(email: string, role = 'admin'): string {
  const payload = Buffer.from(
    JSON.stringify({
      email,
      role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
      jti: crypto.randomBytes(12).toString('hex'),
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSigningKey())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken(token: string): { email: string; role: string } | null {
  if (revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getTokenSigningKey())
    .update(payloadB64)
    .digest('base64url');
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (!parsed.email || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return { email: parsed.email, role: parsed.role || 'admin' };
  } catch {
    return null;
  }
}

function extractBearer(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

async function verifyAdminRequest(
  req: express.Request,
): Promise<{ email: string; role: string } | null> {
  const token = extractBearer(req);
  if (!token) return null;

  const localSession = verifySignedToken(token);
  if (localSession) return localSession;

  const supabaseAdmin = getServerSupabaseAdmin();
  if (!supabaseAdmin) return null;

  const { data: userData, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !userData.user) return null;

  const metaRole =
    typeof userData.user.app_metadata?.role === 'string'
      ? userData.user.app_metadata.role
      : null;
  if (metaRole === 'admin' || metaRole === 'super_admin') {
    return { email: userData.user.email || '', role: metaRole };
  }

  const { data: adminRow } = await supabaseAdmin
    .from('admin_users')
    .select('role')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (adminRow && (adminRow.role === 'admin' || adminRow.role === 'super_admin')) {
    return { email: userData.user.email || '', role: adminRow.role };
  }

  return null;
}

function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length >= 12) return digits.slice(2);
  if (digits.startsWith('0') && digits.length >= 11) return digits.slice(1);
  return digits;
}

async function createAppServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'winterwear-pk',
      model: 'gemini-4-carbon',
      supabaseServerConfigured: Boolean(getServerSupabaseAdmin()),
    });
  });

  app.get('/api/admin/bootstrap-status', (_req, res) => {
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    const stored = readAdminRecord();
    res.json({
      bootstrapRequired: !envPasscodeSet && !stored,
      claimedEmail: stored?.email || null,
      usesEnvPasscode: envPasscodeSet,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(409).json({ error: 'Admin passcode is managed via server environment.' });
      return;
    }
    if (readAdminRecord()) {
      res.status(409).json({ error: 'Admin account has already been claimed. Please sign in.' });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Provide a valid admin email and a passcode of at least 6 characters.' });
      return;
    }

    const { salt, hash } = hashPasscode(password);
    const record: AdminRecord = { email, salt, hash };
    fs.writeFileSync(ADMIN_STATE_FILE, JSON.stringify(record, null, 2), 'utf8');
    const token = issueSignedToken(email, 'admin');
    res.status(201).json({ token, email, role: 'admin' });
  });

  app.post('/api/admin/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      const a = crypto.createHash('sha256').update(password).digest();
      const b = crypto.createHash('sha256').update(envPasscode).digest();
      if (!crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }
      const token = issueSignedToken(email, 'admin');
      res.json({ token, email, role: 'admin' });
      return;
    }

    const stored = readAdminRecord();
    if (!stored) {
      res.status(409).json({ error: 'No admin account claimed yet. Complete first-time setup.' });
      return;
    }

    if (stored.email !== email || !verifySecret(password, stored.salt, stored.hash)) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = issueSignedToken(email, 'admin');
    res.json({ token, email, role: 'admin' });
  });

  app.get('/api/admin/session', async (req, res) => {
    const session = await verifyAdminRequest(req);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    const stored = readAdminRecord();
    const storedProfile = stored && stored.email === session.email ? stored.profile : undefined;
    res.json({
      authenticated: true,
      email: session.email,
      role: session.role,
      profile: buildServerProfileResponse(session.email, session.role, storedProfile),
    });
  });

  app.get('/api/admin/profile', async (req, res) => {
    const session = await verifyAdminRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }
    const stored = readAdminRecord();
    const storedProfile = stored && stored.email === session.email ? stored.profile : undefined;
    res.json({ profile: buildServerProfileResponse(session.email, session.role, storedProfile) });
  });

  app.patch('/api/admin/profile', async (req, res) => {
    const session = await verifyAdminRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }

    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const rawAvatar = typeof req.body?.avatarUrl === 'string' ? req.body.avatarUrl.trim() : '';
    const requestedEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Full Name must be between 2 and 80 characters.' });
      return;
    }
    if (displayName.length < 2 || displayName.length > 40) {
      res.status(400).json({ error: 'Display Name must be between 2 and 40 characters.' });
      return;
    }

    const avatarUrl = sanitizeServerAvatarUrl(rawAvatar);
    if (rawAvatar && !avatarUrl) {
      res.status(400).json({ error: 'Invalid avatar URL or image data format.' });
      return;
    }

    const nextProfile: AdminProfileRecord = {
      fullName,
      displayName,
      phone,
      avatarUrl,
      updatedAt: new Date().toISOString(),
    };

    let activeEmail = session.email;
    let refreshedToken: string | undefined;
    const stored = readAdminRecord();
    if (stored && stored.email === session.email) {
      if (requestedEmail && requestedEmail !== stored.email) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestedEmail)) {
          res.status(400).json({ error: 'Enter a valid email address.' });
          return;
        }
        stored.email = requestedEmail;
        activeEmail = requestedEmail;
        refreshedToken = issueSignedToken(activeEmail, session.role);
      }
      stored.profile = nextProfile;
      fs.writeFileSync(ADMIN_STATE_FILE, JSON.stringify(stored, null, 2), 'utf8');
    } else {
      ephemeralEnvProfiles.set(session.email, nextProfile);
    }

    res.json({
      profile: buildServerProfileResponse(activeEmail, session.role, nextProfile),
      token: refreshedToken,
    });
  });

  app.post('/api/admin/password', async (req, res) => {
    const session = await verifyAdminRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(409).json({
        error: 'Password is managed by the server ADMIN_PASSCODE environment secret.',
      });
      return;
    }

    const stored = readAdminRecord();
    if (!stored || stored.email !== session.email) {
      res.status(404).json({ error: 'Local administrator record not found.' });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!currentPassword || !verifySecret(currentPassword, stored.salt, stored.hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const { salt, hash } = hashPasscode(newPassword);
    stored.salt = salt;
    stored.hash = hash;
    fs.writeFileSync(ADMIN_STATE_FILE, JSON.stringify(stored, null, 2), 'utf8');
    res.json({ ok: true });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearer(req);
    if (token) revokedTokens.add(token);
    res.json({ ok: true });
  });

  // Single-order public lookup using SUPABASE_SERVICE_ROLE_KEY strictly on server
  app.post('/api/orders/track', async (req, res) => {
    const supabaseAdmin = getServerSupabaseAdmin();
    if (!supabaseAdmin) {
      res.json({ order: null });
      return;
    }

    const rawCode = typeof req.body?.orderCode === 'string' ? req.body.orderCode : '';
    const cleanCode = rawCode.replace(/^#/, '').trim().toUpperCase();
    const rawMobile = typeof req.body?.mobile === 'string' ? req.body.mobile : '';
    const cleanMobile = normalizePhoneDigits(rawMobile);

    if (!cleanCode || cleanCode.length > 32) {
      res.status(400).json({ error: 'Valid Order ID is required.' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*, order_items(*)')
      .ilike('order_code', cleanCode)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      res.json({ order: null });
      return;
    }

    if (cleanMobile && !normalizePhoneDigits(String(data.mobile || '')).endsWith(cleanMobile)) {
      res.json({ order: null });
      return;
    }

    res.json({
      order: {
        id: data.id,
        orderCode: data.order_code,
        customerName: data.customer_name,
        mobile: data.mobile,
        whatsapp: data.whatsapp,
        city: data.city,
        postalCode: data.postal_code || '',
        address: data.address,
        notes: data.notes || '',
        promoCode: data.promo_code || '',
        discountAmount: data.discount_amount,
        subtotal: data.subtotal,
        shippingCost: data.shipping_cost,
        total: data.total,
        paymentMethod: 'Cash on Delivery (COD)',
        codStatus: data.cod_status,
        status: data.status,
        channel: data.channel,
        items: Array.isArray(data.order_items)
          ? data.order_items.map((item: Record<string, unknown>) => ({
              productId: String(item.product_id || ''),
              productName: String(item.product_name || ''),
              size: String(item.size || ''),
              color: String(item.color || ''),
              quantity: Number(item.quantity || 1),
              unitPrice: Number(item.unit_price || 0),
            }))
          : [],
        createdAt: data.created_at,
      },
    });
  });

  // Trusted Server-Side Admin Routes using SUPABASE_SERVICE_ROLE_KEY after admin verification
  app.get('/api/admin/orders', async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }
    const supabaseAdmin = getServerSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Server Supabase service role credentials are not configured.' });
      return;
    }
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json({ orders: data || [] });
  });

  app.patch('/api/admin/orders/:orderCode', async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }
    const supabaseAdmin = getServerSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Server Supabase service role credentials are not configured.' });
      return;
    }

    const orderCode = req.params.orderCode.trim();
    const status = typeof req.body?.status === 'string' ? req.body.status : '';
    if (!ALLOWED_ORDER_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid order status value.' });
      return;
    }

    const codStatus = status === 'Delivered' ? 'Collected' : 'Pending';
    const { error } = await supabaseAdmin
      .from('orders')
      .update({ status, cod_status: codStatus })
      .eq('order_code', orderCode);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json({ ok: true, orderCode, status, codStatus });
  });

  app.post('/api/ai/advise', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Secrets to enable AI Winter Style & Sizing Advisor.',
      });
      return;
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const catalogSummary = typeof req.body?.catalogSummary === 'string' ? req.body.catalogSummary.slice(0, 4000) : '';

    if (!prompt || prompt.length > 1500) {
      res.status(400).json({ error: 'Please enter a concise question (1-1500 characters).' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-carbon',
        contents: catalogSummary
          ? `Store Catalog Context:\n${catalogSummary}\n\nCustomer Question:\n${prompt}`
          : prompt,
        config: {
          systemInstruction:
            'You are the WinterWear PK winterwear styling, layering, and sizing specialist for men across Pakistan (Lahore, Islamabad, Karachi, Murree, Skardu, Gilgit). Recommend specific products from the store catalog when provided, give clear chest/size advice (S-XXL), PKR price awareness, and Cash on Delivery / WhatsApp ordering guidance in concise, practical bullet points.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });

      const text = response.text || 'No recommendation returned.';
      res.json({ advice: text, model: 'gemini-4-carbon' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gemini request failed.';
      const status =
        typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 502;
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: `Gemini (${status}): ${message}. Note: gemini-4-carbon requires a billing-enabled Gemini API key.`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WinterWear PK server running at http://localhost:${PORT}`);
  });
}

createAppServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
