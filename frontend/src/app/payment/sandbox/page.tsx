"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, ShieldCheck, Clock, ArrowLeft, QrCode, Loader2, Copy } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { OrderView } from "@/types";
import { useAuth } from "@/context/AuthContext";

interface SandboxSessionView {
  orderCode: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  gatewayLabel: string;
  amountVnd: number;
  vietQrImageUrl: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  transferNote: string;
  order: OrderView;
}

function SandboxContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const orderCode = searchParams.get("code") || "";

  const [session, setSession] = useState<SandboxSessionView | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    if (!user || !orderCode) return;
    apiFetch<SandboxSessionView>(`/api/payments/sandbox/${encodeURIComponent(orderCode)}`)
      .then(setSession)
      .catch((e) => setErr(e instanceof Error ? e.message : "Không thể tải cổng thanh toán."))
      .finally(() => setLoading(false));
  }, [user, authLoading, orderCode, router]);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const handleConfirm = async (outcome: "SUCCESS" | "FAILED") => {
    if (!session || processing) return;
    setProcessing(true);
    setErr("");
    try {
      await apiFetch<OrderView>(`/api/payments/sandbox/${encodeURIComponent(session.orderCode)}/confirm`, {
        method: "POST",
        body: JSON.stringify({ outcome }),
      });
      if (outcome === "SUCCESS") {
        setMsg("Thanh toán Sandbox thành công! Đang chuyển về trang đơn hàng...");
        setTimeout(() => router.push(`/orders/${session.orderCode}`), 1200);
      } else {
        setErr("Đã mô phỏng hủy thanh toán. Bạn có thể thử thanh toán lại bất kỳ lúc nào.");
        const refreshed = await apiFetch<SandboxSessionView>(`/api/payments/sandbox/${encodeURIComponent(session.orderCode)}`);
        setSession(refreshed);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không thể xử lý giao dịch Sandbox.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-base text-zinc-300">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-sky-400" />
        Đang kết nối cổng thanh toán Sandbox...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-base text-rose-400">{err || "Thiếu mã đơn hàng để thanh toán."}</p>
        <Link href="/orders" className="mt-4 inline-flex items-center gap-2 text-sm text-sky-400 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Về danh sách đơn hàng
        </Link>
      </div>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const theme =
    session.paymentMethod === "MOMO_SANDBOX"
      ? { badge: "bg-pink-500/20 text-pink-300 border-pink-500/40", accent: "from-pink-950/60 to-zinc-950", btn: "bg-pink-600 hover:bg-pink-500" }
      : session.paymentMethod === "VNPAY_SANDBOX"
      ? { badge: "bg-sky-500/20 text-sky-300 border-sky-500/40", accent: "from-sky-950/60 to-zinc-950", btn: "bg-sky-500 text-zinc-950 hover:bg-sky-400" }
      : { badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", accent: "from-emerald-950/60 to-zinc-950", btn: "bg-emerald-500 text-zinc-950 hover:bg-emerald-400" };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href={`/orders/${session.orderCode}`} className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Xem chi tiết đơn hàng {session.orderCode}
      </Link>

      <div className={`overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br ${theme.accent} p-6 sm:p-8`}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold uppercase ${theme.badge}`}>
              <QrCode className="h-3.5 w-3.5" /> {session.gatewayLabel}
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold text-white sm:text-3xl">
              Thanh toán đơn hàng {session.orderCode}
            </h1>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-center">
            <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-300">
              <Clock className="h-4 w-4" /> Hết hạn phiên giao dịch sau
            </p>
            <p className="mt-1 font-mono text-xl font-extrabold text-white">{mins}:{secs}</p>
          </div>
        </div>

        {msg && (
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-200">
            <CheckCircle2 className="h-5 w-5" /> {msg}
          </div>
        )}
        {err && (
          <div className="mt-5 flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            <XCircle className="h-5 w-5" /> {err}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Dynamic QR Code */}
          <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-white p-6 text-center text-zinc-900 lg:col-span-5">
            <img
              src={session.vietQrImageUrl}
              alt={`QR thanh toán ${session.orderCode}`}
              referrerPolicy="no-referrer"
              className="h-72 w-72 rounded-xl object-contain"
            />
            <p className="mt-3 text-sm font-bold text-zinc-800">
              Quét mã bằng App Ngân hàng / MoMo / VNPay
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Nội dung chuyển khoản tự động: <strong className="font-mono text-zinc-900">{session.transferNote}</strong>
            </p>
          </div>

          {/* Right: Transaction details & Sandbox simulator */}
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-3 text-[15px]">
              <div className="flex justify-between">
                <span className="text-zinc-400">Số tiền cần thanh toán</span>
                <span className="text-2xl font-extrabold text-rose-400">{formatVND(session.amountVnd)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-3">
                <span className="text-zinc-400">Trạng thái hiện tại</span>
                <span className={`font-bold ${session.paymentStatus === "PAID" ? "text-emerald-400" : "text-amber-300"}`}>
                  {session.paymentStatus === "PAID" ? "ĐÃ THANH TOÁN" : "CHỜ THANH TOÁN"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Ngân hàng thụ hưởng</span>
                <span className="font-medium text-white">{session.bankName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Số tài khoản</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(session.accountNo.replace(/\s+/g, ""))}
                  className="inline-flex items-center gap-1.5 font-mono font-bold text-sky-300 hover:text-sky-200"
                >
                  {session.accountNo} <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Chủ tài khoản</span>
                <span className="font-semibold text-white">{session.accountName}</span>
              </div>
            </div>

            {session.paymentStatus !== "PAID" ? (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white">Mô phỏng Webhook Thanh toán (Môi trường Sandbox)</h2>
                  <p className="mt-1 text-sm text-zinc-300">
                    Bấm xác nhận bên dưới để giả lập ngân hàng / ví phản hồi kết quả giao dịch tức thì về GINOVA và gửi thông báo realtime.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleConfirm("SUCCESS")}
                    className={`flex-1 whitespace-nowrap rounded-xl px-5 py-3.5 text-[15px] font-bold transition disabled:opacity-50 ${theme.btn}`}
                  >
                    {processing ? "Đang xử lý..." : "✓ Xác nhận thanh toán thành công (Sandbox)"}
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleConfirm("FAILED")}
                    className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3.5 text-sm font-semibold text-zinc-200 hover:border-rose-500 hover:text-rose-300"
                  >
                    Mô phỏng hủy
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <p className="mt-2 text-lg font-bold text-white">Đơn hàng đã thanh toán hoàn tất!</p>
                <Link
                  href={`/orders/${session.orderCode}`}
                  className="mt-4 inline-flex items-center rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-zinc-950"
                >
                  Theo dõi đơn hàng
                </Link>
              </div>
            )}

            <p className="flex items-center gap-2 text-xs text-zinc-400">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              Giao dịch Sandbox được ghi nhận Audit Log và đồng bộ trạng thái real-time tới CSKH & Quản trị viên.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SandboxPaymentPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-base text-zinc-300">Đang khởi tạo cổng thanh toán...</div>}>
      <SandboxContent />
    </Suspense>
  );
}
