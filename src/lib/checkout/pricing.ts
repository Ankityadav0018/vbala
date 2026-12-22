import type { SupabaseClient } from "@supabase/supabase-js";
import { getDiscountedPaise } from "@/lib/utils/format";

const FREE_SHIPPING_THRESHOLD_PAISE = 49900;
const FLAT_SHIPPING_PAISE = 4900;

export interface ComputedOrderItem {
  product_id: string;
  product_name: string;
  product_image: string | null;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
}

export interface ComputedOrderTotals {
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  orderItems: ComputedOrderItem[];
}

export async function computeServerOrderTotals(
  adminClient: SupabaseClient,
  requestedItems: { productId: string; quantity: number }[]
): Promise<ComputedOrderTotals> {
  // Merge duplicate productIds safely
  const qtyByProduct = new Map<string, number>();
  for (const item of requestedItems) {
    qtyByProduct.set(
      item.productId,
      (qtyByProduct.get(item.productId) ?? 0) + item.quantity
    );
  }

  const productIds = Array.from(qtyByProduct.keys());
  const { data: products, error } = await adminClient
    .from("products")
    .select(
      "id, name, price_paise, discount_percent, stock, images, is_active"
    )
    .in("id", productIds);

  if (error || !products || products.length !== productIds.length) {
    throw new Error("One or more products in your cart are unavailable.");
  }

  let rawSubtotalPaise = 0;
  let discountedSubtotalPaise = 0;
  const orderItems: ComputedOrderItem[] = [];

  for (const product of products) {
    if (!product.is_active) {
      throw new Error(`Product "${product.name}" is currently unavailable.`);
    }
    const qty = qtyByProduct.get(product.id) ?? 0;
    if (qty <= 0 || product.stock < qty) {
      throw new Error(
        `Insufficient stock for "${product.name}" (${product.stock} available).`
      );
    }

    const unitOriginal = product.price_paise as number;
    const unitFinal = getDiscountedPaise(
      unitOriginal,
      (product.discount_percent as number) ?? 0
    );
    const lineTotal = unitFinal * qty;

    rawSubtotalPaise += unitOriginal * qty;
    discountedSubtotalPaise += lineTotal;

    const images = (product.images as string[]) ?? [];
    orderItems.push({
      product_id: product.id as string,
      product_name: product.name as string,
      product_image: images[0] ?? null,
      unit_price_paise: unitFinal,
      quantity: qty,
      line_total_paise: lineTotal,
    });
  }

  const discountPaise = Math.max(0, rawSubtotalPaise - discountedSubtotalPaise);
  const shippingPaise =
    discountedSubtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE
      ? 0
      : FLAT_SHIPPING_PAISE;
  const totalPaise = discountedSubtotalPaise + shippingPaise;

  return {
    subtotalPaise: rawSubtotalPaise,
    discountPaise,
    shippingPaise,
    totalPaise,
    orderItems,
  };
}

export function generateOrderNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `VBL-${year}-${rand}`;
}
