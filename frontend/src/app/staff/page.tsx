"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Headset, Search, PackageCheck, Users } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { OrderView, SupportTicket } from "@/types";
import { useAuth } from "@/context/AuthContext";

interface MaskedCustomer {
  id: number;
  fullName: string;
  emailMasked: string;
  phoneMasked: string | null;
  role: string;
  emailVerified: boolean;
}

export default function StaffPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<"tickets" | "orders" | "customers">("tickets");
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [customers, setCustomers] = useState<MaskedCustomer[]>([]);
  const [orderCode, setOrderCode] = useState("");
  const [custQuery, setCustQuery] = useState("");
  const [msg, setMsg] = useState("");

  const loadTickets = () => apiFetch<SupportTicket[]>("/api/staff/tickets").then(setTickets).catch(() => {});
  const loadOrders = (code = "") =>
    apiFetch<OrderView[]>(`/api/staff/orders${code ? `?code=${encodeURIComponent(code)}` : ""}`).then(setOrders).catch(() => {});
  const loadCustomers = (q = "") =>
    apiFetch<MaskedCustomer[]>(`/api/staff/customers?q=${encodeURIComponent(q)}`).then(setCustomers).catch(() => {});

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== "STAFF" && user.role !== "ADMIN"))) {
      router.push("/");
      return;
    }
    if (user) {
      loadTickets();
      loadOrders();
      loadCustomers();
    }
  }, [user, authLoading, router]);

  const updateTicket = async (id: number, status: string) => {
    const note = window.prompt("Ghi chú phản hồi cho khách hàng:");
    if (note === null) return;
    await apiFetch(`/api/staff/tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, staffNote: note }),
    });
    setMsg("Đã cập nhật ticket.");
    loadTickets();
  };

  const advanceOrder = async (id: number, status: string) => {
    await apiFetch(`/api/staff/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setMsg("Đã cập nhật trạng thái đơn hàng.");
    loadOrders(orderCode);
  };

  if (authLoading) return <div className="p-10 text-sm text-zinc-400">Đang tải...</div>;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Trung tâm Hỗ trợ Khách hàng</h1>
          <p className="text-xs text-zinc-400">Tra cứu thông tin an toàn (PII khách hàng được ẩn danh theo chuẩn bảo mật).</p>
        </div>
        {msg && <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-300">{msg}</span>}
      </div>

      <div className="flex gap-2 border-b border-zinc-800 pb-3 text-xs font-medium">
        <button
          onClick={() => setTab("tickets")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "tickets" ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}
        >
          <Headset className="h-3.5 w-3.5" /> Ticket hỗ trợ ({tickets.length})
        </button>
        <button
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "orders" ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}
        >
          <PackageCheck className="h-3.5 w-3.5" /> Tra cứu đơn hàng
        </button>
        <button
          onClick={() => setTab("customers")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "customers" ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}
        >
          <Users className="h-3.5 w-3.5" /> Tra cứu khách hàng
        </button>
      </div>

      {tab === "tickets" && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-sky-400">{t.ticketCode}</span>
                  <span className="ml-2 font-semibold text-white">{t.subject}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-zinc-200">{t.status}</span>
                  <button
                    onClick={() => updateTicket(t.id, "IN_PROGRESS")}
                    className="rounded-lg border border-zinc-700 px-2.5 py-1 hover:bg-zinc-800"
                  >
                    Đang xử lý
                  </button>
                  <button
                    onClick={() => updateTicket(t.id, "RESOLVED")}
                    className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-emerald-300 hover:bg-emerald-500/30"
                  >
                    Đã giải quyết
                  </button>
                </div>
              </div>
              <p className="mt-2 text-zinc-300">{t.message}</p>
              {t.staffNote && <p className="mt-2 text-sky-300">Ghi chú: {t.staffNote}</p>}
            </div>
          ))}
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="Nhập mã đơn (VD: GNV-...)"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-sky-500"
              />
            </div>
            <button
              onClick={() => loadOrders(orderCode)}
              className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-zinc-950"
            >
              Tìm kiếm
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-zinc-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-900 text-zinc-400">
                <tr>
                  <th className="p-3">Mã đơn</th>
                  <th className="p-3">Khách nhận</th>
                  <th className="p-3">SĐT (ẩn)</th>
                  <th className="p-3">Tổng tiền</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3 font-mono font-semibold text-sky-400">{o.orderCode}</td>
                    <td className="p-3 text-white">{o.receiverName}</td>
                    <td className="p-3 text-zinc-400">{o.receiverPhone}</td>
                    <td className="p-3 font-semibold text-white">{formatVND(o.totalAmount)}</td>
                    <td className="p-3">{o.status}</td>
                    <td className="p-3">
                      <select
                        value=""
                        onChange={(e) => e.target.value && advanceOrder(o.id, e.target.value)}
                        className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                      >
                        <option value="">Cập nhật...</option>
                        <option value="CONFIRMED">Xác nhận</option>
                        <option value="PACKING">Đóng gói</option>
                        <option value="SHIPPING">Đang giao</option>
                        <option value="DELIVERED">Đã giao</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "customers" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              value={custQuery}
              onChange={(e) => setCustQuery(e.target.value)}
              placeholder="Tìm theo tên hoặc email..."
              className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-500"
            />
            <button
              onClick={() => loadCustomers(custQuery)}
              className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-zinc-950"
            >
              Tra cứu
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-zinc-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-900 text-zinc-400">
                <tr>
                  <th className="p-3">ID</th>
                  <th className="p-3">Họ tên</th>
                  <th className="p-3">Email (ẩn)</th>
                  <th className="p-3">SĐT (ẩn)</th>
                  <th className="p-3">Vai trò</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3 text-zinc-500">#{c.id}</td>
                    <td className="p-3 font-medium text-white">{c.fullName}</td>
                    <td className="p-3 text-zinc-400">{c.emailMasked}</td>
                    <td className="p-3 text-zinc-400">{c.phoneMasked || "—"}</td>
                    <td className="p-3 text-sky-400">{c.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
