"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Sparkles, ArrowRight, ShieldCheck, Truck, Cpu } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Category, Product } from "@/types";
import { AuroraBackground, BlurText } from "@/components/AuroraBackground";
import { ProductCard } from "@/components/ProductCard";

function StorefrontContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const category = searchParams.get("category") || "";
  const q = searchParams.get("q") || "";

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<Category[]>("/api/catalog/categories")
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (q) params.set("q", q);
    if (sort) params.set("sort", sort);

    apiFetch<Product[]>(`/api/catalog/products?${params.toString()}`)
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, q, sort]);

  return (
    <div>
      <AuroraBackground>
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-medium text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>GINOVA Flagship Store</span>
            </div>

            <BlurText
              text="Công nghệ đỉnh cao, trải nghiệm mua sắm thế hệ mới."
              className="text-3xl font-bold tracking-tight text-white sm:text-5xl"
            />

            <p className="text-base leading-relaxed text-zinc-400 sm:text-lg">
              Điện thoại, laptop và phụ kiện chính hãng với giao hàng nhanh, bảo hành 12 tháng và bảo mật giao dịch chuẩn doanh nghiệp.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                Khám phá sản phẩm
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                onClick={() => router.push("/?category=laptop")}
                className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900"
              >
                Laptop Gaming & Ultrabook
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-6 sm:grid-cols-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800/70 bg-zinc-900/40 px-3.5 py-2.5 text-xs text-zinc-300">
                <ShieldCheck className="h-4 w-4 text-sky-400" />
                <span>Chính hãng 100%, bảo hành 12 tháng</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800/70 bg-zinc-900/40 px-3.5 py-2.5 text-xs text-zinc-300">
                <Truck className="h-4 w-4 text-indigo-400" />
                <span>Giao nhanh toàn quốc, kiểm hàng trước</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800/70 bg-zinc-900/40 px-3.5 py-2.5 text-xs text-zinc-300">
                <Cpu className="h-4 w-4 text-emerald-400" />
                <span>Tư vấn cấu hình AI theo nhu cầu</span>
              </div>
            </div>
          </div>
        </section>
      </AuroraBackground>

      <section id="catalog" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => router.push("/")}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                !category
                  ? "bg-sky-500 text-zinc-950"
                  : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              Tất cả
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => router.push(`/?category=${c.slug}`)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  category === c.slug
                    ? "bg-sky-500 text-zinc-950"
                    : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-sky-500"
          >
            <option value="featured">Nổi bật nhất</option>
            <option value="price-asc">Giá thấp đến cao</option>
            <option value="price-desc">Giá cao đến thấp</option>
          </select>
        </div>

        {q && (
          <p className="mb-4 text-sm text-zinc-400">
            Kết quả tìm kiếm cho: <span className="font-semibold text-white">&quot;{q}&quot;</span> ({products.length} sản phẩm)
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 py-16 text-center text-sm text-zinc-400">
            Không tìm thấy sản phẩm phù hợp.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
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
