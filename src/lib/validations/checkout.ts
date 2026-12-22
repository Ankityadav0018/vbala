import { z } from "zod";

export const shippingAddressSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  line1: z.string().trim().min(5, "Address line 1 is required").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit Indian pincode"),
});

export const checkoutItemSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z.number().int().min(1).max(50),
});

export const checkoutRequestSchema = z.object({
  items: z
    .array(checkoutItemSchema)
    .min(1, "Your cart is empty")
    .max(30, "Too many distinct items in one order"),
  shippingAddress: shippingAddressSchema,
});

export const razorpayVerifySchema = z.object({
  orderId: z.string().uuid("Invalid Vbala order ID"),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});
