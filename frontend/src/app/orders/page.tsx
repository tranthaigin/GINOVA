"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package, XCircle, Headset, MessageSquareHeart, QrCode, ExternalLink, Star } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { CustomerFeedbackItem, OrderView, SupportTicket } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [feedbacks, setFeedbacks] = useState<CustomerFeedbackItem[]>([]);

  // Ticket form
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");

  // Feedback form
  const [fbCategory, setFbCategory] = useState("SERVICE");
  const [fbRating, setFbRating] = useState(5);
  const [fbOrderCode, setFbOrderCode] = useState("");
  const [fbTitle, setFbTitle] = useState("");
  const [fbContent, setFbContent] = useState("");

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = async () => {
    try {
      const [o, t, f] = await Promise.all([
        apiFetch<OrderView[]>("/api/orders"),
        apiFetch<SupportTicket[]>("/api/support/tickets"),
        apiFetch<CustomerFeedbackItem[]>("/api/feedbacks/my").catch(() => []),
      ]);
      setOrders(o);
      setTickets(t);
      setFeedbacks(f);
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

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      await apiFetch("/api/feedbacks", {
        method: "POST",
        body: JSON.stringify({
          orderCode: fbOrderCode || null,
          category: fbCategory,
          rating: fbRating,
          title: fbTitle,
          content: fbContent,
        }),
      });
      setFbTitle("");
      setFbContent("");
      setMsg("Cảm ơn bạn đã gửi Feedback! CSKH & Quản trị viên đã nhận thông báo.");
      load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể gửi Feedback.");
    }
  };

  if (authLoading) return <div className="p-10 text-base text-zinc-300">Đang tải...</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Đơn hàng, Hỗ trợ & Feedback</h1>
        {msg && <p className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-200">{msg}</p>}
        {err && <p className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">{err}</p>}
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-base text-zinc-300">
          Bạn chưa có đơn hàng nào. <Link href="/home" className="text-sky-400 underline">Mua sắm ngay</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const canPay = o.status !== "CANCELLED" && o.paymentStatus !== "PAID" && o.paymentMethod !== "COD";
            return (
              <div key={o.id} className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Package className="h-5 w-5 text-sky-400" />
                    <Link href={`/orders/${o.orderCode}`} className="font-mono text-base font-extrabold text-white hover:text-sky-300">
                      {o.orderCode}
                    </Link>
                    <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-bold text-sky-300">
                      {o.status}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                      o.paymentStatus === "PAID" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                    }`}>
                      {o.paymentMethod} · {o.paymentStatus === "PAID" ? "ĐÃ THANH TOÁN" : "CHƯA THANH TOÁN"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-lg font-extrabold text-rose-400">{formatVND(o.totalAmount)}</span>
                    {canPay && (
                      <Link
                        href={`/payment/sandbox?code=${encodeURIComponent(o.orderCode)}`}
                        className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        <QrCode className="h-3.5 w-3.5" /> Thanh toán Sandbox
                      </Link>
                    )}
                    <Link
                      href={`/orders/${o.orderCode}`}
                      className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-sky-400"
                    >
                      Chi tiết <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                      <button
                        onClick={() => cancelOrder(o.id)}
                        className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/20"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Hủy đơn
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 text-sm text-zinc-300 md:grid-cols-2">
                  <div className="space-y-1">
                    <p className="font-semibold text-white">Người nhận: {o.receiverName} ({o.receiverPhone})</p>
                    <p>Địa chỉ: {o.shippingAddress}</p>
                  </div>
                  <div className="space-y-1.5">
                    {o.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-zinc-200">
                        <span>{it.productName} × {it.quantity}</span>
                        <span className="font-semibold">{formatVND(it.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Feedback & Support Tickets Grid */}
      <div className="grid grid-cols-1 gap-8 border-t border-zinc-800 pt-10 lg:grid-cols-2">
        {/* Customer Feedback Form + History */}
        <div className="space-y-5">
          <form onSubmit={submitFeedback} className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <MessageSquareHeart className="h-5 w-5 text-rose-400" /> Gửi Feedback đánh giá trải nghiệm GINOVA
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Mảng góp ý</label>
                <select value={fbCategory} onChange={(e) => setFbCategory(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white">
                  <option value="SERVICE">Chất lượng dịch vụ</option>
                  <option value="PRODUCT">Chất lượng sản phẩm</option>
                  <option value="DELIVERY">Tốc độ giao hàng</option>
                  <option value="SUPPORT">Thái độ nhân viên CSKH</option>
                  <option value="SYSTEM">Website & Thanh toán</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Đơn hàng (nếu có)</label>
                <select value={fbOrderCode} onChange={(e) => setFbOrderCode(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white">
                  <option value="">Đánh giá chung</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.orderCode}>{o.orderCode}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-300">Mức hài lòng:</span>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFbRating(s)}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-bold ${
                    fbRating >= s ? "bg-amber-500/20 text-amber-300" : "bg-zinc-950 text-zinc-500"
                  }`}
                >
                  <Star className="h-3.5 w-3.5 fill-current" /> {s}
                </button>
              ))}
            </div>
            <input
              required
              value={fbTitle}
              onChange={(e) => setFbTitle(e.target.value)}
              placeholder="Tiêu đề góp ý (VD: Giao hàng siêu nhanh 2H)"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none focus:border-rose-400"
            />
            <textarea
              required
              rows={3}
              value={fbContent}
              onChange={(e) => setFbContent(e.target.value)}
              placeholder="Chia sẻ điều bạn hài lòng hoặc điểm cần GINOVA cải thiện..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none focus:border-rose-400"
            />
            <button type="submit" className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-rose-500">
              Gửi Feedback
            </button>
          </form>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-white">Feedback đã gửi ({feedbacks.length})</h2>
            {feedbacks.map((f) => (
              <div key={f.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{f.title}</span>
                  <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-amber-300">{"★".repeat(f.rating)} · {f.status}</span>
                </div>
                <p className="mt-1.5 text-zinc-300">{f.content}</p>
                {f.reply && (
                  <p className="mt-2 rounded-xl bg-zinc-950 p-3 text-emerald-300">
                    Phản hồi ({f.handledByName || "GINOVA"}): {f.reply}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Support Ticket Form + History */}
        <div id="support" className="space-y-5">
          <form onSubmit={submitTicket} className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Headset className="h-5 w-5 text-sky-400" /> Gửi yêu cầu hỗ trợ (CSKH)
            </div>
            <select
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100"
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
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-400"
            />
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Mô tả chi tiết vấn đề cần hỗ trợ..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none focus:border-sky-400"
            />
            <button type="submit" className="rounded-xl bg-sky-500 px-6 py-2.5 text-sm font-bold text-zinc-950 hover:bg-sky-400">
              Gửi yêu cầu hỗ trợ
            </button>
          </form>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-white">Lịch sử Ticket CSKH ({tickets.length})</h2>
            {tickets.length === 0 ? (
              <p className="text-sm text-zinc-400">Chưa có yêu cầu hỗ trợ nào.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sky-400">{t.ticketCode}</span>
                    <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-200">{t.status}</span>
                  </div>
                  <p className="mt-1 font-semibold text-white">{t.subject}</p>
                  <p className="mt-1 text-zinc-300">{t.message}</p>
                  {t.staffNote && (
                    <p className="mt-2 rounded-xl bg-zinc-950 p-3 text-sky-300">Phản hồi CSKH: {t.staffNote}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
