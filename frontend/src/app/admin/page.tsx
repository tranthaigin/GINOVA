"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Zap, TrendingUp, AlertTriangle, PackagePlus, ShieldAlert, Users, Activity } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { OrderView } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { SpotlightCard } from "@/components/SpotlightCard";

interface DashboardSummary {
  totalRevenue: number;
  estimatedProfit: number;
  totalOrders: number;
  pendingOrders: number;
  highRiskOrders: number;
  lowStockProducts: number;
  totalCustomers: number;
}

interface RestockAdvice {
  productId: number;
  sku: string;
  name: string;
  brand: string;
  currentStock: number;
  reorderPoint: number;
  unitsSold: number;
  urgency: "CRITICAL" | "LOW" | "HEALTHY";
  suggestedRestockQty: number;
}

interface PricingAdvice {
  productId: number;
  name: string;
  currentPrice: number;
  costPrice: number;
  marginPercent: number;
  stock: number;
  suggestedPromoPrice: number;
  reason: string;
}

interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
  emailVerified: boolean;
  failedLoginAttempts: number;
  locked: boolean;
}

interface AuditLog {
  id: number;
  actorId: number;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<"automation" | "orders" | "users" | "audit">("automation");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [restock, setRestock] = useState<RestockAdvice[]>([]);
  const [pricing, setPricing] = useState<PricingAdvice[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [banner, setBanner] = useState("");

  const loadAll = async () => {
    try {
      const [s, r, p, o, u, l] = await Promise.all([
        apiFetch<DashboardSummary>("/api/admin/dashboard"),
        apiFetch<RestockAdvice[]>("/api/admin/automation/restock-advisor"),
        apiFetch<PricingAdvice[]>("/api/admin/automation/pricing-optimizer"),
        apiFetch<OrderView[]>("/api/admin/orders"),
        apiFetch<AdminUser[]>("/api/admin/users"),
        apiFetch<AuditLog[]>("/api/admin/audit-logs"),
      ]);
      setSummary(s);
      setRestock(r);
      setPricing(p);
      setOrders(o);
      setUsers(u);
      setLogs(l);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "ADMIN")) {
      router.push("/");
      return;
    }
    if (user?.role === "ADMIN") loadAll();
  }, [user, authLoading, router]);

  const runAutomation = async (endpoint: string) => {
    const res = await apiFetch<{ summary: string }>(endpoint, { method: "POST" });
    setBanner(res.summary);
    loadAll();
  };

  const updateOrderStatus = async (id: number, status: string) => {
    await apiFetch(`/api/admin/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setBanner("Đã cập nhật trạng thái đơn hàng.");
    loadAll();
  };

  const updateUser = async (id: number, role: string, unlock: boolean) => {
    await apiFetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ role, unlock }),
    });
    setBanner("Đã cập nhật quyền / mở khóa tài khoản.");
    loadAll();
  };

  if (authLoading || !summary) {
    return <div className="mx-auto max-w-7xl p-10 text-sm text-zinc-400">Đang tải bảng điều khiển Admin...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">GINOVA Command Center</h1>
          <p className="text-xs text-zinc-400">Tự động hóa vận hành, phân tích rủi ro đơn hàng & kiểm soát bảo mật.</p>
        </div>
        {banner && (
          <div className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs text-emerald-300">
            {banner}
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Doanh thu</span>
            <TrendingUp className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{formatVND(summary.totalRevenue)}</p>
          <p className="mt-1 text-xs text-emerald-400">Lợi nhuận ước tính: {formatVND(summary.estimatedProfit)}</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Đơn hàng chờ duyệt</span>
            <Zap className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{summary.pendingOrders} / {summary.totalOrders}</p>
          <p className="mt-1 text-xs text-zinc-400">Sẵn sàng duyệt tự động nếu rủi ro thấp</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Cảnh báo tồn kho thấp</span>
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{summary.lowStockProducts} mã</p>
          <p className="mt-1 text-xs text-zinc-400">Dưới ngưỡng an toàn (Reorder Point)</p>
        </SpotlightCard>

        <SpotlightCard className="p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Đơn rủi ro cao (Risk ≥ 35)</span>
            <ShieldAlert className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{summary.highRiskOrders}</p>
          <p className="mt-1 text-xs text-zinc-400">Khách hàng: {summary.totalCustomers}</p>
        </SpotlightCard>
      </div>

      {/* 1-Click Automation Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">Tự động hóa nhanh:</span>
        <button
          onClick={() => runAutomation("/api/admin/automation/auto-triage-orders")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-sky-400"
        >
          <Zap className="h-3.5 w-3.5" /> Tự động duyệt đơn an toàn
        </button>
        <button
          onClick={() => runAutomation("/api/admin/automation/auto-restock")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-sky-500"
        >
          <PackagePlus className="h-3.5 w-3.5 text-emerald-400" /> Tự động nhập bù hàng sắp hết
        </button>
        <button
          onClick={() => runAutomation("/api/admin/automation/apply-smart-clearance")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-indigo-500"
        >
          <TrendingUp className="h-3.5 w-3.5 text-indigo-400" /> Tối ưu giá kích cầu tồn kho cao
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3 text-xs font-medium">
        <button onClick={() => setTab("automation")} className={`rounded-xl px-4 py-2 ${tab === "automation" ? "bg-white text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}>
          Thuật toán Kho & Giá
        </button>
        <button onClick={() => setTab("orders")} className={`rounded-xl px-4 py-2 ${tab === "orders" ? "bg-white text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}>
          Đơn hàng & Risk Score
        </button>
        <button onClick={() => setTab("users")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "users" ? "bg-white text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}>
          <Users className="h-3.5 w-3.5" /> Phân quyền & Khóa
        </button>
        <button onClick={() => setTab("audit")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "audit" ? "bg-white text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}>
          <Activity className="h-3.5 w-3.5" /> Nhật ký bảo mật
        </button>
      </div>

      {tab === "automation" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
            <div className="border-b border-zinc-800 px-4 py-3 text-sm font-semibold text-white">
              Dự báo nhập kho thông minh
            </div>
            <div className="max-h-[420px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950 text-zinc-400">
                  <tr>
                    <th className="p-3">Sản phẩm</th>
                    <th className="p-3">Kho</th>
                    <th className="p-3">Đã bán</th>
                    <th className="p-3">Mức độ</th>
                    <th className="p-3">Đề xuất nhập</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {restock.slice(0, 15).map((r) => (
                    <tr key={r.productId}>
                      <td className="p-3 font-medium text-zinc-200">{r.name}</td>
                      <td className="p-3">{r.currentStock}</td>
                      <td className="p-3">{r.unitsSold}</td>
                      <td className="p-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          r.urgency === "CRITICAL" ? "bg-red-500/20 text-red-300" :
                          r.urgency === "LOW" ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/15 text-emerald-300"
                        }`}>
                          {r.urgency}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-sky-400">{r.suggestedRestockQty > 0 ? `+${r.suggestedRestockQty}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
            <div className="border-b border-zinc-800 px-4 py-3 text-sm font-semibold text-white">
              Đề xuất giá kích cầu (Bảo toàn biên lợi nhuận ≥ 12%)
            </div>
            <div className="max-h-[420px] overflow-y-auto p-4 space-y-3">
              {pricing.length === 0 ? (
                <p className="text-xs text-zinc-500">Hiện chưa có sản phẩm tồn kho cao cần tối ưu giá.</p>
              ) : (
                pricing.map((p) => (
                  <div key={p.productId} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs">
                    <div className="flex justify-between font-semibold text-white">
                      <span>{p.name}</span>
                      <span className="text-sky-400">{formatVND(p.currentPrice)} → {formatVND(p.suggestedPromoPrice)}</span>
                    </div>
                    <p className="mt-1 text-zinc-400">{p.reason}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="p-3">Mã đơn</th>
                <th className="p-3">Người nhận</th>
                <th className="p-3">Tổng tiền</th>
                <th className="p-3">Risk Score</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Điều chỉnh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 bg-zinc-950">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3 font-mono font-semibold text-sky-400">{o.orderCode}</td>
                  <td className="p-3 text-white">{o.receiverName} ({o.receiverPhone})</td>
                  <td className="p-3 font-semibold text-white">{formatVND(o.totalAmount)}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      o.riskScore >= 35 ? "bg-red-500/20 text-red-300" : "bg-emerald-500/15 text-emerald-300"
                    }`}>
                      {o.riskScore} {o.riskFlags ? `(${o.riskFlags})` : ""}
                    </span>
                  </td>
                  <td className="p-3">{o.status}</td>
                  <td className="p-3">
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="PACKING">PACKING</option>
                      <option value="SHIPPING">SHIPPING</option>
                      <option value="DELIVERED">DELIVERED</option>
                      <option value="CANCELLED">CANCELLED</option>
                      <option value="REFUNDED">REFUNDED</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Họ tên</th>
                <th className="p-3">Email</th>
                <th className="p-3">Vai trò</th>
                <th className="p-3">Trạng thái khóa</th>
                <th className="p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 bg-zinc-950">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3 text-zinc-500">#{u.id}</td>
                  <td className="p-3 font-medium text-white">{u.fullName}</td>
                  <td className="p-3 text-zinc-400">{u.email}</td>
                  <td className="p-3">
                    <select
                      value={u.role}
                      onChange={(e) => updateUser(u.id, e.target.value, false)}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-sky-300"
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="STAFF">STAFF</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="p-3">
                    {u.locked ? (
                      <span className="text-red-400">Đang bị khóa ({u.failedLoginAttempts} lần sai)</span>
                    ) : (
                      <span className="text-emerald-400">Bình thường</span>
                    )}
                  </td>
                  <td className="p-3">
                    {(u.locked || u.failedLoginAttempts > 0) && (
                      <button
                        onClick={() => updateUser(u.id, u.role, true)}
                        className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-sky-300 hover:bg-sky-500/30"
                      >
                        Mở khóa
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "audit" && (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>
                <th className="p-3">Thời gian</th>
                <th className="p-3">Role</th>
                <th className="p-3">Hành động</th>
                <th className="p-3">Đối tượng</th>
                <th className="p-3">Chi tiết</th>
                <th className="p-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 bg-zinc-950">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 text-zinc-500">{new Date(l.createdAt).toLocaleString("vi-VN")}</td>
                  <td className="p-3 text-sky-400">{l.actorRole}</td>
                  <td className="p-3 font-mono text-white">{l.action}</td>
                  <td className="p-3 text-zinc-300">{l.targetType} #{l.targetId}</td>
                  <td className="p-3 text-zinc-400">{l.details}</td>
                  <td className="p-3 text-zinc-500">{l.ipAddress}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
