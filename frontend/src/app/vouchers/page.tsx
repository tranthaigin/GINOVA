"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ticket, Zap, CheckCircle2, Clock, Sparkles, ArrowRight } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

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

export default function VouchersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 18 * 60 + 40);

  const load = () => {
    apiFetch<VoucherItem[]>("/api/vouchers/events")
      .then(setVouchers)
      .catch(() => {})
      .finally(() => setLoading(false));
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

  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      {/* Shopee-style Super Sale Event Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-rose-500/40 bg-gradient-to-r from-rose-950/90 via-zinc-900 to-amber-950/70 p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-3">
            <span className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" /> SỰ KIỆN SĂN VOUCHER GINOVA
            </span>
            <h1 className="text-2xl font-extrabold text-white sm:text-4xl">
              Săn Mã Giảm Giá Đến 2.000.000₫
            </h1>
            <p className="max-w-xl text-sm text-zinc-200">
              Lưu mã ngay vào kho cá nhân để áp dụng giảm giá trực tiếp khi thanh toán Điện thoại, Laptop và Phụ kiện chính hãng.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-center backdrop-blur">
            <p className="mb-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-300">
              <Clock className="h-4 w-4" /> Khung giờ vàng kết thúc sau
            </p>
            <div className="flex items-center gap-2 text-lg font-extrabold">
              <span className="rounded-lg bg-rose-600 px-3 py-1.5 font-mono text-white">{hrs}</span>
              <span className="text-zinc-300">:</span>
              <span className="rounded-lg bg-rose-600 px-3 py-1.5 font-mono text-white">{mins}</span>
              <span className="text-zinc-300">:</span>
              <span className="rounded-lg bg-rose-600 px-3 py-1.5 font-mono text-white">{secs}</span>
            </div>
          </div>
        </div>
      </div>

      {msg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          <span className="whitespace-nowrap inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {msg}</span>
          <Link href="/cart" className="whitespace-nowrap inline-flex items-center gap-1 font-semibold text-white underline">
            Vào giỏ hàng <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-3 text-sm text-red-200">
          {err}
        </div>
      )}

      {/* Voucher Grid */}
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
                {/* Left Ticket Stub */}
                <div className="flex w-32 shrink-0 flex-col items-center justify-center border-r border-dashed border-zinc-700 bg-gradient-to-b from-rose-600 to-rose-700 p-4 text-center text-white sm:w-36">
                  <Ticket className="mb-1.5 h-6 w-6" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-100">
                    {v.eventTag}
                  </span>
                  <span className="mt-1 font-mono text-sm font-extrabold">{v.code}</span>
                </div>

                {/* Right Ticket Body */}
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
  );
}
