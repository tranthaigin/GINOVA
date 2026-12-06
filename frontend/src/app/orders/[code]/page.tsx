"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  CheckCircle2,
  Clock,
  Truck,
  QrCode,
  XCircle,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { OrderView } from "@/types";
import { useAuth } from "@/context/AuthContext";

const STEPS = [
  { key: "PENDING", label: "Đặt hàng", icon: Clock },
  { key: "CONFIRMED", label: "Đã xác nhận", icon: CheckCircle2 },
  { key: "PACKING", label: "Đóng gói", icon: Package },
  { key: "SHIPPING", label: "Đang giao", icon: Truck },
  { key: "DELIVERED", label: "Hoàn tất", icon: ShieldCheck },
];

export default function OrderDetailPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const loadOrder = () => {
    if (!params?.code) return;
    apiFetch<OrderView>(`/api/orders/code/${encodeURIComponent(params.code)}`)
      .then(setOrder)
      .catch((e) => setErr(e instanceof Error ? e.message : "Không tìm thấy đơn hàng."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    if (user) loadOrder();
  }, [user, authLoading, params?.code, router]);

  const cancelOrder = async () => {
    if (!order) return;
    const reason = window.prompt("Nhập lý do hủy đơn (tối thiểu 4 ký tự):");
    if (!reason) return;
    try {
      const updated = await apiFetch<OrderView>(`/api/orders/${order.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      setOrder(updated);
      setMsg("Đã hủy đơn hàng và hoàn tồn kho.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không thể hủy đơn.");
    }
  };

  if (loading || authLoading) {
    return <div className="mx-auto max-w-5xl p-10 text-base text-zinc-300">Đang tải chi tiết đơn hàng...</div>;
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-5xl p-10 text-base text-rose-400">
        {err || "Đơn hàng không tồn tại."}
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === "CANCELLED" || order.status === "REFUNDED";
  const canPayOnline =
    !isCancelled && order.paymentStatus !== "PAID" && order.paymentMethod !== "COD";

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Danh sách đơn hàng
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          {canPayOnline && (
            <Link
              href={`/payment/sandbox?code=${encodeURIComponent(order.orderCode)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
            >
              <QrCode className="h-4 w-4" /> Thanh toán ngay (Sandbox)
            </Link>
          )}
          {(order.status === "PENDING" || order.status === "CONFIRMED") && (
            <button
              onClick={cancelOrder}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <XCircle className="h-4 w-4" /> Hủy đơn hàng
            </button>
          )}
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">{err}</div>}

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <p className="text-sm text-zinc-400">
              Đặt lúc {new Date(order.createdAt).toLocaleString("vi-VN")}
            </p>
            <h1 className="mt-1 font-mono text-2xl font-extrabold text-white">{order.orderCode}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              order.paymentStatus === "PAID" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
            }`}>
              {order.paymentMethod} · {order.paymentStatus === "PAID" ? "ĐÃ THANH TOÁN" : "CHỜ THANH TOÁN"}
            </span>
            <span className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              isCancelled ? "bg-rose-500/20 text-rose-300" : "bg-sky-500/20 text-sky-300"
            }`}>
              {order.status}
            </span>
          </div>
        </div>

        {/* Visual Progress Timeline */}
        {!isCancelled ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STEPS.map((st, idx) => {
              const Icon = st.icon;
              const active = idx <= currentIdx;
              return (
                <div
                  key={st.key}
                  className={`flex flex-col items-center rounded-2xl border p-3.5 text-center ${
                    active
                      ? "border-sky-400/60 bg-sky-500/15 text-white"
                      : "border-zinc-800 bg-zinc-950/60 text-zinc-500"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? "text-sky-400" : "text-zinc-600"}`} />
                  <span className="mt-2 text-xs font-bold">{st.label}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            Đơn hàng đã bị hủy ({order.cancelledBy || "SYSTEM"}): {order.cancelReason || "Không có ghi chú"}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 space-y-2 text-[15px]">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <MapPin className="h-4 w-4 text-sky-400" /> Địa chỉ nhận hàng
            </h2>
            <p className="font-semibold text-zinc-100">{order.receiverName} · {order.receiverPhone}</p>
            <p className="text-zinc-300">{order.shippingAddress}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5 space-y-2 text-[15px]">
            <h2 className="text-base font-bold text-white">Tổng kết thanh toán</h2>
            <div className="flex justify-between text-zinc-300">
              <span>Tạm tính</span>
              <span>{formatVND(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-300">
                <span>Giảm giá Voucher</span>
                <span>-{formatVND(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-800 pt-2 text-lg font-extrabold text-rose-400">
              <span>Tổng thanh toán</span>
              <span>{formatVND(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-bold text-white">Sản phẩm trong đơn ({order.items.length})</h2>
          <div className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-950/60">
            {order.items.map((it, idx) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-3 p-4 text-[15px]">
                <div>
                  <p className="font-semibold text-white">{it.productName}</p>
                  <p className="text-sm text-zinc-400">
                    Đơn giá: {formatVND(it.unitPrice)} × {it.quantity}
                  </p>
                </div>
                <span className="font-bold text-white">{formatVND(it.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
