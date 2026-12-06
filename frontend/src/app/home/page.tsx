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
  Loader2,
  Smartphone,
  Laptop,
  Tablet,
  Watch,
  Headphones,
  Monitor,
  Cable,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { Category, PageResult, Product, TodayFlashSaleView } from "@/types";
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

const CATEGORY_TILES = [
  { key: "dien-thoai", name: "Điện thoại", href: "/home?category=dien-thoai", icon: Smartphone, accent: "from-sky-500/20 to-cyan-500/10 border-sky-500/30" },
  { key: "laptop", name: "Laptop", href: "/home?category=laptop", icon: Laptop, accent: "from-indigo-500/20 to-blue-500/10 border-indigo-500/30" },
  { key: "may-tinh-bang", name: "Máy tính bảng", href: "/home?category=may-tinh-bang", icon: Tablet, accent: "from-violet-500/20 to-purple-500/10 border-violet-500/30" },
  { key: "dong-ho-thong-minh", name: "Đồng hồ", href: "/home?category=dong-ho-thong-minh", icon: Watch, accent: "from-amber-500/20 to-orange-500/10 border-amber-500/30" },
  { key: "am-thanh", name: "Âm thanh", href: "/home?category=am-thanh", icon: Headphones, accent: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30" },
  { key: "man-hinh", name: "Màn hình", href: "/home?category=man-hinh", icon: Monitor, accent: "from-cyan-500/20 to-sky-500/10 border-cyan-500/30" },
  { key: "phu-kien", name: "Phụ kiện", href: "/home?category=phu-kien", icon: Cable, accent: "from-zinc-500/20 to-slate-500/10 border-zinc-500/30" },
  { key: "hot", name: "Deal Hot Sốc", href: "/home?hot=true", icon: Flame, accent: "from-rose-500/25 to-orange-500/10 border-rose-500/40" },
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
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`rounded-3xl p-5 sm:p-6 ${
        highlight
          ? "border border-rose-500/35 bg-gradient-to-b from-rose-950/35 to-zinc-950 shadow-lg shadow-rose-500/5"
          : "border border-zinc-800/80 bg-zinc-900/35"
      }`}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-extrabold uppercase tracking-tight text-white sm:text-2xl">
            {title}
          </h2>
          {quickBrands && (
            <div className="hidden flex-wrap items-center gap-2 md:flex">
              {quickBrands.map((b) => (
                <Link
                  key={b.label}
                  href={`/home?category=${b.slug}&brand=${encodeURIComponent(b.label)}`}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-sm font-medium text-zinc-100 transition hover:border-sky-400 hover:text-white"
                >
                  {b.label}
                </Link>
              ))}
            </div>
          )}
        </div>
        <Link
          href={href}
          className="whitespace-nowrap inline-flex items-center gap-1 text-[15px] font-semibold text-sky-300 transition hover:text-sky-200"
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

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="flex h-[390px] flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
        >
          <div className="h-48 w-full animate-pulse rounded-xl bg-zinc-800/70" />
          <div className="space-y-3">
            <div className="h-4 w-24 animate-pulse rounded bg-zinc-800" />
            <div className="h-5 w-full animate-pulse rounded bg-zinc-800" />
            <div className="h-6 w-32 animate-pulse rounded bg-zinc-800" />
          </div>
          <div className="h-10 w-full animate-pulse rounded-xl bg-zinc-800/80" />
        </div>
      ))}
    </div>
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

  const [homeSections, setHomeSections] = useState<Record<string, Product[]>>({});
  const [flashToday, setFlashToday] = useState<TodayFlashSaleView | null>(null);
  const [flashSeconds, setFlashSeconds] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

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

  const buildFilterParams = (targetPage: number) => {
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
    params.set("page", String(targetPage));
    params.set("size", "20");
    return params;
  };

  useEffect(() => {
    const t = setInterval(() => setFlashSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!isFilteredView) {
      Promise.all([
        apiFetch<Record<string, Product[]>>("/api/catalog/home-sections").catch(() => ({})),
        apiFetch<TodayFlashSaleView>("/api/flash-sales/today").catch(() => null),
      ])
        .then(([data, fs]) => {
          if (!active) return;
          setHomeSections(data || {});
          setFlashToday(fs);
          if (fs?.liveSlot) setFlashSeconds(fs.liveSlot.secondsLeft || 0);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    setPage(0);
    const params = buildFilterParams(0);
    apiFetch<PageResult<Product>>(`/api/catalog/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.items || []);
        setTotalElements(res.totalElements ?? 0);
        setHasNext(Boolean(res.hasNext));
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setTotalElements(0);
        setHasNext(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isFilteredView, category, q, selectedBrand, priceIdx, inStockOnly, hotOnly, sort]);

  const loadMoreProducts = async () => {
    if (loadingMore || !hasNext) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const params = buildFilterParams(nextPage);
      const res = await apiFetch<PageResult<Product>>(`/api/catalog/products?${params.toString()}`);
      setProducts((prev) => [...prev, ...(res.items || [])]);
      setPage(nextPage);
      setTotalElements(res.totalElements ?? totalElements);
      setHasNext(Boolean(res.hasNext));
    } catch {
      // ignore transient error
    } finally {
      setLoadingMore(false);
    }
  };

  const resetFilters = () => {
    setSelectedBrand("");
    setPriceIdx(0);
    setInStockOnly(false);
    setHotOnly(false);
    setSort("featured");
    setFilterOpen(false);
    router.push(category ? `/home?category=${category}` : "/home");
  };

  if (!isFilteredView) {
    const hotDeals =
      flashToday?.liveSlot?.products && flashToday.liveSlot.products.length > 0
        ? flashToday.liveSlot.products
        : homeSections["hot"] || [];
    const fh = String(Math.floor(flashSeconds / 3600)).padStart(2, "0");
    const fm = String(Math.floor((flashSeconds % 3600) / 60)).padStart(2, "0");
    const fs = String(flashSeconds % 60).padStart(2, "0");
    const flashTitle = flashToday?.liveSlot
      ? `🔥 Flash Sale ${flashToday.liveSlot.slotLabel} · Còn ${fh}:${fm}:${fs}`
      : "🔥 Flash Sale & Deal Hot";
    const phones = homeSections["dien-thoai"] || [];
    const laptops = homeSections["laptop"] || [];
    const tablets = homeSections["may-tinh-bang"] || [];
    const watches = homeSections["dong-ho-thong-minh"] || [];
    const audioMonitorAcc = [
      ...(homeSections["am-thanh"] || []).slice(0, 4),
      ...(homeSections["man-hinh"] || []).slice(0, 2),
      ...(homeSections["phu-kien"] || []).slice(0, 2),
    ];

    return (
      <div className="space-y-8 pb-12">
        <HeroPromoSection />

        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6">
          {/* Visual-First Category Showcase */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-white sm:text-2xl">Khám phá nhanh theo danh mục</h2>
              <span className="text-sm text-zinc-400">Chọn bằng hình ảnh trực quan</span>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
              {CATEGORY_TILES.map((tile) => {
                const Icon = tile.icon;
                const thumb = homeSections[tile.key]?.[0]?.imageUrl;
                return (
                  <Link
                    key={tile.key}
                    href={tile.href}
                    className={`group flex flex-col items-center justify-between rounded-2xl border bg-gradient-to-b p-3.5 text-center transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-500/10 ${tile.accent}`}
                  >
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-sm transition group-hover:scale-105">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={tile.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Icon className="h-8 w-8 text-zinc-900" />
                      )}
                    </div>
                    <span className="mt-2.5 text-[14px] font-bold leading-tight text-white">{tile.name}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          {loading ? (
            <ProductGridSkeleton />
          ) : (
            <>
              <SectionBlock
                title={flashTitle}
                href="/vouchers"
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
            </>
          )}
        </div>
      </div>
    );
  }

  const currentCatName = categories.find((c) => c.slug === category)?.name;
  const activeFilterCount =
    (selectedBrand ? 1 : 0) + (priceIdx > 0 ? 1 : 0) + (inStockOnly ? 1 : 0) + (hotOnly ? 1 : 0);
  const viewKey = `${category}-${q}-${selectedBrand}-${priceIdx}-${inStockOnly}-${hotOnly}-${sort}`;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-[15px] text-zinc-200">
            <Link href="/home" className="hover:text-white">Trang chủ</Link>
            <span>/</span>
            <span className="font-semibold text-sky-300">{currentCatName || (hotParam ? "Deal Hot" : "Tìm kiếm")}</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
            {currentCatName || (q ? `Kết quả cho "${q}"` : "Sản phẩm Deal Hot")}
            <span className="ml-2.5 text-base font-normal text-zinc-300">
              ({totalElements} sản phẩm)
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setFilterOpen((o) => !o)}
            className={`whitespace-nowrap inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-semibold transition ${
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
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  sort === opt.value ? "bg-sky-500 text-zinc-950 font-semibold" : "text-zinc-200 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-6 space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-zinc-200">Tùy chọn lọc nâng cao</span>
              <div className="flex items-center gap-3">
                {activeFilterCount > 0 && (
                  <button
                    onClick={resetFilters}
                    className="whitespace-nowrap inline-flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" /> Đặt lại
                  </button>
                )}
                <button onClick={() => setFilterOpen(false)} className="text-zinc-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {brands.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3.5">
                <span className="mr-1 text-sm font-semibold uppercase text-zinc-300">Hãng:</span>
                <button
                  onClick={() => setSelectedBrand("")}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                    !selectedBrand ? "bg-white text-zinc-950" : "bg-zinc-950 text-zinc-200 hover:text-white"
                  }`}
                >
                  Tất cả
                </button>
                {brands.map((b) => (
                  <button
                    key={b}
                    onClick={() => setSelectedBrand(b === selectedBrand ? "" : b)}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                      selectedBrand === b ? "bg-white text-zinc-950" : "bg-zinc-950 text-zinc-200 hover:text-white"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-sm font-semibold uppercase text-zinc-300">Mức giá:</span>
                {PRICE_RANGES.map((r, idx) => (
                  <button
                    key={r.label}
                    onClick={() => setPriceIdx(idx)}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${
                      priceIdx === idx
                        ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400"
                        : "bg-zinc-950 text-zinc-200 hover:text-white"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setInStockOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium ${
                    inStockOnly ? "border-emerald-400 bg-emerald-500/20 text-emerald-200" : "border-zinc-700 bg-zinc-950 text-zinc-200"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" /> Sẵn hàng
                </button>
                <button
                  onClick={() => setHotOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium ${
                    hotOnly ? "border-rose-400 bg-rose-500/20 text-rose-200" : "border-zinc-700 bg-zinc-950 text-zinc-200"
                  }`}
                >
                  <Flame className="h-4 w-4" /> Đang Sale
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key={`loading-${viewKey}`}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <ProductGridSkeleton />
          </motion.div>
        ) : products.length === 0 ? (
          <motion.div
            key={`empty-${viewKey}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-16 text-center text-base text-zinc-300"
          >
            Không tìm thấy sản phẩm phù hợp bộ lọc.
          </motion.div>
        ) : (
          <motion.div
            key={`grid-${viewKey}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {hasNext && (
              <div className="mt-10 text-center">
                <button
                  onClick={loadMoreProducts}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-zinc-900 px-8 py-3.5 text-[15px] font-semibold text-white transition hover:border-sky-400 hover:bg-sky-500/15 disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin text-sky-400" />}
                  {loadingMore
                    ? "Đang tải thêm sản phẩm..."
                    : `Xem thêm (${Math.max(0, totalElements - products.length)} sản phẩm còn lại)`}
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-base text-zinc-300">Đang tải cửa hàng GINOVA...</div>}>
      <StorefrontContent />
    </Suspense>
  );
}
