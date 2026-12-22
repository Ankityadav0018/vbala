# Vbala Deployment & Operations Guide

## 1. Separate Dev & Production Supabase Projects
Always maintain **two** separate Supabase projects:
- **Vbala Dev** — linked to `.env.local` for local development and testing.
- **Vbala Prod** — linked only to Vercel Production Environment Variables.

> [!IMPORTANT]
> **Migration-only rule:** Never make ad-hoc table edits in the Supabase dashboard. Every schema change must be added as a new numbered SQL file in `supabase/migrations/` and applied to Dev first, then Production.

---

## 2. Applying Migrations
Run the files in `supabase/migrations/` in exact order via Supabase CLI (`supabase db push`) or the SQL Editor:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_policies.sql` (enables RLS on all 12 tables)
3. `supabase/migrations/0003_atomic_rpcs.sql` (atomic stock & idempotent Razorpay RPCs)

For Dev/demo only, optionally run `supabase/seed.sql` (inserts 6 categories and 6 sample products marked `is_sample = true`).

### Promote First Admin User
1. Register a normal account at `/register`.
2. Run in Supabase SQL Editor:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = '<YOUR_AUTH_USER_UUID>';
   ```

---

## 3. Database Backups
- **Supabase Managed Backups:** Enable Daily Backups (or Point-in-Time Recovery on Pro plans) in **Supabase → Database → Backups**.
- **Manual/Scheduled CLI Backup:**
  ```bash
  pg_dump "$SUPABASE_DB_URL" --format=custom --file="vbala-backup-$(date +%F).dump"
  ```

---

## 4. Razorpay Setup (Test Mode First)
1. Start with Razorpay **Test Mode** keys (`rzp_test_...`).
2. Create a Webhook pointing to `https://<your-domain>/api/webhooks/razorpay` subscribed to `payment.captured` and `order.paid`.
3. Add `RAZORPAY_WEBHOOK_SECRET` to `.env.local` / Vercel.
4. Once verified, switch to Razorpay **Live** keys in Vercel Production.

---

## 5. Deploy to Vercel
1. Push the repository to Git (confirm `.env.local` is ignored).
2. Import into Vercel and configure all variables from `.env.example`.
3. Add your production URL in **Supabase → Authentication → URL Configuration** (`Site URL` and `Redirect URLs`: `https://<your-domain>/auth/callback`).
