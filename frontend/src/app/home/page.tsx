"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  SlidersHorizontal,
  RotateCcw,
  Flame,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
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

interface SectionBlockProps {
  title: string;
  href: string;
  quickBrands?: { label: string; slug: string }[];
  items: Product[];
  highlight?: boolean;
}

function SectionBlock({ title, href, quickBrands, items, highlight }: SectionBlockProps) {
  if (items.length === 0) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className={`rounded-3xl p-4 sm:p-6 ${
        highlight
          ? "border border-rose-500/35 bg-gradient-to-b from-rose-950/35 to-zinc-950 shadow-lg shadow-rose-500/5"
          : "border border-zinc-800/80 bg-zinc-900/35"
      }`}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-extrabold uppercase tracking-tight text-white sm:text-xl">
            {title}
          </h2>
          {quickBrands && (
            <div className="hidden flex-wrap items-center gap-1.5 md:flex">
              {quickBrands.map((b) => (
                <Link
                  key={b.label}
                  href={`/home?category=${b.slug}&brand=${encodeURIComponent(b.label)}`}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-100 transition hover:border-sky-400 hover:text-white"
                >
                  {b.label}
                </Link>
              ))}
            </div>
          )}
        </div>
        <Link
          href={href}
          className="whitespace-nowrap inline-flex items-center gap-1 text-sm font-semibold text-sky-300 transition hover:text-sky-200"
        >
          Xem tất cả <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </motion.section>
  );
}

function StorefrontContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const category = searchParams.get("category") || "";
  const q = searchParams.get("q") || "";
  const brandParam = searchParams.get("brand") || "";
  const hotParam = searchParams.get("hot") === "true";

  const isFilteredView = Boolean(category || q || brandParam || hotParam);

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [selectedBrand, setSelectedBrand] = useState(brandParam);
  const [priceIdx, setPriceIdx] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [hotOnly, setHotOnly] = useState(hotParam);
  const [sort, setSort] = useState("featured");
  const [filterOpen, setFilterOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [allForHome, setAllForHome] = useState<Product[]>([]);
  const [visibleCount, setVisibleCount] = useState(24);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setHotOnly(hotParam);
    setSelectedBrand(brandParam);
  }, [hotParam, brandParam]);

  useEffect(() => {
    apiFetch<Category[]>("/api/catalog/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isFilteredView) return;
    const p = category ? `?category=${encodeURIComponent(category)}` : "";
    apiFetch<string[]>(`/api/catalog/brands${p}`).then(setBrands).catch(() => {});
  }, [category, isFilteredView]);

  useEffect(() => {
    setLoading(true);
    if (!isFilteredView) {
      apiFetch<Product[]>("/api/catalog/products")
        .then(setAllForHome)
        .catch(() => setAllForHome([]))
        .finally(() => setLoading(false));
      return;
    }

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
  }, [isFilteredView, category, q, selectedBrand, priceIdx, inStockOnly, hotOnly, sort]);

  const resetFilters = () => {
    setSelectedBrand("");
    setPriceIdx(0);
    setInStockOnly(false);
    setHotOnly(false);
    setSort("featured");
    setFilterOpen(false);
    router.push(category ? `/home?category=${category}` : "/");
  };

  // Homepage grouped sections (when no filter/category/search is active)
  if (!isFilteredView) {
    const hotDeals = allForHome.filter((p) => p.hot).slice(0, 8);
    const phones = allForHome.filter((p) => p.category?.slug === "dien-thoai").slice(0, 8);
    const laptops = allForHome.filter((p) => p.category?.slug === "laptop").slice(0, 8);
    const tablets = allForHome.filter((p) => p.category?.slug === "may-tinh-bang").slice(0, 4);
    const watches = allForHome.filter((p) => p.category?.slug === "dong-ho-thong-minh").slice(0, 4);
    const audioMonitorAcc = allForHome
      .filter((p) => ["am-thanh", "man-hinh", "phu-kien"].includes(p.category?.slug || ""))
      .slice(0, 8);

    return (
      <div className="space-y-8 pb-12">
        <HeroPromoSection />

        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
              ))}
            </div>
          ) : (
            <>
              <SectionBlock
                title="🔥 Flash Sale & Deal Hot"
                href="/home?hot=true"
                items={hotDeals}
                highlight
              />
              <SectionBlock
                title="📱 Điện thoại nổi bật"
                href="/home?category=dien-thoai"
                quickBrands={[
                  { label: "Apple", slug: "dien-thoai" },
                  { label: "Samsung", slug: "dien-thoai" },
                  { label: "Xiaomi", slug: "dien-thoai" },
                  { label: "OPPO", slug: "dien-thoai" },
                  { label: "Vivo", slug: "dien-thoai" },
                ]}
                items={phones}
              />
              <SectionBlock
                title="💻 Laptop chính hãng"
                href="/home?category=laptop"
                quickBrands={[
                  { label: "Apple", slug: "laptop" },
                  { label: "ASUS", slug: "laptop" },
                  { label: "Lenovo", slug: "laptop" },
                  { label: "Dell", slug: "laptop" },
                  { label: "HP", slug: "laptop" },
                  { label: "Acer", slug: "laptop" },
                ]}
                items={laptops}
              />
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-1">
                <SectionBlock
                  title="📲 Máy tính bảng (Tablet)"
                  href="/home?category=may-tinh-bang"
                  quickBrands={[
                    { label: "Apple", slug: "may-tinh-bang" },
                    { label: "Samsung", slug: "may-tinh-bang" },
                    { label: "Xiaomi", slug: "may-tinh-bang" },
                  ]}
                  items={tablets}
                />
                <SectionBlock
                  title="⌚ Đồng hồ thông minh"
                  href="/home?category=dong-ho-thong-minh"
                  quickBrands={[
                    { label: "Apple", slug: "dong-ho-thong-minh" },
                    { label: "Samsung", slug: "dong-ho-thong-minh" },
                    { label: "Garmin", slug: "dong-ho-thong-minh" },
                  ]}
                  items={watches}
                />
                <SectionBlock
                  title="🎧 Âm thanh · Màn hình · Phụ kiện"
                  href="/home?category=am-thanh"
                  items={audioMonitorAcc}
                />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Category / Search / Filter View with Collapsible Filter Drawer
  const currentCatName = categories.find((c) => c.slug === category)?.name;
  const activeFilterCount =
    (selectedBrand ? 1 : 0) + (priceIdx > 0 ? 1 : 0) + (inStockOnly ? 1 : 0) + (hotOnly ? 1 : 0);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Compact Header & Controls */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-zinc-200">
            <Link href="/home" className="hover:text-white">Trang chủ</Link>
            <span>/</span>
            <span className="font-medium text-sky-300">{currentCatName || (hotParam ? "Deal Hot" : "Tìm kiếm")}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            {currentCatName || (q ? `Kết quả cho "${q}"` : "Sản phẩm Deal Hot")}
            <span className="ml-2 text-base font-normal text-zinc-300">({products.length} sản phẩm)</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFilterOpen((o) => !o)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              filterOpen || activeFilterCount > 0
                ? "border-sky-400 bg-sky-500/20 text-sky-200"
                : "border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-zinc-500"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Bộ lọc
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-sky-400 px-2 py-0.5 text-xs font-bold text-zinc-950">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown className={`h-4 w-4 transition ${filterOpen ? "rotate-180" : ""}`} />
          </button>

          <div className="hidden items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 p-1 sm:flex">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSort(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  sort === opt.value ? "bg-zinc-700 text-white" : "text-zinc-200 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible Filter Drawer (Hidden until clicked) */}
      {filterOpen && (
        <div className="mb-6 space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">Tùy chọn lọc nâng cao</span>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                <button
                  onClick={resetFilters}
                  className="whitespace-nowrap inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
                </button>
              )}
              <button onClick={() => setFilterOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {brands.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
              <span className="mr-1 text-xs font-semibold uppercase text-zinc-300">Hãng:</span>
              <button
                onClick={() => setSelectedBrand("")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  !selectedBrand ? "bg-white text-zinc-950" : "bg-zinc-950 text-zinc-200 hover:text-white"
                }`}
              >
                Tất cả
              </button>
              {brands.map((b) => (
                <button
                  key={b}
                  onClick={() => setSelectedBrand(b === selectedBrand ? "" : b)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    selectedBrand === b ? "bg-white text-zinc-950" : "bg-zinc-950 text-zinc-200 hover:text-white"
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold uppercase text-zinc-300">Mức giá:</span>
              {PRICE_RANGES.map((r, idx) => (
                <button
                  key={r.label}
                  onClick={() => setPriceIdx(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    priceIdx === idx
                      ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400"
                      : "bg-zinc-950 text-zinc-200 hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setInStockOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  inStockOnly ? "border-emerald-400 bg-emerald-500/20 text-emerald-200" : "border-zinc-700 bg-zinc-950 text-zinc-200"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" /> Sẵn hàng
              </button>
              <button
                onClick={() => setHotOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  hotOnly ? "border-rose-400 bg-rose-500/20 text-rose-200" : "border-zinc-700 bg-zinc-950 text-zinc-200"
                }`}
              >
                <Flame className="h-4 w-4" /> Đang Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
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
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-zinc-400">Đang tải...</div>}>
      <StorefrontContent />
    </Suspense>
  );
}
