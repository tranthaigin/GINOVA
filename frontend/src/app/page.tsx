"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SlidersHorizontal, RotateCcw, Flame, CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Category, Product } from "@/types";
import { HeroPromoSection } from "@/components/HeroPromoSection";
import { ProductCard } from "@/components/ProductCard";

const PRICE_RANGES = [
  { label: "Tất cả giá", min: "", max: "" },
  { label: "Dưới 5 triệu", min: "0", max: "5000000" },
  { label: "5 - 15 triệu", min: "5000000", max: "15000000" },
  { label: "15 - 30 triệu", min: "15000000", max: "30000000" },
  { label: "Trên 30 triệu", min: "30000000", max: "" },
];

const SORT_OPTIONS = [
  { value: "featured", label: "Nổi bật" },
  { value: "price-asc", label: "Giá thấp → cao" },
  { value: "price-desc", label: "Giá cao → thấp" },
  { value: "newest", label: "Mới nhất" },
];

function StorefrontContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const category = searchParams.get("category") || "";
  const q = searchParams.get("q") || "";
  const hotParam = searchParams.get("hot") === "true";

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [priceIdx, setPriceIdx] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [hotOnly, setHotOnly] = useState(hotParam);
  const [sort, setSort] = useState("featured");
  const [products, setProducts] = useState<Product[]>([]);
  const [visibleCount, setVisibleCount] = useState(24);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setHotOnly(hotParam);
  }, [hotParam]);

  useEffect(() => {
    apiFetch<Category[]>("/api/catalog/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const p = category ? `?category=${encodeURIComponent(category)}` : "";
    apiFetch<string[]>(`/api/catalog/brands${p}`).then(setBrands).catch(() => {});
    setSelectedBrand("");
  }, [category]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (q) params.set("q", q);
    if (selectedBrand) params.set("brand", selectedBrand);
    const range = PRICE_RANGES[priceIdx];
    if (range?.min) params.set("minPrice", range.min);
    if (range?.max) params.set("maxPrice", range.max);
    if (inStockOnly) params.set("inStock", "true");
    if (hotOnly) params.set("hot", "true");
    if (sort) params.set("sort", sort);

    apiFetch<Product[]>(`/api/catalog/products?${params.toString()}`)
      .then((data) => {
        setProducts(data);
        setVisibleCount(24);
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, q, selectedBrand, priceIdx, inStockOnly, hotOnly, sort]);

  const resetFilters = () => {
    setSelectedBrand("");
    setPriceIdx(0);
    setInStockOnly(false);
    setHotOnly(false);
    setSort("featured");
    router.push("/");
  };

  return (
    <div>
      {!q && !category && !hotParam && <HeroPromoSection />}

      <section id="catalog" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Multi-filter panel */}
        <div className="mb-6 space-y-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
          {/* Row 1: Categories + Quick toggles + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => router.push("/")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  !category
                    ? "bg-sky-500 text-zinc-950"
                    : "border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                Tất cả danh mục
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => router.push(`/?category=${c.slug}`)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    category === c.slug
                      ? "bg-sky-500 text-zinc-950"
                      : "border border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setInStockOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  inStockOnly
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Sẵn hàng
              </button>
              <button
                onClick={() => setHotOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  hotOnly
                    ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Flame className="h-3.5 w-3.5" /> Đang Sale / Hot
              </button>
              {(selectedBrand || priceIdx > 0 || inStockOnly || hotOnly || category || q) && (
                <button
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Brand chips */}
          {brands.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3">
              <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <SlidersHorizontal className="h-3 w-3" /> Hãng:
              </span>
              <button
                onClick={() => setSelectedBrand("")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  !selectedBrand ? "bg-white text-zinc-950" : "bg-zinc-950 text-zinc-400 hover:text-white"
                }`}
              >
                Tất cả
              </button>
              {brands.map((b) => (
                <button
                  key={b}
                  onClick={() => setSelectedBrand(b === selectedBrand ? "" : b)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    selectedBrand === b
                      ? "bg-white text-zinc-950"
                      : "bg-zinc-950 text-zinc-400 hover:text-white"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          )}

          {/* Row 3: Price Range + Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Mức giá:
              </span>
              {PRICE_RANGES.map((r, idx) => (
                <button
                  key={r.label}
                  onClick={() => setPriceIdx(idx)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    priceIdx === idx
                      ? "bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40"
                      : "bg-zinc-950 text-zinc-400 hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Sắp xếp:
              </span>
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setSort(opt.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    sort === opt.value
                      ? "bg-zinc-800 text-white ring-1 ring-zinc-600"
                      : "bg-zinc-950 text-zinc-400 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between text-xs text-zinc-400">
          <span>
            {q ? (
              <>
                Kết quả cho <strong className="text-white">&quot;{q}&quot;</strong> ·{" "}
              </>
            ) : null}
            Hiển thị <strong className="text-white">{products.length}</strong> sản phẩm chính hãng
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-96 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-16 text-center text-sm text-zinc-400">
            Không tìm thấy sản phẩm phù hợp bộ lọc.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.slice(0, visibleCount).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {visibleCount < products.length && (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setVisibleCount((c) => c + 24)}
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-2.5 text-xs font-semibold text-white transition hover:border-sky-500 hover:text-sky-400"
                >
                  Xem thêm ({products.length - visibleCount} sản phẩm còn lại)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-zinc-400">Đang tải...</div>}>
      <StorefrontContent />
    </Suspense>
  );
}
