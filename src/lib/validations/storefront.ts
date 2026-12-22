import { z } from "zod";

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const enquirySchema = z.object({
  type: z.enum(["contact", "bulk"]),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  company: z.string().trim().max(120).optional(),
  quantityEstimate: z.string().trim().max(100).optional(),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(2000),
});

export const reviewSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  orderId: z.string().uuid("Invalid order ID"),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Title is too short").max(120),
  body: z.string().trim().min(10, "Review must be at least 10 characters").max(1500),
});
