"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Flame, Check, Star } from "lucide-react";
import { Product } from "@/types";
import { apiFetch, formatVND } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { SpotlightCard } from "./SpotlightCard";

function extractShortSpecs(specsJson?: string): string[] {
  if (!specsJson) return [];
  try {
    const obj = JSON.parse(specsJson) as Record<string, string>;
    return Object.values(obj)
      .slice(0, 3)
      .map((v) => (v.length > 22 ? v.slice(0, 22) + "…" : v));
  } catch {
    return [];
  }
}

export function ProductCard({ product }: { product: Product }) {
  const { user, refreshCart } = useAuth();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const shortSpecs = extractShortSpecs(product.specsJson);
  const comparePrice = Math.round((product.price * 1.1) / 10000) * 10000;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    setAdding(true);
    try {
      await apiFetch("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      await refreshCart();
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    } catch {
      // handled silently
    } finally {
      setAdding(false);
    }
  };

  return (
    <SpotlightCard className="group flex flex-col justify-between p-3.5">
      <Link href={`/products/${product.slug}`} className="block">
        {/* Top badges row */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          {product.hot ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              <Flame className="h-3 w-3" /> Giảm 10%
            </span>
          ) : (
            <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
              Chính hãng
            </span>
          )}
          <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">
            Trả góp 0%
          </span>
        </div>

        {/* Clean white studio image container */}
        <div className="relative mb-3.5 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-white p-4">
          {product.stock <= 0 && (
            <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/55 text-xs font-bold uppercase tracking-wider text-white">
              Tạm hết hàng
            </span>
          )}
          <img
            src={product.imageUrl || "https://cdn.tgdd.vn/Products/Images/42/370982/iphone-18-pro-max-do-thumb.jpg"}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-sky-400">{product.brand}</span>
            <span className="inline-flex items-center gap-0.5 text-amber-400 font-medium">
              <Star className="h-3 w-3 fill-amber-400" /> 4.9
            </span>
          </div>

          <h3 className="line-clamp-2 min-h-[2.6rem] text-[14px] font-semibold leading-snug text-zinc-100 group-hover:text-white">
            {product.name}
          </h3>

          {shortSpecs.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {shortSpecs.map((spec, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-zinc-800/90 px-1.5 py-0.5 text-[10px] text-zinc-300"
                >
                  {spec}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>

      <div className="mt-3.5 flex items-end justify-between gap-2 border-t border-zinc-800/80 pt-3">
        <div>
          <div className="flex items-baseline gap-1.5">
            <p className="text-[17px] font-bold tabular-nums text-rose-400">{formatVND(product.price)}</p>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="tabular-nums text-zinc-500 line-through">{formatVND(comparePrice)}</span>
            <span className={product.stock > 5 ? "text-emerald-400" : product.stock > 0 ? "text-amber-400" : "text-red-400"}>
              {product.stock > 5 ? "Sẵn hàng" : product.stock > 0 ? `Còn ${product.stock}` : "Hết hàng"}
            </span>
          </div>
        </div>
        <button
          onClick={handleAdd}
          disabled={adding || product.stock <= 0}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-zinc-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          aria-label="Thêm vào giỏ"
        >
          {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
        </button>
      </div>
    </SpotlightCard>
  );
}
