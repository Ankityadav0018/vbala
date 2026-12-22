"use client";

export interface LocalCartItem {
  productId: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number;
  discountPercent: number;
  quantity: number;
  isSample: boolean;
}

const CART_KEY = "vbala_cart_v1";
const WISHLIST_KEY = "vbala_wishlist_v1";
const EMPTY_CART: LocalCartItem[] = [];
const EMPTY_WISHLIST: string[] = [];

let cachedCartRaw: string | null = null;
let cachedCartParsed: LocalCartItem[] = EMPTY_CART;

let cachedWishlistRaw: string | null = null;
let cachedWishlistParsed: string[] = EMPTY_WISHLIST;

export function getLocalCart(): LocalCartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (raw === cachedCartRaw) return cachedCartParsed;
    cachedCartRaw = raw;
    cachedCartParsed = raw ? (JSON.parse(raw) as LocalCartItem[]) : EMPTY_CART;
    return cachedCartParsed;
  } catch {
    return EMPTY_CART;
  }
}

function saveCart(cart: LocalCartItem[]) {
  const raw = JSON.stringify(cart);
  cachedCartRaw = raw;
  cachedCartParsed = cart;
  window.localStorage.setItem(CART_KEY, raw);
  window.dispatchEvent(new Event("vbala-cart-updated"));
}

export function addToLocalCart(item: Omit<LocalCartItem, "quantity">, qty = 1) {
  const cart = [...getLocalCart()];
  const idx = cart.findIndex((i) => i.productId === item.productId);
  if (idx >= 0) {
    cart[idx] = { ...cart[idx], quantity: cart[idx].quantity + qty };
  } else {
    cart.push({ ...item, quantity: qty });
  }
  saveCart(cart);
  return cart;
}

export function updateLocalCartQuantity(productId: string, quantity: number) {
  const cart = getLocalCart()
    .map((i) => (i.productId === productId ? { ...i, quantity } : i))
    .filter((i) => i.quantity > 0);
  saveCart(cart);
  return cart;
}

export function removeFromLocalCart(productId: string) {
  const cart = getLocalCart().filter((i) => i.productId !== productId);
  saveCart(cart);
  return cart;
}

export function clearLocalCart() {
  saveCart([]);
}

export function subscribeCart(callback: () => void) {
  window.addEventListener("vbala-cart-updated", callback);
  return () => window.removeEventListener("vbala-cart-updated", callback);
}

export function getLocalWishlist(): string[] {
  if (typeof window === "undefined") return EMPTY_WISHLIST;
  try {
    const raw = window.localStorage.getItem(WISHLIST_KEY);
    if (raw === cachedWishlistRaw) return cachedWishlistParsed;
    cachedWishlistRaw = raw;
    cachedWishlistParsed = raw ? (JSON.parse(raw) as string[]) : EMPTY_WISHLIST;
    return cachedWishlistParsed;
  } catch {
    return EMPTY_WISHLIST;
  }
}

export function toggleLocalWishlist(productId: string): boolean {
  const list = getLocalWishlist();
  const exists = list.includes(productId);
  const next = exists
    ? list.filter((id) => id !== productId)
    : [...list, productId];
  const raw = JSON.stringify(next);
  cachedWishlistRaw = raw;
  cachedWishlistParsed = next;
  window.localStorage.setItem(WISHLIST_KEY, raw);
  window.dispatchEvent(new Event("vbala-wishlist-updated"));
  return !exists;
}

export function subscribeWishlist(callback: () => void) {
  window.addEventListener("vbala-wishlist-updated", callback);
  return () => window.removeEventListener("vbala-wishlist-updated", callback);
}
