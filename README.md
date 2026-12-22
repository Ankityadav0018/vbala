# Vbala — Handcrafted Cow Dung Products Storefront

Production-ready e-commerce platform built for **Vbala** (India), selling handcrafted cow dung diyas, havan cups, dhoop & incense, planters & pots, garden manure, and handmade decor.

## Tech Stack
- **Framework:** Next.js 16 (App Router, TypeScript `strict: true`)
- **Styling:** Tailwind CSS v4 (`Rozha One` headings, `Mukta` body)
- **Backend:** Supabase (Postgres + RLS, Auth, Storage)
- **Payments:** Razorpay (Test Mode first, HMAC + Webhook verified) & Cash on Delivery (COD)
- **Validation & Security:** Zod, server-side pricing/admin checks, rate limiting
- **Testing:** Vitest (`npm test`)

## Local Development
1. Copy `.env.example` to `.env.local` and fill in your **Development** Supabase project keys and Razorpay **Test Mode** keys.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run database migrations in your dev Supabase project (`supabase/migrations/0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_atomic_rpcs.sql`) and optionally `supabase/seed.sql`.
4. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev` — Start local development server
- `npm test` — Run automated Vitest suite (pricing, stock, checkout, Razorpay signatures/webhooks, admin/RLS, rate limiting)
- `npm run lint` — Run ESLint
- `npm run build` — Build production bundle

## Documentation
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Dev vs Production Supabase setup, migrations, backups, and Vercel deployment
- [ADMIN_GUIDE.md](./ADMIN_GUIDE.md) — How to manage Vbala products, orders, customers, and enquiries
- [HANDOVER_CHECKLIST.md](./HANDOVER_CHECKLIST.md) — Client pre-launch sign-off checklist
