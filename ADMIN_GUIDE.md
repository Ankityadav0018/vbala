# Vbala Admin User Guide

The Vbala Admin Panel is available at `/admin` and is strictly restricted to accounts with `role = 'admin'` in the `profiles` table (verified on the server).

## 1. Sales Analytics (`/admin`)
- View total revenue (excluding cancelled orders), total order count, pending/confirmed orders, catalog count, and new enquiries.
- Review the 10 most recent orders at a glance.

## 2. Managing Products (`/admin/products`)
- **Add Product:** Select a category, enter product name, description, price in ₹ INR, optional discount %, stock count, and weight (grams).
- **Upload Images:** Click **Upload Image to Supabase Storage** (supports JPG, PNG, WebP up to 5 MB). Images are stored in the `product-images` bucket.
- **Flags:**
  - *Featured* — Displays on the Home page featured section.
  - *Best Seller* — Displays in the Home page best sellers section.
  - *Mark as Sample* — Shows a `Sample` badge on the product card and detail page. Uncheck this when adding real live inventory.
  - *Active in Store* — Uncheck to hide a product without deleting it.
- **Edit / Delete:** Use the edit or trash icons in the catalog table.

## 3. Managing Orders (`/admin/orders`)
- Update order status (`pending` → `confirmed` → `packed` → `shipped` → `delivered` or `cancelled`).
- Update payment status (`pending`, `paid`, `failed`, `refunded`).
- Enter **Tracking Number** and **Tracking URL**.
- Click **Save & Notify Customer** to save changes and automatically send a Vbala status email to the customer (when SMTP is configured).

## 4. Customers & Enquiries (`/admin/customers`, `/admin/enquiries`)
- View registered Vbala customers with order counts and lifetime spend.
- Triage Contact and Bulk/Temple enquiries (`New` → `In Progress` → `Resolved`).
