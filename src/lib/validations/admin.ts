import { z } from "zod";

export const adminProductSchema = z.object({
  category_id: z.string().uuid("Select a valid category"),
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, and hyphens"),
  description: z.string().trim().min(5, "Description is required").max(3000),
  price_paise: z.number().int().positive("Price must be greater than 0"),
  discount_percent: z.number().int().min(0).max(90),
  stock: z.number().int().min(0),
  images: z.array(z.string().url()).max(8).default([]),
  is_featured: z.boolean().default(false),
  is_best_seller: z.boolean().default(false),
  is_sample: z.boolean().default(false),
  is_active: z.boolean().default(true),
  weight_grams: z.number().int().positive().nullable().optional(),
});

export const adminOrderUpdateSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
  ]),
  payment_status: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
  tracking_number: z.string().trim().max(120).nullable().optional(),
  tracking_url: z.string().trim().url().nullable().optional().or(z.literal("")),
});

export const adminEnquiryUpdateSchema = z.object({
  status: z.enum(["new", "in_progress", "resolved"]),
});
