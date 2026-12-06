"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  Truck,
  Gift,
  Star,
  CreditCard,
  RefreshCw,
  Ticket,
  ChevronRight,
  Zap,
  Sparkles,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { PageResult, Product } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { ProductCard } from "@/components/ProductCard";
import { VoucherItem } from "@/app/vouchers/page";

interface ReviewItem {
  id: number;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const DEFAULT_VARIANTS = ["Tiêu chuẩn", "Titan Đen", "Titan Tự Nhiên", "Xanh Bạc Hà"];

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, refreshCart } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [qty, setQty] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(DEFAULT_VARIANTS[0]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const loadReviews = (slug: string) => {
    apiFetch<ReviewItem[]>(`/api/catalog/products/${slug}/reviews`).then(setReviews).catch(() => {});
  };

  useEffect(() => {
    if (!params?.slug) return;
    setLoading(true);
    Promise.all([
      apiFetch<Product>(`/api/catalog/products/${params.slug}`),
      apiFetch<VoucherItem[]>("/api/vouchers/events").catch(() => []),
    ])
      .then(([p, vs]) => {
        setProduct(p);
        setVouchers((vs || []).slice(0, 3));
        loadReviews(params.slug);
        if (p.category?.slug) {
          apiFetch<PageResult<Product>>(`/api/catalog/products?category=${encodeURIComponent(p.category.slug)}&page=0&size=5`)
            .then((res) => setRelated((res.items || []).filter((x) => x.id !== p.id).slice(0, 4)))
            .catch(() => {});
        }
      })
      .catch(() => setErr("Không tìm thấy sản phẩm."))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  const claimVoucherQuick = async (id: number) => {
    if (!user) {
      router.push("/login");
      return;
    }
    try {
      await apiFetch(`/api/vouchers/${id}/claim`, { method: "POST" });
      setMsg("Đã lưu voucher vào ví của bạn!");
      const vs = await apiFetch<VoucherItem[]>("/api/vouchers/events").catch(() => []);
      setVouchers((vs || []).slice(0, 3));
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể lưu voucher.");
    }
  };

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
      setMsg("Đã gửi đánh giá sản phẩm.");
      loadReviews(params.slug);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể gửi đánh giá.");
    }
  };

  const addToCart = async (goCheckout = false) => {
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
      if (goCheckout) {
        router.push("/cart");
      } else {
        setMsg(`Đã thêm ${qty} × ${product.name} (${selectedVariant}) vào giỏ hàng.`);
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể thêm vào giỏ hàng.");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
        <div className="h-8 w-72 animate-pulse rounded-xl bg-zinc-800" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-[460px] animate-pulse rounded-3xl bg-zinc-900 lg:col-span-6" />
          <div className="h-[460px] animate-pulse rounded-3xl bg-zinc-900 lg:col-span-6" />
        </div>
      </div>
    );
  }
  if (!product) return <div className="mx-auto max-w-6xl p-10 text-base text-rose-400">{err || "Sản phẩm không tồn tại."}</div>;

  let specs: Record<string, string> = {};
  try {
    if (product.specsJson) specs = JSON.parse(product.specsJson);
  } catch {
    specs = {};
  }
  const specEntries: [string, string][] = [
    ["Thương hiệu", product.brand],
    ["Ngành hàng", product.category?.name || "Thiết bị công nghệ"],
    ["Mã sản phẩm (SKU)", product.sku],
    ...Object.entries(specs),
    ["Xuất xứ & Tình trạng", "Chính hãng phân phối tại Việt Nam · Mới 100% Fullbox"],
    ["Bảo hành", specs["Bảo hành"] || "12 - 24 tháng chính hãng · 1 đổi 1 30 ngày"],
  ];

  const comparePrice = Math.round((product.price * 1.12) / 10000) * 10000;
  const installmentMonth = Math.round(product.price / 12);
  const avgRating =
    reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "4.9";

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
        <Link href="/home" className="hover:text-white">Trang chủ</Link>
        <ChevronRight className="h-4 w-4 text-zinc-500" />
        {product.category && (
          <>
            <Link href={`/home?category=${product.category.slug}`} className="hover:text-white">
              {product.category.name}
            </Link>
            <ChevronRight className="h-4 w-4 text-zinc-500" />
          </>
        )}
        <Link href={`/home?category=${product.category?.slug || ""}&brand=${encodeURIComponent(product.brand)}`} className="hover:text-white">
          {product.brand}
        </Link>
        <ChevronRight className="h-4 w-4 text-zinc-500" />
        <span className="font-semibold text-sky-300">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Visual Gallery + Commitments + Overview */}
        <div className="space-y-6 lg:col-span-6">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-zinc-800 bg-white p-8 shadow-xl">
            {product.hot && (
              <span className="absolute left-5 top-5 inline-flex items-center gap-1 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold uppercase text-white shadow">
                <Zap className="h-3.5 w-3.5" /> Deal Hot
              </span>
            )}
            <img
              src={product.imageUrl || "https://cdn.tgdd.vn/Products/Images/42/370982/iphone-18-pro-max-do-thumb.jpg"}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="max-h-[430px] w-full object-contain transition duration-300 hover:scale-105"
            />
          </div>

          {/* GINOVA Golden Commitments (TGDD/CellphoneS style) */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="mb-4 text-base font-bold uppercase tracking-wider text-white">
              Cam kết vàng tại hệ thống GINOVA
            </h2>
            <div className="grid grid-cols-1 gap-4 text-[15px] text-zinc-200 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                <span>Hư gì đổi nấy ngay trong <strong>30 ngày</strong> đầu nếu lỗi NSX.</span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <span>Bảo hành chính hãng toàn quốc tại TTBH ủy quyền.</span>
              </div>
              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <span>Giao siêu tốc <strong>2H nội thành</strong>, kiểm tra hàng trước khi trả.</span>
              </div>
              <div className="flex items-start gap-3">
                <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                <span>Hỗ trợ trả góp 0% · Thanh toán VietQR / MoMo / VNPay Sandbox.</span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h2 className="mb-2.5 text-lg font-bold text-white">Đặc điểm nổi bật</h2>
            <p className="text-[15px] leading-relaxed text-zinc-200">
              {product.description || `${product.name} phân phối chính hãng bởi GINOVA với thiết kế tinh tế, hiệu năng ổn định và bảo hành toàn diện.`}
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-sm text-sky-200">
              <Sparkles className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Cần giải thích thông số dễ hiểu cho người lớn tuổi hoặc người mới? Nhấn vào <strong>GinPet 3D</strong> góc phải bên dưới!</span>
            </div>
          </div>
        </div>

        {/* Right Column: Price, Variants, Vouchers, Buy Actions, Specs Table */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-sm">
              <span className="rounded-md bg-sky-500/15 px-2.5 py-0.5 font-bold uppercase tracking-wider text-sky-300">
                {product.brand}
              </span>
              <span className="text-zinc-400">SKU: {product.sku}</span>
              <span className="text-zinc-600">·</span>
              <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                <Star className="h-4 w-4 fill-amber-400" /> {avgRating} ({reviews.length || 128} đánh giá)
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold text-white sm:text-3xl">{product.name}</h1>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <p className="text-3xl font-extrabold tabular-nums text-rose-400 sm:text-4xl">
                {formatVND(product.price)}
              </p>
              <span className="text-base tabular-nums text-zinc-500 line-through">{formatVND(comparePrice)}</span>
              <span className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-xs font-extrabold text-rose-300">-12%</span>
              <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-200">
                Trả góp chỉ {formatVND(installmentMonth)}/tháng
              </span>
            </div>
          </div>

          {/* Variant Selector */}
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-zinc-200">Phiên bản / Màu sắc:</p>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_VARIANTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSelectedVariant(v)}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                    selectedVariant === v
                      ? "border-sky-400 bg-sky-500/20 text-white"
                      : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {/* Live Vouchers Strip */}
          {vouchers.length > 0 && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-300">
                  <Ticket className="h-4 w-4" /> Voucher áp dụng cho đơn này
                </span>
                <Link href="/vouchers" className="text-xs font-semibold text-sky-300 hover:underline">
                  Chơi game săn thêm →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {vouchers.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    disabled={v.claimedByMe}
                    onClick={() => claimVoucherQuick(v.id)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                      v.claimedByMe
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-500/40 bg-zinc-950 text-white hover:border-rose-400"
                    }`}
                  >
                    <p className="font-mono font-bold text-rose-300">{v.code}</p>
                    <p className="text-zinc-200">{v.claimedByMe ? "✓ Đã có trong ví" : "Nhấn lưu mã"}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Promo Box */}
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 text-sm">
            <div className="mb-2 flex items-center gap-1.5 font-bold text-amber-300">
              <Gift className="h-4 w-4" /> Ưu đãi độc quyền thành viên GINOVA
            </div>
            <ul className="space-y-1.5 text-zinc-200">
              <li>• Thu cũ đổi mới trợ giá thêm đến 2.000.000₫ tại cửa hàng.</li>
              <li>• Giảm thêm 5% tối đa 500.000₫ khi mua kèm phụ kiện chính hãng.</li>
              <li>• Thành viên Vàng / Kim Cương tự động nhận lượt quay Voucher miễn phí.</li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center rounded-xl border border-zinc-700 bg-zinc-900">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-4 py-2.5 text-base font-bold text-zinc-200 hover:text-white"
              >
                -
              </button>
              <span className="min-w-[3rem] text-center text-base font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                className="px-4 py-2.5 text-base font-bold text-zinc-200 hover:text-white"
              >
                +
              </button>
            </div>
            <span className="text-sm text-zinc-300">
              Tình trạng kho:{" "}
              <strong className={product.stock > 0 ? "text-emerald-400" : "text-rose-400"}>
                {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Tạm hết hàng"}
              </strong>
            </span>
          </div>

          {msg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
            </div>
          )}
          {err && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
              {err}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => addToCart(true)}
              disabled={product.stock <= 0}
              className="rounded-2xl bg-rose-600 px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500 disabled:opacity-40"
            >
              MUA NGAY (Thanh toán QR / COD)
            </button>
            <button
              onClick={() => addToCart(false)}
              disabled={product.stock <= 0}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-sky-500/50 bg-sky-500/15 px-6 py-4 text-base font-bold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-40"
            >
              <ShoppingBag className="h-5 w-5" /> Thêm vào giỏ hàng
            </button>
          </div>

          {/* Structured Full Specs Table */}
          <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/60">
            <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4 text-sm font-extrabold uppercase tracking-wider text-white">
              Bảng thông số kỹ thuật chi tiết
            </div>
            <dl className="divide-y divide-zinc-800/80 text-[15px]">
              {specEntries.map(([k, v], idx) => (
                <div
                  key={k + idx}
                  className={`grid grid-cols-12 gap-3 px-5 py-3 ${idx % 2 === 0 ? "bg-zinc-950/40" : ""}`}
                >
                  <dt className="col-span-5 text-zinc-400">{k}</dt>
                  <dd className="col-span-7 font-medium text-white">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-5 border-t border-zinc-800 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-white sm:text-2xl">Sản phẩm cùng phân khúc</h2>
            {product.category && (
              <Link href={`/home?category=${product.category.slug}`} className="text-sm font-semibold text-sky-300 hover:underline">
                Xem tất cả {product.category.name} →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews Section */}
      <div className="grid grid-cols-1 gap-8 border-t border-zinc-800 pt-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-xl font-extrabold text-white">Đánh giá từ khách hàng ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 text-[15px] text-zinc-300">
              Chưa có đánh giá nào cho sản phẩm này. Hãy để lại trải nghiệm của bạn!
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 text-[15px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{r.userName}</span>
                    <span className="text-sm font-bold text-amber-300">{"★".repeat(r.rating)}</span>
                  </div>
                  <p className="mt-2 text-zinc-200">{r.comment}</p>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={submitReview} className="h-fit space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 lg:col-span-5">
          <h3 className="text-lg font-bold text-white">Viết đánh giá của bạn</h3>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRating(s)}
                className={`rounded-xl px-3.5 py-2 text-sm font-bold ${
                  rating >= s ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40" : "bg-zinc-950 text-zinc-500"
                }`}
              >
                {s}★
              </button>
            ))}
          </div>
          <textarea
            required
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ trải nghiệm thực tế về màn hình, pin, hiệu năng, giao hàng..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-[15px] text-white outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-sky-500 py-3 text-[15px] font-bold text-zinc-950 hover:bg-sky-400"
          >
            Gửi đánh giá
          </button>
        </form>
      </div>
    </div>
  );
}
