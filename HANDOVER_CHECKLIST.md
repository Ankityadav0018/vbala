# Vbala Client Handover Checklist

## Environment & Accounts
- [ ] Separate **Development** and **Production** Supabase projects created.
- [ ] Production Supabase credentials added to **Vercel → Environment Variables** (never committed to Git).
- [ ] `NEXT_PUBLIC_SITE_URL` set to the live production domain (e.g. `https://vbala.in`).
- [ ] `NEXT_PUBLIC_WHATSAPP_NUMBER` updated to Vbala's official WhatsApp support number.

## Database & Migrations
- [ ] All migrations (`0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_atomic_rpcs.sql`) applied to Production Supabase.
- [ ] All future schema changes made strictly via new numbered files in `supabase/migrations/`.
- [ ] Daily automated database backups enabled in Supabase (or scheduled `pg_dump`).
- [ ] Sample products (`is_sample = true`) replaced or updated with real Vbala catalog items, images, and prices.
- [ ] First Vbala admin user promoted in `profiles` (`role = 'admin'`).

## Payments & Emails
- [ ] Razorpay tested end-to-end in **Test Mode** first, then switched to **Live** keys in Vercel.
- [ ] Razorpay Webhook configured for `https://<your-domain>/api/webhooks/razorpay` (`payment.captured`, `order.paid`).
- [ ] SMTP credentials configured and test order confirmation email verified.

## Final Pre-Launch Checks
- [ ] `npm test`, `npm run lint`, and `npm run build` all pass.
- [ ] Lighthouse mobile audit run on `/` and `/shop` against the live Vercel URL (target 90+ Performance, SEO, Accessibility).
- [ ] Custom 404 (`/non-existent-page`) and responsive views (`375px`, `768px`, `1440px`) verified in Chrome.
