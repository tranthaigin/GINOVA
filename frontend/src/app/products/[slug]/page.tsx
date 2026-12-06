"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShoppingBag, ShieldCheck, CheckCircle2 } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { Product } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, refreshCart } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.slug) return;
    apiFetch<Product>(`/api/catalog/products/${params.slug}`)
      .then(setProduct)
      .catch(() => setErr("Không tìm thấy sản phẩm."))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  const addToCart = async () => {
    if (!product) return;
    if (!user) {
      router.push("/login");
      return;
    }
    setErr("");
    setMsg("");
    try {
      await apiFetch("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: qty }),
      });
      await refreshCart();
      setMsg("Đã thêm sản phẩm vào giỏ hàng.");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể thêm vào giỏ hàng.");
    }
  };

  if (loading) return <div className="mx-auto max-w-5xl p-10 text-sm text-zinc-400">Đang tải thông tin...</div>;
  if (!product) return <div className="mx-auto max-w-5xl p-10 text-sm text-red-400">{err || "Sản phẩm không tồn tại."}</div>;

  let specs: Record<string, string> = {};
  try {
    if (product.specsJson) specs = JSON.parse(product.specsJson);
  } catch {
    specs = {};
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link href="/" className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Quay lại cửa hàng
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="flex aspect-square items-center justify-center rounded-3xl border border-zinc-800 bg-zinc-900/60 p-8">
          <img
            src={product.imageUrl || "/products/iphone17promax.png"}
            alt={product.name}
            className="max-h-[420px] w-full object-contain"
          />
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
              {product.brand} · SKU: {product.sku}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-white">{product.name}</h1>
            <p className="mt-4 text-3xl font-bold text-sky-400">{formatVND(product.price)}</p>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">{product.description}</p>

          {Object.keys(specs).length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
              <div className="border-b border-zinc-800 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Thông số kỹ thuật
              </div>
              <dl className="divide-y divide-zinc-800/80 text-sm">
                {Object.entries(specs).map(([k, v]) => (
                  <div key={k} className="flex justify-between px-4 py-2.5">
                    <dt className="capitalize text-zinc-400">{k}</dt>
                    <dd className="font-medium text-zinc-100">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="flex items-center gap-4">
            <div className="inline-flex items-center rounded-xl border border-zinc-800 bg-zinc-900">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2 text-zinc-300 hover:text-white"
              >
                -
              </button>
              <span className="min-w-[2.5rem] text-center text-sm font-semibold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                className="px-3.5 py-2 text-zinc-300 hover:text-white"
              >
                +
              </button>
            </div>
            <span className="text-xs text-zinc-400">Tồn kho: {product.stock}</span>
          </div>

          {msg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> {msg}
            </div>
          )}
          {err && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
              {err}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={addToCart}
              disabled={product.stock <= 0}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-sky-500 px-6 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {product.stock > 0 ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}
            </button>
            <Link
              href="/cart"
              className="inline-flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-zinc-700"
            >
              Xem giỏ hàng
            </Link>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-sky-400" />
            <span>Bảo hành chính hãng 12 tháng · Đổi trả miễn phí 30 ngày</span>
          </div>
        </div>
      </div>
    </div>
  );
}
