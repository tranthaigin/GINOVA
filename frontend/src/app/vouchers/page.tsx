"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Ticket, Zap, CheckCircle2, Clock, Sparkles, ArrowRight, Gift, RotateCw } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { FlashSlotView, PublicGameConfig, TodayFlashSaleView } from "@/types";
import { ProductCard } from "@/components/ProductCard";

export interface VoucherItem {
  id: number;
  code: string;
  title: string;
  description?: string;
  eventTag: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  maxDiscount?: number;
  minOrderAmount: number;
  totalQuantity: number;
  claimedCount: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  claimedByMe: boolean;
  usedByMe: boolean;
}

interface GameSpinLogItem {
  id: number;
  spinDate: string;
  rewardLabel: string;
  voucherCode?: string;
  createdAt: string;
}

interface GameStatusView {
  config: PublicGameConfig;
  remainingSpins: number;
  usedToday: number;
  history: GameSpinLogItem[];
}

export default function VouchersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [game, setGame] = useState<GameStatusView | null>(null);
  const [flashToday, setFlashToday] = useState<TodayFlashSaleView | null>(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [spinResult, setSpinResult] = useState<string>("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  const load = () => {
    Promise.all([
      apiFetch<VoucherItem[]>("/api/vouchers/events").then(setVouchers).catch(() => {}),
      apiFetch<GameStatusView>("/api/vouchers/game/config").then(setGame).catch(() => {}),
      apiFetch<TodayFlashSaleView>("/api/flash-sales/today")
        .then((fs) => {
          setFlashToday(fs);
          if (fs?.liveSlot) {
            setSecondsLeft(fs.liveSlot.secondsLeft || 0);
            const idx = fs.todaySlots.findIndex((s) => s.id === fs.liveSlot?.id);
            if (idx >= 0) setSelectedSlotIdx(idx);
          }
        })
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [user]);

  const claim = async (id: number) => {
    if (!user) {
      router.push("/login");
      return;
    }
    setErr("");
    setMsg("");
    try {
      await apiFetch(`/api/vouchers/${id}/claim`, { method: "POST" });
      setMsg("Đã lưu voucher vào kho của bạn! Dùng ngay khi thanh toán.");
      load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể lưu voucher.");
    }
  };

  const handleSpin = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (spinning || !game) return;
    setErr("");
    setMsg("");
    setSpinResult("");
    setSpinning(true);
    try {
      const res = await apiFetch<{
        slotIndex: number;
        wonVoucher: boolean;
        awardedCode?: string;
        remainingSpins: number;
        message: string;
      }>("/api/vouchers/game/spin", { method: "POST" });

      const count = game.config.slots.length || 6;
      const segAngle = 360 / count;
      // Rotate wheel so slotIndex aligns to top pointer (0 deg)
      const targetOffset = 360 - (res.slotIndex * segAngle + segAngle / 2);
      const nextDeg = wheelDeg + 360 * 5 + targetOffset - (wheelDeg % 360);
      setWheelDeg(nextDeg);

      setTimeout(() => {
        setSpinning(false);
        setSpinResult(res.message);
        if (res.wonVoucher) setMsg(res.message);
        load();
      }, 3600);
    } catch (e: unknown) {
      setSpinning(false);
      setErr(e instanceof Error ? e.message : "Không thể quay lúc này.");
    }
  };

  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const slots = game?.config?.slots || [];
  const segAngle = slots.length > 0 ? 360 / slots.length : 60;
  const gradientStops = slots
    .map((s, idx) => `${s.color || "#0ea5e9"} ${idx * segAngle}deg ${(idx + 1) * segAngle}deg`)
    .join(", ");

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-rose-500/40 bg-gradient-to-r from-rose-950/90 via-zinc-900 to-amber-950/70 p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-3">
            <span className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3.5 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" /> SỰ KIỆN SĂN VOUCHER & VÒNG QUAY GINOVA
            </span>
            <h1 className="text-2xl font-extrabold text-white sm:text-4xl">
              Săn Mã Giảm Giá Đến 2.000.000₫
            </h1>
            <p className="max-w-xl text-base text-zinc-200">
              Tham gia Vòng Quay May Mắn mỗi ngày và lưu ngay mã giảm giá độc quyền vào ví để dùng khi thanh toán.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-center backdrop-blur">
            <p className="mb-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-300">
              <Clock className="h-4 w-4" />{" "}
              {flashToday?.liveSlot
                ? `Khung ${flashToday.liveSlot.slotLabel} · Giảm ${flashToday.liveSlot.discountPercent}%`
                : "Khung giờ vàng hôm nay"}
            </p>
            <div className="flex items-center justify-center gap-2 text-lg font-extrabold">
              <span className="rounded-lg bg-rose-600 px-3 py-1.5 font-mono text-white">{hrs}</span>
              <span className="text-zinc-300">:</span>
              <span className="rounded-lg bg-rose-600 px-3 py-1.5 font-mono text-white">{mins}</span>
              <span className="text-zinc-300">:</span>
              <span className="rounded-lg bg-rose-600 px-3 py-1.5 font-mono text-white">{secs}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Automated Daily Flash Sale Schedule Slots */}
      {flashToday && flashToday.todaySlots.length > 0 && (() => {
        const activeTabSlot: FlashSlotView = flashToday.todaySlots[selectedSlotIdx] || flashToday.todaySlots[0];
        return (
          <section className="space-y-5 rounded-3xl border border-rose-500/30 bg-zinc-900/50 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-white">Lịch Flash Sale Tự Động Hôm Nay</h2>
                <p className="text-sm text-zinc-300">
                  Hệ thống tự động mở khung giờ săn deal mỗi ngày · Mã phiên này:{" "}
                  <span className="font-mono font-bold text-rose-300">{activeTabSlot.voucherCode}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {flashToday.todaySlots.map((sl, idx) => (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => setSelectedSlotIdx(idx)}
                    className={`rounded-2xl border px-4 py-2.5 text-left transition ${
                      idx === selectedSlotIdx
                        ? "border-rose-500 bg-rose-600 text-white"
                        : "border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-zinc-500"
                    }`}
                  >
                    <p className="font-mono text-sm font-extrabold">{sl.slotLabel}</p>
                    <p className="text-[11px] font-semibold opacity-90">
                      {sl.status === "LIVE" ? "ĐANG DIỄN RA" : sl.status === "ENDED" ? "ĐÃ KẾT THÚC" : "SẮP MỞ"}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {activeTabSlot.products && activeTabSlot.products.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {activeTabSlot.products.slice(0, 4).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </section>
        );
      })()}

      {msg && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3.5 text-sm font-medium text-emerald-200">
          <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-5 w-5" /> {msg}</span>
          <Link href="/cart" className="whitespace-nowrap inline-flex items-center gap-1 font-bold text-white underline">
            Vào giỏ hàng dùng ngay <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
      {err && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-5 py-3.5 text-sm text-rose-200">
          {err}
        </div>
      )}

      {/* Interactive Spin Wheel Game */}
      {game && slots.length > 0 && (
        <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-zinc-900 via-zinc-950 to-amber-950/20 p-6 sm:p-8 lg:grid-cols-12">
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative flex h-80 w-80 items-center justify-center sm:h-96 sm:w-96">
              {/* Top Pointer */}
              <div className="absolute -top-3 z-20 h-0 w-0 border-x-[14px] border-t-[24px] border-x-transparent border-t-amber-400 drop-shadow-[0_4px_10px_rgba(251,191,36,0.7)]" />

              <motion.div
                animate={{ rotate: wheelDeg }}
                transition={{ duration: 3.5, ease: [0.15, 0.85, 0.2, 1] }}
                style={{
                  background: `conic-gradient(${gradientStops})`,
                }}
                className="relative h-full w-full rounded-full border-[6px] border-amber-400/80 shadow-[0_0_50px_rgba(251,191,36,0.2)]"
              >
                {slots.map((s, idx) => {
                  const angle = idx * segAngle + segAngle / 2;
                  return (
                    <div
                      key={s.id}
                      style={{ transform: `rotate(${angle}deg)` }}
                      className="absolute inset-0 flex justify-center pt-5 sm:pt-7"
                    >
                      <span className="max-w-[90px] text-center text-xs font-extrabold leading-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </motion.div>

              <button
                type="button"
                onClick={handleSpin}
                disabled={spinning || (user !== null && game.remainingSpins <= 0)}
                className="absolute z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-amber-200 bg-zinc-950 text-center text-white shadow-2xl transition hover:scale-105 disabled:opacity-60"
              >
                <RotateCw className={`h-6 w-6 text-amber-400 ${spinning ? "animate-spin" : ""}`} />
                <span className="mt-1 text-xs font-extrabold uppercase">
                  {spinning ? "Đang quay" : "QUAY NGAY"}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                <Gift className="h-3.5 w-3.5" /> MINI GAME HẰNG NGÀY
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-white">Vòng Quay Săn Voucher May Mắn</h2>
              <p className="mt-1 text-base text-zinc-300">
                Mỗi ngày bạn có <strong>{game.config.dailyFreeSpins} lượt quay miễn phí</strong>. Trúng mã sẽ tự động lưu thẳng vào ví của bạn!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-5 py-3">
                <p className="text-xs text-zinc-400">Lượt còn lại hôm nay</p>
                <p className="text-2xl font-extrabold text-amber-400">
                  {user ? game.remainingSpins : game.config.dailyFreeSpins} lượt
                </p>
              </div>
              <button
                type="button"
                onClick={handleSpin}
                disabled={spinning || (user !== null && game.remainingSpins <= 0)}
                className="rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 px-7 py-4 text-base font-extrabold text-zinc-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
              >
                {user
                  ? game.remainingSpins > 0
                    ? "Thử vận may ngay!"
                    : "Hết lượt hôm nay"
                  : "Đăng nhập để quay thưởng"}
              </button>
            </div>

            {spinResult && (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4 text-sm font-semibold text-amber-100">
                {spinResult}
              </div>
            )}

            <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Danh sách phần thưởng vòng quay
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {slots.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg bg-zinc-900 px-3 py-2">
                    <span className="truncate font-medium text-white">{s.label}</span>
                    {game.config.showRateToCustomer ? (
                      <span className="ml-2 shrink-0 font-mono font-bold text-sky-300">{s.displayWeight}%</span>
                    ) : (
                      <span className="ml-2 shrink-0 font-semibold text-amber-300">Đang mở</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Shopee-style Voucher List */}
      <div className="space-y-4">
        <h2 className="text-xl font-extrabold text-white sm:text-2xl">Kho Mã Giảm Giá Sự Kiện</h2>
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/60" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {vouchers.map((v) => {
              const pct = Math.min(100, Math.round((v.claimedCount / v.totalQuantity) * 100));
              const soldOut = v.claimedCount >= v.totalQuantity;

              return (
                <div
                  key={v.id}
                  className="flex overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-900/90 transition hover:border-rose-500/50"
                >
                  <div className="flex w-32 shrink-0 flex-col items-center justify-center border-r border-dashed border-zinc-700 bg-gradient-to-b from-rose-600 to-rose-700 p-4 text-center text-white sm:w-36">
                    <Ticket className="mb-1.5 h-6 w-6" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-100">
                      {v.eventTag}
                    </span>
                    <span className="mt-1 font-mono text-sm font-extrabold">{v.code}</span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <h3 className="text-lg font-bold text-white">{v.title}</h3>
                      <p className="mt-1.5 text-sm text-zinc-200">{v.description}</p>
                      <p className="mt-2 text-sm text-amber-300">
                        Đơn tối thiểu: {formatVND(v.minOrderAmount)} · HSD: {new Date(v.expiresAt).toLocaleDateString("vi-VN")}
                      </p>
                    </div>

                    <div className="mt-5 flex items-end justify-between gap-3">
                      <div className="flex-1 space-y-1.5">
                        <div className="flex justify-between text-sm text-zinc-300">
                          <span>Đã săn {pct}%</span>
                          <span>Còn {Math.max(0, v.totalQuantity - v.claimedCount)} lượt</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {v.usedByMe ? (
                        <span className="rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-400">
                          Đã sử dụng
                        </span>
                      ) : v.claimedByMe ? (
                        <Link
                          href="/cart"
                          className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-5 py-2.5 text-sm font-bold text-emerald-200 hover:bg-emerald-500/25"
                        >
                          Dùng ngay
                        </Link>
                      ) : (
                        <button
                          onClick={() => claim(v.id)}
                          disabled={soldOut}
                          className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rose-500 disabled:bg-zinc-800 disabled:text-zinc-500"
                        >
                          <Zap className="h-4 w-4" />
                          {soldOut ? "Hết lượt" : "Lưu ngay"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
