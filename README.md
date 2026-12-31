# Vbala — Handcrafted Cow Dung Products Storefront

A full-stack e-commerce storefront for **Vbala** (India), selling handcrafted cow dung diyas, havan cups, dhoop & incense, planters & pots, garden manure, and handmade decor.

> Status: pre-launch. The catalogue currently contains clearly marked sample products and Razorpay is configured for Test Mode first. See [HANDOVER_CHECKLIST.md](./HANDOVER_CHECKLIST.md) before taking live orders.

<!-- Add the live demo link and screenshots here once deployed:
**Live demo:** https://your-domain.example
![Vbala home page](docs/screenshots/home.png)
![Vbala shop page](docs/screenshots/shop.png)
-->

## Features

- **Storefront:** home, shop with search/filters, product detail pages, cart, wishlist, bulk enquiry, contact, and policy pages
- **Checkout:** Cash on Delivery and Razorpay, with server-side price calculation so client-sent prices are never trusted
- **Accounts & orders:** Supabase Auth, order history, order tracking details, and verified customer reviews
- **Admin panel:** product management with image upload, orders, customers, enquiries, and sales analytics
- **Payments safety:** Razorpay signature verification, webhook handling, and idempotent order/payment updates
- **Database safety:** Postgres Row Level Security (RLS) on all tables and atomic RPCs for stock/order operations
- **SEO & sharing:** metadata, Open Graph tags, sitemap, robots, and product structured data
- **Hardening:** Zod validation, admin checks on API routes, rate limiting, and security headers

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript `strict: true`)
- **Styling:** Tailwind CSS v4 (`Rozha One` headings, `Mukta` body)
- **Backend:** Supabase (Postgres + RLS, Auth, Storage)
- **Payments:** Razorpay (Test Mode first, HMAC + webhook verified) & Cash on Delivery (COD)
- **Validation & security:** Zod, server-side pricing/admin checks, rate limiting
- **Testing:** Vitest (`npm test`)
- **CI:** GitHub Actions runs lint, tests, and build on push/PR

## Architecture Notes

- Product prices, discounts, stock, and order totals are recalculated on the server; the browser only sends product IDs and quantities.
- Supabase RLS policies separate guest, customer, and admin access. Admin API routes also verify the admin role server-side.
- Stock changes and Razorpay payment confirmation use atomic, idempotent database functions so retries/webhooks do not double-apply.
- If Supabase catalogue data is unavailable in development/demo, the storefront falls back to clearly marked sample products.
- Schema changes are migration-only: add a new numbered file in `supabase/migrations/` instead of editing tables ad hoc in the dashboard.

## Local Development

1. Copy `.env.example` to `.env.local` and fill in your **Development** Supabase project keys and Razorpay **Test Mode** keys.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Run database migrations in your dev Supabase project, in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/migrations/0003_atomic_rpcs.sql`

   Optionally run `supabase/seed.sql` in development only to add sample categories/products.
4. Start the dev server:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000

## Scripts

- `npm run dev` — start local development server
- `npm test` — run Vitest suite (pricing, stock, checkout, Razorpay signatures/webhooks, admin/RLS, rate limiting)
- `npm run lint` — run ESLint
- `npm run build` — build production bundle
- `npm run start` — start the production server after building

## Documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) — dev vs production Supabase setup, migrations, backups, and Vercel deployment
- [ADMIN_GUIDE.md](./ADMIN_GUIDE.md) — how to manage Vbala products, orders, customers, and enquiries
- [HANDOVER_CHECKLIST.md](./HANDOVER_CHECKLIST.md) — client pre-launch sign-off checklist
