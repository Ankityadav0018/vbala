import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from "@/lib/catalog/sample-data";
import { getDiscountedPaise } from "@/lib/utils/format";
import type { Category, Product } from "@/types/domain";

export interface ProductReview {
  id: string;
  rating: number;
  title: string;
  body: string;
  is_verified_purchase: boolean;
  created_at: string;
  reviewer_name: string;
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseServerConfigured()) {
    return SAMPLE_CATEGORIES;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, description, image_url, sort_order")
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return SAMPLE_CATEGORIES;
    }
    return data as Category[];
  } catch {
    return SAMPLE_CATEGORIES;
  }
}

export interface ShopFilterParams {
  category?: string;
  q?: string;
  price?: "under-250" | "250-400" | "above-400";
  sort?: "featured" | "price-asc" | "price-desc";
}

export async function getProducts(
  filters: ShopFilterParams = {}
): Promise<Product[]> {
  let products: Product[] = SAMPLE_PRODUCTS;

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("products")
        .select("*, categories(id, name, slug)")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        products = data as Product[];
      }
    } catch {
      products = SAMPLE_PRODUCTS;
    }
  }

  // Apply category filter
  if (filters.category) {
    const catSlug = filters.category.toLowerCase();
    products = products.filter(
      (p) => p.categories?.slug?.toLowerCase() === catSlug
    );
  }

  // Apply search query
  if (filters.q) {
    const q = filters.q.toLowerCase().trim();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.categories?.name.toLowerCase().includes(q) ?? false)
    );
  }

  // Apply price filter (after discount)
  if (filters.price) {
    products = products.filter((p) => {
      const finalPaise = getDiscountedPaise(p.price_paise, p.discount_percent);
      if (filters.price === "under-250") return finalPaise < 25000;
      if (filters.price === "250-400")
        return finalPaise >= 25000 && finalPaise <= 40000;
      if (filters.price === "above-400") return finalPaise > 40000;
      return true;
    });
  }

  // Apply sort
  if (filters.sort === "price-asc") {
    products = [...products].sort(
      (a, b) =>
        getDiscountedPaise(a.price_paise, a.discount_percent) -
        getDiscountedPaise(b.price_paise, b.discount_percent)
    );
  } else if (filters.sort === "price-desc") {
    products = [...products].sort(
      (a, b) =>
        getDiscountedPaise(b.price_paise, b.discount_percent) -
        getDiscountedPaise(a.price_paise, a.discount_percent)
    );
  } else {
    products = [...products].sort(
      (a, b) => Number(b.is_featured) - Number(a.is_featured)
    );
  }

  return products;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("products")
        .select("*, categories(id, name, slug)")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();

      if (!error && data) {
        return data as Product;
      }
    } catch {
      // Fallback to sample products below
    }
  }

  return SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null;
}

export async function getVerifiedReviewsForProduct(
  productId: string
): Promise<ProductReview[]> {
  if (!isSupabaseServerConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reviews")
      .select(
        "id, rating, title, body, is_verified_purchase, created_at, profiles(full_name)"
      )
      .eq("product_id", productId)
      .eq("is_verified_purchase", true)
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((row) => {
      const profile = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      return {
        id: row.id as string,
        rating: row.rating as number,
        title: row.title as string,
        body: row.body as string,
        is_verified_purchase: Boolean(row.is_verified_purchase),
        created_at: row.created_at as string,
        reviewer_name: (profile?.full_name as string | null) || "Vbala Buyer",
      };
    });
  } catch {
    return [];
  }
}
