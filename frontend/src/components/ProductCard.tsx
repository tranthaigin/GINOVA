"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Flame, Check } from "lucide-react";
import { Product } from "@/types";
import { apiFetch, formatVND } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { SpotlightCard } from "./SpotlightCard";

export function ProductCard({ product }: { product: Product }) {
  const { user, refreshCart } = useAuth();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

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
      // handled silently or redirect
    } finally {
      setAdding(false);
    }
  };

  return (
    <SpotlightCard className="group flex flex-col justify-between p-4">
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative mb-4 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-zinc-950/80 p-4">
          {product.hot && (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-400 ring-1 ring-amber-500/30">
              <Flame className="h-3 w-3" /> Hot
            </span>
          )}
          {product.stock <= 0 && (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-red-500/20 px-2.5 py-0.5 text-[11px] font-medium text-red-400">
              Hết hàng
            </span>
          )}
          <img
            src={product.imageUrl || "/products/iphone17promax.png"}
            alt={product.name}
            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
          />
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-sky-400">
            {product.brand}
          </p>
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-zinc-100 group-hover:text-white">
            {product.name}
          </h3>
        </div>
      </Link>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
        <div>
          <p className="text-base font-bold text-white">{formatVND(product.price)}</p>
          <p className="text-[11px] text-zinc-500">Còn {product.stock} sản phẩm</p>
        </div>
        <button
          onClick={handleAdd}
          disabled={adding || product.stock <= 0}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-100 transition hover:bg-sky-500 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Thêm vào giỏ"
        >
          {added ? <Check className="h-4 w-4 text-emerald-400" /> : <ShoppingCart className="h-4 w-4" />}
        </button>
      </div>
    </SpotlightCard>
  );
}
