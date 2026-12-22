"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2, Upload, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatINR } from "@/lib/utils/format";
import type { Category, Product } from "@/types/domain";

interface AdminProductsClientProps {
  initialProducts: Product[];
  categories: Category[];
}

export function AdminProductsClient({
  initialProducts,
  categories,
}: AdminProductsClientProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [priceRupees, setPriceRupees] = useState("249");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [stock, setStock] = useState("25");
  const [weightGrams, setWeightGrams] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isSample, setIsSample] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setCategoryId(categories[0]?.id ?? "");
    setName("");
    setSlug("");
    setDescription("");
    setPriceRupees("249");
    setDiscountPercent("0");
    setStock("25");
    setWeightGrams("");
    setImages([]);
    setIsFeatured(false);
    setIsBestSeller(false);
    setIsSample(false);
    setIsActive(true);
  }

  function startEdit(p: Product) {
    setEditingId(p.id);
    setCategoryId(p.category_id);
    setName(p.name);
    setSlug(p.slug);
    setDescription(p.description);
    setPriceRupees(String(p.price_paise / 100));
    setDiscountPercent(String(p.discount_percent));
    setStock(String(p.stock));
    setWeightGrams(p.weight_grams ? String(p.weight_grams) : "");
    setImages(p.images ?? []);
    setIsFeatured(p.is_featured);
    setIsBestSeller(p.is_best_seller);
    setIsSample(p.is_sample);
    setIsActive(p.is_active);
    setFeedback(null);
  }

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setFeedback(data.error || "Image upload failed.");
        return;
      }
      setImages((prev) => [...prev, data.url!]);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      category_id: categoryId,
      name,
      slug:
        slug ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, ""),
      description,
      price_paise: Math.round(Number(priceRupees) * 100),
      discount_percent: Number(discountPercent),
      stock: Number(stock),
      images,
      is_featured: isFeatured,
      is_best_seller: isBestSeller,
      is_sample: isSample,
      is_active: isActive,
      weight_grams: weightGrams ? Number(weightGrams) : null,
    };

    try {
      const url = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        product?: Product;
        error?: string;
      };
      if (!res.ok || !data.product) {
        setFeedback(data.error || "Could not save product.");
        return;
      }

      if (editingId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? data.product! : p))
        );
        setFeedback("Product updated.");
      } else {
        setProducts((prev) => [data.product!, ...prev]);
        setFeedback("Product created.");
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-brown/15 bg-white p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl text-ink">
            {editingId ? "Edit Product" : "Add New Vbala Product"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-sm text-brown hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {feedback && (
          <p className="rounded-xl bg-beige/60 px-4 py-2 text-sm font-medium text-forest">
            {feedback}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-brown mb-1">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-brown mb-1">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brown mb-1">
              Slug (auto if blank)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. festive-diya-set"
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-brown mb-1">
            Description *
          </label>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-brown mb-1">
              Price (₹ INR) *
            </label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brown mb-1">
              Discount (%)
            </label>
            <input
              type="number"
              min="0"
              max="90"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brown mb-1">
              Stock *
            </label>
            <input
              type="number"
              min="0"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brown mb-1">
              Weight (grams)
            </label>
            <input
              type="number"
              min="1"
              value={weightGrams}
              onChange={(e) => setWeightGrams(e.target.value)}
              className="w-full rounded-xl border border-brown/25 bg-cream/40 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Image Upload */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-full border border-forest/40 px-4 py-2 text-xs font-semibold text-forest hover:bg-beige/40 cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>
              {uploading ? "Uploading..." : "Upload Image to Supabase Storage"}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleImageUpload(e.target.files?.[0])}
            />
          </label>
          {images.length > 0 && (
            <span className="text-xs text-ink/75">
              {images.length} image(s) attached
            </span>
          )}
        </div>

        {/* Flags */}
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="accent-forest"
            />
            Featured
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isBestSeller}
              onChange={(e) => setIsBestSeller(e.target.checked)}
              className="accent-forest"
            />
            Best Seller
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isSample}
              onChange={(e) => setIsSample(e.target.checked)}
              className="accent-forest"
            />
            Mark as Sample
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-forest"
            />
            Active in Store
          </label>
        </div>

        <Button type="submit" variant="primary" disabled={saving}>
          <Plus className="h-4 w-4" />
          {saving
            ? "Saving..."
            : editingId
              ? "Update Product"
              : "Create Product"}
        </Button>
      </form>

      {/* Product List */}
      <div className="rounded-3xl border border-brown/15 bg-white p-6">
        <h2 className="font-heading text-2xl text-ink mb-4">
          Catalog ({products.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-beige text-brown">
                <th className="py-2 pr-4">Product</th>
                <th className="py-2 pr-4">Price</th>
                <th className="py-2 pr-4">Discount</th>
                <th className="py-2 pr-4">Stock</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/60">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-ink">{p.name}</p>
                    <p className="text-xs text-brown">
                      {p.categories?.name ?? ""}
                    </p>
                  </td>
                  <td className="py-3 pr-4 font-semibold text-forest">
                    {formatINR(p.price_paise)}
                  </td>
                  <td className="py-3 pr-4">{p.discount_percent}%</td>
                  <td className="py-3 pr-4">{p.stock}</td>
                  <td className="py-3 pr-4">
                    <Badge variant={p.is_active ? "forest" : "beige"}>
                      {p.is_active ? "Active" : "Hidden"}
                    </Badge>
                  </td>
                  <td className="py-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="p-1.5 text-forest hover:bg-beige/60 rounded-lg cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
