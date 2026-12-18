# Exclusively Taxidermy

Product catalogue website with a private management dashboard. Visitors browse the collection and enquire on WhatsApp; managers maintain products, categories, images and business settings at `/admin` without touching code.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Auth, `@supabase/ssr`) · Cloudinary (images) · Lucide React

Each product has a WhatsApp enquiry button that pre-fills the product name and URL, and an **Order this piece** button. Customers place an order on `/order` (pieces, quantities, contact details, preferred payment method); no payment is taken online. Orders appear in **Dashboard → Orders**.

---

## Contents

1. [Features](#features)
2. [Project structure](#project-structure)
3. [Local setup](#local-setup)
4. [Environment variables](#environment-variables)
5. [Database migrations](#database-migrations)
6. [Images (Cloudinary)](#images-cloudinary)
7. [Settings managed in the dashboard](#settings-managed-in-the-dashboard)
8. [Manager accounts](#manager-accounts)
9. [Security model](#security-model)
10. [Caching and performance](#caching-and-performance)
11. [Deployment](#deployment)
12. [Scripts](#scripts)

---

## Features

### Public website

| Page | Route |
| --- | --- |
| Home (hero, categories, spotlight, featured products, story, FAQs, contact options) | `/` |
| All products with category filter | `/products` |
| Category listing with cover image (crawlable filter URLs) | `/categories/[slug]` |
| Product details (gallery, lightbox, WhatsApp enquiry, related items) | `/products/[slug]` |
| About Us | `/about` |
| Contact Us | `/contact` |
| Place an order (pieces, contact details, payment method; `?product=<slug>` preselects a piece) | `/order` |
| Privacy Policy | `/privacy-policy` |

SEO: per-product metadata and canonical URLs, Open Graph and Twitter images taken from product photos, Product and FAQ JSON-LD, `sitemap.xml` (including image entries), `robots.txt` (blocks `/admin`), and a generated default OG image. Photos are optimised by Cloudinary (AVIF/WebP, responsive widths) and lazy-loaded. Markup is semantic, there is a skip link, and the layout is responsive.

### WhatsApp

- The number is set by the manager in **Dashboard → Settings**. Nothing is hard-coded or read from `.env`.
- Links use standard Click-to-Chat: `https://wa.me/<number>?text=<message>` ([`src/lib/whatsapp.ts`](src/lib/whatsapp.ts)).
- Product buttons include the product name and its absolute URL. General buttons appear as a floating button on every public page, on the home and contact pages, and in the footer.
- If no number is saved, the buttons are simply hidden (the Settings page shows a warning).

### Dashboard (`/admin`)

- Sign-in for managers only. Public registration is disabled.
- Overview statistics and recently updated products.
- **Products:** search and filter, create, edit and delete; name, slug, short and detailed description, category, optional price, published and featured; one-click publish/unpublish and feature/unfeature.
- **Product images:** upload several at once (drag and drop or browse), choose the primary image, reorder by dragging or with the arrow buttons, remove images, edit alt text.
- **Categories:** create, edit and delete (name, slug, description, sort order) and upload a **cover image**. Products in a deleted category become uncategorised; they are not deleted.
- **Orders:** list with search and status filter, order details (pieces, prices at the time of ordering, customer details, payment method), status (New, Confirmed, Paid, Dispatched, Completed, Cancelled), private notes, a WhatsApp button to reply, and delete for spam or test orders. Requires the `20261218000000_orders.sql` migration. New orders are emailed to the shop owner when `RESEND_API_KEY` and `ORDER_NOTIFICATION_EMAIL` are set (see `.env.example`).
- **Settings:** business name, tagline and description, WhatsApp number, email, phone, address, Instagram link, **currency**, number format and opening hours.

---

## Project structure

```
supabase/
  migrations/                 SQL schema, RLS policies, RPC functions, site settings
  seed.sql                    Optional starter categories
  config.jsonc                Supabase CLI config (local dev; sign-ups disabled)
scripts/
  manage-manager.mjs          Create or revoke manager accounts (CLI only, uses service-role key)
src/
  proxy.ts                    Session refresh and signed-out redirect for /admin (Next 16 "proxy", formerly middleware)
  config/
    site.ts                   Site URL, navigation, default settings
    content.ts                Editable marketing copy (FAQs, process steps, services)
    settings-options.ts       Currency / locale choices
  types/                      Database types and domain types
  lib/
    supabase/                 env, public (cookie-less, cacheable) and server (SSR cookies) clients
    cloudinary/               shared helpers, next/image loader, server-only signing/verify/delete, browser upload helper
    catalog/                  Cached public queries, row mappers, cache tags
    settings/                 Cached public read of the manager-editable settings
    admin/                    Manager authorization (DAL), dashboard queries
      actions/                Server Actions: auth, products, categories, images, settings
    validation.ts, format.ts, whatsapp.ts
  components/
    site/ products/ whatsapp/ ui/   Public UI
    admin/                    Dashboard UI (forms, image manager, category manager, settings form, …)
  app/
    (site)/                   Public pages and layout
    admin/login/              Sign-in page
    admin/(dashboard)/        Protected dashboard pages (overview, products, categories, settings)
    sitemap.ts, robots.ts, opengraph-image.tsx, not-found.tsx
```

---

## Local setup

Prerequisites: Node.js 20.9 or newer, a Supabase project (or Docker for the local stack) and a Cloudinary account (the free plan is enough to start).

```bash
npm install
cp .env.example .env.local        # then fill in the values
```

### 1. Supabase

**Hosted project**

1. Create a project at [supabase.com](https://supabase.com) and apply the migrations (see [Database migrations](#database-migrations)).
2. Turn off sign-ups: **Authentication → Sign In / Providers → "Allow new users to sign up" → off**.
3. Copy the Project URL and the publishable (or anon) key into `.env.local`. Copy the secret (service-role) key into `SUPABASE_SERVICE_ROLE_KEY`; only the manager script uses it.

**Local stack (Docker)**

```bash
npx supabase start            # applies migrations and seed.sql
npx supabase status           # shows the local URL and keys for .env.local
```

The local config already has `enable_signup: false` and a 12-character minimum password length.

### 2. Cloudinary

See [Images (Cloudinary)](#images-cloudinary). Put the cloud name, API key and API secret into `.env.local`.

### 3. Manager account and first run

```bash
npm run manager:create -- you@example.com
npm run dev                   # http://localhost:3000/admin
```

Then open **Settings** and enter the WhatsApp number, contact details and currency.

---

## Environment variables

All variables are listed in [`.env.example`](.env.example).

| Variable | Required | Exposed to browser | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | yes | yes | Canonical URL, no trailing slash. Used for the sitemap, OG tags and WhatsApp product links |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | yes | Publishable key (`sb_publishable_…`) or the legacy anon key. Access is enforced by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | manager script only | **no** | Secret key. **Never add it to your hosting platform.** The web app does not use it |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | yes | yes | Your Cloudinary cloud name (it appears in image URLs) |
| `CLOUDINARY_API_KEY` | yes (on the host) | **no** | Used to sign uploads and verify/delete images |
| `CLOUDINARY_API_SECRET` | yes (on the host) | **no** | Secret. **Never** prefix with `NEXT_PUBLIC_` |
| `CLOUDINARY_API_URL`, `NEXT_PUBLIC_CLOUDINARY_DELIVERY_URL` | no | partly | Advanced: override the Cloudinary hosts (e.g. to point at a local mock in tests) |

Contact details, WhatsApp number, currency, opening hours and the business name are **not** environment variables; they live in the database and are edited in the dashboard.

`NEXT_PUBLIC_*` values are inlined at **build time**. Rebuild after you change them.

---

## Database migrations

| Migration | Contents |
| --- | --- |
| [`20261124000000_initial_schema.sql`](supabase/migrations/20261124000000_initial_schema.sql) | `managers`, `categories`, `products`, `product_images`; RLS on every table; `is_manager()`; atomic `set_primary_product_image()` and `reorder_product_images()` RPCs |
| [`20261125000000_cloudinary_and_site_settings.sql`](supabase/migrations/20261125000000_cloudinary_and_site_settings.sql) | Images reference Cloudinary by `public_id` (plus width, height, format, bytes); `categories.cover_public_id`; the single-row `site_settings` table with RLS (public read, manager write) |

Apply them with either method:

```bash
# Supabase CLI
npx supabase link --project-ref <your-project-ref>
npx supabase db push
# optional starter categories:
psql "<connection-string>" -f supabase/seed.sql
```

Or paste each migration file, in order, into **SQL Editor → New query** in the Supabase dashboard and run it, then optionally run `seed.sql` the same way.

The second migration also removes the storage policies that the first one created. The (now unused) `product-images` bucket can be deleted from **Storage** in the Supabase dashboard.

Future schema changes go in new timestamped files under `supabase/migrations/`. If you change the schema, regenerate the types with `npx supabase gen types typescript --linked > src/types/database.ts`.

---

## Images (Cloudinary)

Product photos and category cover images are stored in and served from Cloudinary.

**Setup**

1. In the [Cloudinary console](https://console.cloudinary.com) open **Settings → API Keys** and copy the *cloud name*, *API key* and *API secret*.
2. Add them to `.env.local` (and to your hosting platform's environment, using the same names).

**How it works**

- Files are uploaded **directly from the manager's browser to Cloudinary**, so large photos never pass through your server (no request-size limits on serverless or Workers).
- Before each upload the dashboard asks the server for a short-lived **signature** that is scoped to one folder and to the image formats JPG, PNG, WebP and AVIF. The API secret never leaves the server.
- Afterwards a Server Action **verifies every uploaded file with Cloudinary's Admin API** (it exists, is in the right folder, is a supported format, is at most 10 MB) before recording it in the database. If anything is wrong, the uploaded files are deleted again.
- Files live under `exclusively-taxidermy/products/<productId>/…` and `exclusively-taxidermy/categories/…`. The app will only register or delete files inside those folders.
- Removing an image, replacing or removing a category cover, deleting a category or deleting a product also deletes the files from Cloudinary and purges the CDN cache.
- `next/image` uses a custom loader ([`src/lib/cloudinary/loader.ts`](src/lib/cloudinary/loader.ts)), so Cloudinary resizes images and picks AVIF/WebP. No Next.js image optimisation service is needed, which keeps Cloudflare deployments simple.
- Edge case: if a manager closes the browser in the middle of an upload, or uploads a category cover and abandons the form, an unreferenced file can remain in Cloudinary. Delete such files from the Cloudinary Media Library if you see them.

---

## Settings managed in the dashboard

**Dashboard → Settings** controls, with no code changes:

- business name, tagline and site description (also used for SEO and sharing)
- WhatsApp number (any format with the country code; stored as digits, e.g. `447700900123`)
- email, phone, address / viewing information and Instagram link
- **currency** and number format, applied to every product price (prices remain optional per product)
- opening hours (up to 10 rows)

Changes are saved to the `site_settings` table and the public site is refreshed immediately. Values are validated on the server and again by database constraints.

Marketing copy that is not business data (FAQs, process steps, services) is in [`src/config/content.ts`](src/config/content.ts); the About page text is in `src/app/(site)/about/page.tsx`.

---

## Manager accounts

Nobody can register. A manager needs both of these:

1. a Supabase Auth user, and
2. a row in `public.managers`.

The included script does both. Run it locally with the service-role key in `.env.local`:

```bash
npm run manager:create -- owner@example.com   # prompts for a password (hidden), or generates one
npm run manager:revoke -- owner@example.com   # removes dashboard access immediately
```

To do it by hand instead:

1. Supabase dashboard: **Authentication → Users → Add user** (tick *Auto Confirm User*).
2. SQL editor: `insert into public.managers (user_id) select id from auth.users where email = 'owner@example.com';`

To reset a manager's password, update the user in **Authentication → Users**, or delete the user and run `manager:create` again.

---

## Security model

- **Row Level Security** is enabled on every table:
  - Anonymous visitors and ordinary signed-in users can read categories, `site_settings`, **published** products, and images of published products. They cannot write anything.
  - Writes and RPCs require `is_manager()`.
  - `managers` has no write policies, so only the service role or the SQL editor can grant access.
  - `site_settings` can only ever hold its single row (no insert of a second row, no delete).
- **Defence in depth:**
  - `proxy.ts` redirects signed-out visitors away from `/admin`.
  - Every dashboard page calls `requireManager()`.
  - Every Server Action calls `authorizeManager()`, which validates the session with `auth.getUser()` and checks the `managers` table.
  - RLS enforces the same rules again in the database.
- **Cloudinary:** the API secret is server-only. Upload signatures are issued only to verified managers, are limited to one folder and to image formats, and expire. Registered or deleted public IDs must match this app's folder pattern, and uploads are verified with the Admin API before use.
- **Input handling:** text is normalised and stripped of control characters; lengths, slugs, prices, UUIDs, phone numbers, emails, links, currencies and locales are validated on the server, and the database enforces the same constraints. Descriptions are rendered as plain text (no HTML). JSON-LD output is escaped.
- **Secrets:** the service-role key is used only by the CLI script. The web app uses the publishable key and the Cloudinary secret, both on the server only.
- **Sign-in:** generic error messages; the post-login `next` redirect accepts only `/admin/...` paths (no open redirect). Supabase applies its own rate limits to sign-in attempts.
- **Headers:** `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `noindex` on `/admin`.

---

## Caching and performance

Cache Components is enabled (`cacheComponents: true`).

- Public catalogue and settings reads use a cookie-less Supabase client inside `'use cache'`, tagged `catalog` and `settings`. Public pages are therefore prerendered or cached.
- Every dashboard change calls `updateTag(...)`, so edits appear on the public site straight away.
- There is also a 15-minute time-based revalidation, which keeps multi-instance hosts consistent even when an instance misses a tag update. Changes made directly in the database (not through the dashboard) show up within that window.
- Dashboard pages read the session cookie and render per request.

---

## Deployment

Any Node.js host supported by Next.js 16 will work. Two recommended targets for commercial use are below.

> **Licensing note:** Vercel's Hobby plan is for **non-commercial** use only. For a commercial catalogue, use **Vercel Pro** (or higher) or another commercial-friendly platform such as Cloudflare Workers.

### Checklist (any platform)

1. Apply **both** migrations to the production Supabase project and turn off sign-ups.
2. In **Authentication → URL Configuration**, set the Site URL to your domain.
3. Set these environment variables on the host: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. **Do not** add `SUPABASE_SERVICE_ROLE_KEY`.
4. Build with `npm run build` and confirm the build passes locally first (`npm run check`).
5. Create the manager account(s) from your machine with `npm run manager:create`.
6. Sign in at `/admin`, open **Settings** and fill in the WhatsApp number, contact details and currency, then add categories (with covers) and products.
7. Submit `https://<domain>/sitemap.xml` to Google Search Console.

### Vercel (Pro)

Import the repository, set the environment variables, and deploy. Next.js features (Cache Components, `updateTag`, proxy) work natively.

### Cloudflare Workers (OpenNext)

Use the [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare) adapter:

```bash
npm install --save-dev @opennextjs/cloudflare wrangler
npx opennextjs-cloudflare build
npx opennextjs-cloudflare deploy
```

- Check that the adapter version you install supports your Next.js version (16.x with Cache Components) before going live.
- Configure the adapter's incremental cache and tag cache (for example R2 plus a Durable Object or D1 tag cache, as the OpenNext docs describe). This lets `updateTag` invalidate cached pages across Worker instances.
- Images need no extra setup: Cloudinary serves and optimises them, so no Next.js image service or Cloudflare Images loader is required.
- Add `NEXT_PUBLIC_*` variables as build-time variables, and set `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` as secrets (not in `wrangler` config files).
- The Cloudinary helpers use `fetch` and Web Crypto only, so they run on Workers.

### Other Node hosts

Run `npm run build && npm run start` behind a reverse proxy. If you run several instances, configure a shared cache handler (`cacheHandlers` in `next.config.ts`) so cache invalidation reaches every instance. Otherwise the 15-minute revalidation is what eventually brings each instance up to date.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm run check` | Lint, type-check and build |
| `npm run manager:create -- <email>` | Create a manager, or grant access to an existing user |
| `npm run manager:revoke -- <email>` | Revoke dashboard access |

### Before launch

- Fill in **Dashboard → Settings** (WhatsApp number, contact details, currency, hours).
- Replace or review the copy in `src/config/content.ts` and the About page, and have the Privacy Policy wording (`src/app/(site)/privacy-policy/page.tsx`) reviewed for your jurisdiction.
- Add a real favicon at `src/app/favicon.ico`. The current one is the Next.js default.

