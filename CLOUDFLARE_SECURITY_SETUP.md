# Cloudflare Pages, Worker Secrets & Supabase Auth Security Setup

Follow these steps to deploy **WinterWear PK** safely on **Cloudflare Pages + Cloudflare Pages Functions (`/functions/api/[[path]].ts`)** with **Supabase Auth + Row-Level Security (RLS)** without ever exposing private keys in React, Vite, HTML, or GitHub.

---

## 1. Supabase Database & Admin Role Setup

1. Open your Supabase Dashboard -> **SQL Editor** and execute `/supabase/schema.sql`.
   - This creates `public.admin_users`, `public.is_admin()`, `public.products`, `public.store_settings`, `public.orders`, `public.order_items`, `public.contact_messages`, strict RLS policies, and the single-order `public.track_order_public` RPC.
   - Anonymous clients cannot list or read other customers' orders; only `public.is_admin()` users can manage products, read/update all orders, read contact messages, or edit store settings.
2. In **Authentication -> Providers -> Email**, keep email/password enabled and disable public self-signup (`Allow new users to sign up` **OFF**) if only store administrators should have Supabase Auth accounts.
3. Create your administrator user in **Authentication -> Users -> Add user** (email + strong password).
4. Grant that user the `admin` or `super_admin` role in **SQL Editor**:

```sql
insert into public.admin_users (user_id, email, role)
select id, email, 'super_admin'
from auth.users
where email = 'your-admin-email@example.com'
on conflict (user_id) do update set role = 'super_admin';
```

*(Optional defense-in-depth)* You can also set `app_metadata.role = "super_admin"` on the user via the Supabase Admin API (`service_role` only). Client-editable `user_metadata` is intentionally ignored.

---

## 2. Cloudflare Pages Build Settings

In **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git**:
- **Framework preset**: `Vite`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Root directory**: `/`
- Server-side API routes in `/functions/api/[[path]].ts` are deployed automatically as Cloudflare Pages Functions (Worker runtime).
- SPA fallback routing (`/* /index.html 200`) is handled automatically by `public/_redirects` -> `dist/_redirects`.

---

## 3. Environment Variables vs Encrypted Secrets in Cloudflare

**Critical rule**: Never add `VITE_` to any private key or passcode, and never commit real credentials to `.env` or GitHub.

### A. Public Client Build Variables (Plaintext Environment Variables)
In **Cloudflare Pages -> Settings -> Environment variables** (both **Production** and **Preview**), add **only** these two public variables:

| Variable Name | Type | Purpose | Safe for Browser Bundle? |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Plaintext Env Var | Your Supabase Project URL (`https://<ref>.supabase.co`) | Yes (public) |
| `VITE_SUPABASE_ANON_KEY` | Plaintext Env Var | Your Supabase publishable / `anon` key | Yes (protected by RLS) |

> Because Vite embeds `VITE_*` variables into the compiled JavaScript in `dist/`, **only** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` may use the `VITE_` prefix.

### B. Trusted Server-Side Worker Secrets (Encrypted Secrets Only)
In **Cloudflare Pages -> Settings -> Environment variables**, click **Add variable**, select **Encrypt** (Secret), and configure these server-only bindings for `/functions/api/[[path]].ts`:

| Secret Name | Type | Purpose | Exposed to Vite/Browser? |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Variable / Secret | Supabase Project URL used server-side by the Worker | **No** (Worker runtime only) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Encrypted Secret** | Privileged server-side Supabase key for `/api/orders/track` and verified `/api/admin/*` routes | **No** (Never prefix with `VITE_`) |
| `ADMIN_PASSCODE` | **Encrypted Secret** | Optional server-verified fallback passcode for `/api/admin/login` (leave unset if using Supabase Auth exclusively) | **No** (Never prefix with `VITE_`) |
| `ADMIN_TOKEN_SECRET` | **Encrypted Secret** | High-entropy random string used to sign/verify stateless Worker HMAC session tokens | **No** |
| `GEMINI_API_KEY` | **Encrypted Secret** | Server-side key for `/api/ai/advise` (`gemini-4-carbon`) | **No** |

---

## 4. Setting Secrets via Wrangler CLI (Recommended)

Run these commands locally after `npx wrangler login` so secrets are uploaded directly to Cloudflare without ever touching source files or GitHub:

```bash
# Public build-time variables can be set in Dashboard or wrangler pages deployment,
# while private runtime secrets are encrypted with `wrangler pages secret put`:

npx wrangler pages secret put SUPABASE_URL --project-name winterwear-pk
npx wrangler pages secret put SUPABASE_SERVICE_ROLE_KEY --project-name winterwear-pk
npx wrangler pages secret put ADMIN_TOKEN_SECRET --project-name winterwear-pk
npx wrangler pages secret put GEMINI_API_KEY --project-name winterwear-pk

# Optional: only set ADMIN_PASSCODE if you want server-passcode fallback login on /api/admin/login
npx wrangler pages secret put ADMIN_PASSCODE --project-name winterwear-pk
```

After adding or updating `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, trigger a **Retry deployment** in Cloudflare Pages so Vite rebuilds `dist/` with the public project URL and anon key.
