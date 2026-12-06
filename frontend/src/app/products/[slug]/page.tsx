"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShoppingBag, ShieldCheck, CheckCircle2, Truck, Gift, Star } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { Product } from "@/types";
import { useAuth } from "@/context/AuthContext";

interface ReviewItem {
  id: number;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, refreshCart } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const loadReviews = (slug: string) => {
    apiFetch<ReviewItem[]>(`/api/catalog/products/${slug}/reviews`).then(setReviews).catch(() => {});
  };

  useEffect(() => {
    if (!params?.slug) return;
    apiFetch<Product>(`/api/catalog/products/${params.slug}`)
      .then((p) => {
        setProduct(p);
        loadReviews(params.slug);
      })
      .catch(() => setErr("Không tìm thấy sản phẩm."))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!params?.slug) return;
    try {
      await apiFetch(`/api/catalog/products/${params.slug}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating, comment }),
      });
      setComment("");
      loadReviews(params.slug);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể gửi đánh giá.");
    }
  };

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

  if (loading) return <div className="mx-auto max-w-6xl p-10 text-sm text-zinc-400">Đang tải thông tin...</div>;
  if (!product) return <div className="mx-auto max-w-6xl p-10 text-sm text-red-400">{err || "Sản phẩm không tồn tại."}</div>;

  let specs: Record<string, string> = {};
  try {
    if (product.specsJson) specs = JSON.parse(product.specsJson);
  } catch {
    specs = {};
  }
  const comparePrice = Math.round((product.price * 1.1) / 10000) * 10000;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/home" className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Quay lại cửa hàng
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Product gallery + description */}
        <div className="space-y-6 lg:col-span-6">
          <div className="flex aspect-square items-center justify-center rounded-3xl border border-zinc-800 bg-white p-8">
            <img
              src={product.imageUrl || "https://cdn.tgdd.vn/Products/Images/42/370982/iphone-18-pro-max-do-thumb.jpg"}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="max-h-[420px] w-full object-contain"
            />
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
            <h2 className="mb-2 text-sm font-bold text-white">Đánh giá tổng quan</h2>
            <p className="text-sm leading-relaxed text-zinc-300">{product.description}</p>
          </div>
        </div>

        {/* Right: Price, promos, purchase, specs */}
        <div className="space-y-5 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-sky-400">{product.brand}</span>
              <span className="text-zinc-600">·</span>
              <span className="text-zinc-400">SKU: {product.sku}</span>
              <span className="text-zinc-600">·</span>
              <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                <Star className="h-3.5 w-3.5 fill-amber-400" /> 4.9 (128 đánh giá)
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{product.name}</h1>

            <div className="mt-4 flex items-baseline gap-3">
              <p className="text-3xl font-extrabold tabular-nums text-rose-400">{formatVND(product.price)}</p>
              <span className="text-sm tabular-nums text-zinc-500 line-through">{formatVND(comparePrice)}</span>
              <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-300">-10%</span>
            </div>
          </div>

          {/* Promo box */}
          <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-4 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-bold text-rose-300">
              <Gift className="h-4 w-4" /> Ưu đãi tại GINOVA
            </div>
            <ul className="space-y-1.5 text-zinc-300">
              <li>• Trả góp 0% lãi suất qua thẻ tín dụng, duyệt hồ sơ nhanh.</li>
              <li>• Thu cũ đổi mới trợ giá thêm đến 2.000.000₫.</li>
              <li>• Giảm thêm 5% tối đa 500.000₫ khi mua kèm phụ kiện.</li>
            </ul>
          </div>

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
            <span className="text-xs text-zinc-400">
              Tình trạng:{" "}
              <strong className={product.stock > 0 ? "text-emerald-400" : "text-red-400"}>
                {product.stock > 0 ? `Còn ${product.stock} máy` : "Tạm hết hàng"}
              </strong>
            </span>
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
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-rose-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-rose-500 disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {product.stock > 0 ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}
            </button>
            <Link
              href="/cart"
              className="inline-flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-zinc-700"
            >
              Thanh toán ngay
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs text-zinc-400">
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Bảo hành chính hãng, 1 đổi 1 30 ngày</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
              <Truck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Miễn phí giao hàng toàn quốc</span>
            </div>
          </div>

          {Object.keys(specs).length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
              <div className="border-b border-zinc-800 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white">
                Thông số kỹ thuật chi tiết
              </div>
              <dl className="divide-y divide-zinc-800/80 text-xs sm:text-sm">
                {Object.entries(specs).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-12 gap-2 px-4 py-2.5">
                    <dt className="col-span-4 text-zinc-400">{k}</dt>
                    <dd className="col-span-8 font-medium text-zinc-100">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <div className="mt-10 grid grid-cols-1 gap-8 border-t border-zinc-800 pt-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-lg font-bold text-white">Đánh giá từ khách hàng ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-zinc-300">Chưa có đánh giá nào. Hãy là người đầu tiên đánh giá sản phẩm này!</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{r.userName}</span>
                    <span className="text-xs font-semibold text-amber-300">{"★".repeat(r.rating)}</span>
                  </div>
                  <p className="mt-1.5 text-zinc-200">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={submitReview} className="h-fit space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 text-sm lg:col-span-5">
          <h3 className="font-bold text-white">Viết đánh giá của bạn</h3>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-300">Số sao:</span>
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRating(s)}
                className={`text-lg ${s <= rating ? "text-amber-400" : "text-zinc-600"}`}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ trải nghiệm thực tế về sản phẩm..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-sm text-white outline-none focus:border-sky-400"
          />
          <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-sky-400">
            Gửi đánh giá
          </button>
        </form>
      </div>
    </div>
  );
}
