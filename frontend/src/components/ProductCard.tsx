"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Flame, Check, Star } from "lucide-react";
import { motion } from "framer-motion";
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
    <motion.div
      whileHover={{ y: -5, transition: { type: "spring", stiffness: 320, damping: 22 } }}
      className="h-full"
    >
      <SpotlightCard className="group flex h-full flex-col justify-between p-4 shadow-lg shadow-black/30 hover:shadow-sky-500/10">
      <Link href={`/products/${product.slug}`} className="block">
        {/* Top badges row */}
        <div className="mb-3 flex items-center justify-between gap-2">
          {product.hot ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
              <Flame className="h-3.5 w-3.5" /> Giảm 10%
            </span>
          ) : (
            <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200">
              Chính hãng
            </span>
          )}
          <span className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-200">
            Trả góp 0%
          </span>
        </div>

        {/* Clean white studio image container */}
        <div className="relative mb-4 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-white p-4">
          {product.stock <= 0 && (
            <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 text-sm font-bold uppercase tracking-wider text-white">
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

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-sky-300">{product.brand}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
              <Star className="h-3.5 w-3.5 fill-amber-300" /> 4.9
            </span>
          </div>

          <h3 className="line-clamp-2 min-h-[2.75rem] text-[15px] font-semibold leading-snug text-white">
            {product.name}
          </h3>

          {shortSpecs.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {shortSpecs.map((spec, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs text-zinc-200"
                >
                  {spec}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>

      <div className="mt-4 flex items-end justify-between gap-2 border-t border-zinc-800 pt-3">
        <div>
          <p className="text-lg font-bold tabular-nums text-rose-400">{formatVND(product.price)}</p>
          <div className="mt-0.5 flex items-center gap-2 text-xs">
            <span className="tabular-nums text-zinc-300 line-through">{formatVND(comparePrice)}</span>
            <span className={`font-medium ${product.stock > 5 ? "text-emerald-300" : product.stock > 0 ? "text-amber-300" : "text-red-300"}`}>
              {product.stock > 5 ? "Sẵn hàng" : product.stock > 0 ? `Còn ${product.stock}` : "Hết hàng"}
            </span>
          </div>
        </div>
        <button
          onClick={handleAdd}
          disabled={adding || product.stock <= 0}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-zinc-950 transition hover:scale-105 hover:bg-sky-400 active:scale-95 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          aria-label="Thêm vào giỏ"
        >
          {added ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
        </button>
      </div>
    </SpotlightCard>
    </motion.div>
  );
}
