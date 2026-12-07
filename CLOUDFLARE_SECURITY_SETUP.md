# Cloudflare Workers + Static Assets, Secrets & Supabase Auth Setup

Follow these steps to deploy **WinterWear PK** safely using **Cloudflare Workers + Static Assets** (`wrangler.toml` -> `main = "worker/index.ts"`, `[assets] directory = "./dist"`, `npx wrangler deploy`) and **Supabase Auth + Row-Level Security (RLS)** without ever exposing private keys in React, Vite, HTML, or GitHub.

---

## 1. Supabase Database & Admin Role Setup

1. Open your Supabase Dashboard -> **SQL Editor** and execute `/supabase/schema.sql`.
   - This creates `public.admin_users`, `public.is_admin()`, `public.products`, `public.store_settings`, `public.orders`, `public.order_items`, `public.contact_messages`, strict RLS policies, and the single-order `public.track_order_public` RPC.
   - Anonymous clients cannot list or read other customers' orders; only `public.is_admin()` users can manage products, read/update all orders, read contact messages, or edit store settings.
2. In **Authentication -> Providers -> Email**, keep email/password enabled and disable public self-signup (`Allow new users to sign up` **OFF**) so only invited/created store administrators have Supabase Auth accounts.
3. Create your administrator user in **Authentication -> Users -> Add user** (email + strong password).
4. Grant that user the `admin` or `super_admin` role in **SQL Editor**:

```sql
insert into public.admin_users (user_id, email, role)
select id, email, 'super_admin'
from auth.users
where email = 'your-admin-email@example.com'
on conflict (user_id) do update set role = 'super_admin';
```

---

## 2. Cloudflare Workers Build Settings

In **Cloudflare Dashboard -> Workers & Pages -> e-store -> Settings -> Build**:
- **Build command**: `bun run build` (or `npm run build`)
- **Deploy command**: `npx wrangler deploy`
- **Build configuration (`wrangler.toml`)**:
  - `name = "e-store"`
  - `main = "worker/index.ts"` (trusted server-side Worker)
  - `[assets]`: `directory = "./dist"`, `not_found_handling = "single-page-application"`, `binding = "ASSETS"`, `run_worker_first = ["/api/*"]` (handles SPA deep-link routing natively without `_redirects`)

---

## 3. Public Build Variables vs Encrypted Worker Secrets

**Critical rule**: Never add `VITE_` to any private key or passcode, and never commit real credentials to `.env` or GitHub.

### A. Public Client Build Variables (Plaintext Build Environment Variables)
In **Cloudflare Dashboard -> Workers & Pages -> Settings -> Build -> Variables and secrets** (Build variables available during `vite build`), add **only** these two public variables:

| Variable Name | Type | Purpose | Safe for Browser Bundle? |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Plaintext Env Var | Your Supabase Project URL (`https://<ref>.supabase.co`) | Yes (public) |
| `VITE_SUPABASE_ANON_KEY` | Plaintext Env Var | Your Supabase publishable / `anon` key | Yes (protected by RLS) |

> Because Vite embeds `VITE_*` variables into compiled JavaScript inside `./dist`, **only** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` may use the `VITE_` prefix.

### B. Trusted Server-Side Worker Secrets (Runtime Secrets Only)
In **Cloudflare Dashboard -> Workers & Pages -> Settings -> Variables and secrets** (Runtime Secrets -> **Encrypt**), add these server-only bindings for `worker/index.ts`:

| Secret Name | Type | Purpose | Exposed to Vite/Browser? |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Plaintext / Secret | Supabase Project URL used server-side by the Worker | **No** (Worker runtime only) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Encrypted Secret** | Privileged server-side Supabase key for `/api/orders/track` and verified `/api/admin/*` routes | **No** (Never prefix with `VITE_`) |
| `ADMIN_PASSCODE` | **Encrypted Secret** | Optional server-verified fallback passcode for `/api/admin/login` (leave unset if using Supabase Auth exclusively) | **No** (Never prefix with `VITE_`) |
| `ADMIN_TOKEN_SECRET` | **Encrypted Secret** | High-entropy random string used to sign/verify stateless Worker HMAC session tokens | **No** |
| `GEMINI_API_KEY` | **Encrypted Secret** | Server-side key for `/api/ai/advise` (`gemini-4-carbon`) | **No** |

---

## 4. Setting Secrets via Wrangler CLI

Run these commands locally after `npx wrangler login` so secrets are stored encrypted on Cloudflare Workers without ever touching source files or GitHub:

```bash
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put ADMIN_TOKEN_SECRET
npx wrangler secret put GEMINI_API_KEY

# Optional: only set ADMIN_PASSCODE if you want server-passcode fallback login on /api/admin/login
npx wrangler secret put ADMIN_PASSCODE
```

After adding or updating `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, trigger a fresh deployment so Vite rebuilds `./dist` with the public project URL and anon key before `npx wrangler deploy`.
