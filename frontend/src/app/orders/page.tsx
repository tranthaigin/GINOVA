"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, XCircle, Headset } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { OrderView, SupportTicket } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = async () => {
    try {
      const [o, t] = await Promise.all([
        apiFetch<OrderView[]>("/api/orders"),
        apiFetch<SupportTicket[]>("/api/support/tickets"),
      ]);
      setOrders(o);
      setTickets(t);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) load();
  }, [user, authLoading, router]);

  const cancelOrder = async (orderId: number) => {
    const reason = window.prompt("Nhập lý do hủy đơn (tối thiểu 4 ký tự):");
    if (!reason) return;
    setErr("");
    try {
      await apiFetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      setMsg("Đã hủy đơn hàng và hoàn tồn kho.");
      load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể hủy đơn.");
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      await apiFetch("/api/support/tickets", {
        method: "POST",
        body: JSON.stringify({
          orderId: selectedOrderId ? Number(selectedOrderId) : null,
          subject,
          message,
        }),
      });
      setSubject("");
      setMessage("");
      setMsg("Đã gửi yêu cầu hỗ trợ tới bộ phận CSKH.");
      load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể gửi yêu cầu.");
    }
  };

  if (authLoading) return <div className="p-10 text-sm text-zinc-400">Đang tải...</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Đơn hàng của tôi</h1>
        {msg && <p className="mt-2 text-xs text-emerald-400">{msg}</p>}
        {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
          Bạn chưa có đơn hàng nào.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-sky-400" />
                  <span className="font-mono text-sm font-bold text-white">{o.orderCode}</span>
                  <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                    {o.status}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-white">{formatVND(o.totalAmount)}</span>
                  {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                    <button
                      onClick={() => cancelOrder(o.id)}
                      className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Hủy đơn
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-4 text-xs text-zinc-400 md:grid-cols-2">
                <div>
                  <p className="text-zinc-300">Người nhận: {o.receiverName} ({o.receiverPhone})</p>
                  <p className="mt-1">Địa chỉ: {o.shippingAddress}</p>
                  <p className="mt-1">Thanh toán: {o.paymentMethod} ({o.paymentStatus})</p>
                </div>
                <div className="space-y-1">
                  {o.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-zinc-300">
                      <span>{it.productName} × {it.quantity}</span>
                      <span>{formatVND(it.lineTotal)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 border-t border-zinc-800 pt-8 lg:grid-cols-2">
        <form onSubmit={submitTicket} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Headset className="h-4 w-4 text-sky-400" /> Gửi yêu cầu hỗ trợ
          </div>
          <select
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200"
          >
            <option value="">Không gắn mã đơn</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>{o.orderCode} - {formatVND(o.totalAmount)}</option>
            ))}
          </select>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Tiêu đề yêu cầu (VD: Đổi địa chỉ / Bảo hành)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
          />
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Mô tả chi tiết vấn đề cần hỗ trợ..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-sky-400"
          >
            Gửi yêu cầu
          </button>
        </form>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Lịch sử hỗ trợ</h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-zinc-500">Chưa có yêu cầu hỗ trợ nào.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-sky-400">{t.ticketCode}</span>
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-200">{t.status}</span>
                </div>
                <p className="mt-1 font-semibold text-white">{t.subject}</p>
                <p className="mt-1 text-zinc-400">{t.message}</p>
                {t.staffNote && (
                  <p className="mt-2 rounded-lg bg-zinc-950 p-2 text-sky-300">Phản hồi CSKH: {t.staffNote}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
