"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Headset,
  PackageCheck,
  PackageSearch,
  Users,
  Ticket,
  Search,
  LogOut,
  XCircle,
  CheckCircle2,
  Clock,
  Truck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { OrderView, PageResult, Product, SupportTicket } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { GinovaLogo } from "@/components/GinovaLogo";
import { VoucherItem } from "@/app/vouchers/page";

interface MaskedCustomer {
  id: number;
  fullName: string;
  emailMasked: string;
  phoneMasked: string | null;
  role: string;
  emailVerified: boolean;
}

interface StaffSummary {
  openTickets: number;
  inProgressTickets: number;
  pendingOrders: number;
  shippingOrders: number;
}

type StaffTab = "dashboard" | "tickets" | "orders" | "products" | "customers";

export default function StaffPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<StaffTab>("dashboard");
  const [summary, setSummary] = useState<StaffSummary | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketFilter, setTicketFilter] = useState("");
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [orderCode, setOrderCode] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [prodQuery, setProdQuery] = useState("");
  const [prodPage, setProdPage] = useState(0);
  const [prodMeta, setProdMeta] = useState({ totalElements: 0, totalPages: 1, hasNext: false });
  const [customers, setCustomers] = useState<MaskedCustomer[]>([]);
  const [custQuery, setCustQuery] = useState("");
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [banner, setBanner] = useState("");

  const loadProductsPage = async (pageNum: number, query = prodQuery) => {
    const params = new URLSearchParams();
    params.set("page", String(pageNum));
    params.set("size", "20");
    if (query.trim()) params.set("q", query.trim());
    const res = await apiFetch<PageResult<Product>>(`/api/staff/products?${params.toString()}`);
    setProducts(res.items || []);
    setProdMeta({
      totalElements: res.totalElements ?? 0,
      totalPages: Math.max(1, res.totalPages ?? 1),
      hasNext: Boolean(res.hasNext),
    });
  };

  const loadAll = async () => {
    try {
      const [s, t, o, pPage, c, v] = await Promise.all([
        apiFetch<StaffSummary>("/api/staff/summary"),
        apiFetch<SupportTicket[]>("/api/staff/tickets"),
        apiFetch<OrderView[]>("/api/staff/orders"),
        apiFetch<PageResult<Product>>(`/api/staff/products?page=${prodPage}&size=20`),
        apiFetch<MaskedCustomer[]>("/api/staff/customers"),
        apiFetch<VoucherItem[]>("/api/staff/vouchers"),
      ]);
      setSummary(s);
      setTickets(t);
      setOrders(o);
      setProducts(pPage.items || []);
      setProdMeta({
        totalElements: pPage.totalElements ?? 0,
        totalPages: Math.max(1, pPage.totalPages ?? 1),
        hasNext: Boolean(pPage.hasNext),
      });
      setCustomers(c);
      setVouchers(v);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== "STAFF" && user.role !== "ADMIN"))) {
      router.replace("/login");
      return;
    }
    if (user) loadAll();
  }, [user, authLoading, router]);

  const updateTicket = async (id: number, status: string) => {
    const note = window.prompt("Nhập nội dung phản hồi / ghi chú cho khách hàng:");
    if (note === null) return;
    await apiFetch(`/api/staff/tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, staffNote: note }),
    });
    setBanner("Đã cập nhật trạng thái ticket.");
    loadAll();
  };

  const advanceOrder = async (id: number, status: string) => {
    await apiFetch(`/api/staff/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setBanner(`Đã chuyển đơn hàng sang trạng thái ${status}.`);
    loadAll();
  };

  const assistCancelOrder = async (id: number) => {
    const reason = window.prompt("Nhập lý do hỗ trợ khách hủy đơn (tối thiểu 4 ký tự):");
    if (!reason) return;
    await apiFetch(`/api/staff/orders/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    setBanner("Đã hỗ trợ hủy đơn và hoàn tồn kho.");
    loadAll();
  };

  const searchOrders = async () => {
    const params = new URLSearchParams();
    if (orderCode.trim()) params.set("code", orderCode.trim());
    if (orderStatusFilter) params.set("status", orderStatusFilter);
    const res = await apiFetch<OrderView[]>(`/api/staff/orders?${params.toString()}`);
    setOrders(res);
  };

  const searchProducts = async () => {
    setProdPage(0);
    await loadProductsPage(0, prodQuery);
  };

  const searchCustomers = async () => {
    const res = await apiFetch<MaskedCustomer[]>(`/api/staff/customers?q=${encodeURIComponent(custQuery.trim())}`);
    setCustomers(res);
  };

  if (authLoading || !user) {
    return <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-300">Đang tải không gian CSKH...</div>;
  }

  const navItems: { id: StaffTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "dashboard", label: "Tổng quan ca trực", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "tickets", label: "Xử lý Ticket CSKH", icon: <Headset className="h-4 w-4" />, badge: summary?.openTickets },
    { id: "orders", label: "Đơn hàng & Vận chuyển", icon: <PackageCheck className="h-4 w-4" />, badge: summary?.pendingOrders },
    { id: "products", label: "Tra cứu Sản phẩm & Kho", icon: <PackageSearch className="h-4 w-4" /> },
    { id: "customers", label: "Khách hàng & Voucher", icon: <Users className="h-4 w-4" /> },
  ];

  const visibleTickets = ticketFilter
    ? tickets.filter((t) => t.status === ticketFilter)
    : tickets;

  return (
    <div className="flex min-h-screen bg-zinc-950 text-sm text-zinc-100">
      {/* Left Fixed Staff Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col justify-between border-r border-zinc-800 bg-zinc-950 p-5 lg:flex">
        <div className="space-y-6">
          <div className="px-2">
            <GinovaLogo size={32} />
            <span className="mt-2.5 inline-block rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-300">
              Staff Support Workspace
            </span>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${
                  tab === item.id
                    ? "bg-indigo-500 text-white font-semibold"
                    : "text-zinc-200 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <span className="whitespace-nowrap inline-flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-3 border-t border-zinc-800 pt-4">
          <div className="px-2">
            <p className="truncate text-xs font-semibold text-white">{user.fullName}</p>
            <p className="truncate text-[11px] text-zinc-400">{user.email}</p>
          </div>
          <button
            onClick={async () => {
              await logout();
              router.replace("/login");
            }}
            className="flex w-full items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:text-red-300"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-zinc-800 bg-zinc-950/90 px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold text-white">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-300 sm:inline">
              PII khách hàng được ẩn tự động
            </span>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <select
              value={tab}
              onChange={(e) => setTab(e.target.value as StaffTab)}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white"
            >
              {navItems.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
            <button onClick={() => { logout(); router.replace("/login"); }} className="rounded-lg bg-zinc-900 p-2 text-zinc-300">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-6">
          {banner && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-200">
              {banner}
            </div>
          )}

          {tab === "dashboard" && summary && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Ticket mới cần xử lý</span>
                    <Headset className="h-4 w-4 text-rose-400" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-white">{summary.openTickets}</p>
                </div>
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Ticket đang theo dõi</span>
                    <Clock className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-white">{summary.inProgressTickets}</p>
                </div>
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Đơn chờ xác nhận</span>
                    <CheckCircle2 className="h-4 w-4 text-sky-400" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-white">{summary.pendingOrders}</p>
                </div>
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Đơn đang giao</span>
                    <Truck className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 text-3xl font-bold text-white">{summary.shippingOrders}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h2 className="mb-3 text-sm font-bold text-white">Khuyến mãi & Voucher đang mở (để tư vấn khách)</h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {vouchers.slice(0, 6).map((v) => (
                    <div key={v.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs">
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono font-bold text-rose-300">{v.code}</span>
                      <p className="mt-1.5 font-semibold text-white">{v.title}</p>
                      <p className="mt-0.5 text-zinc-400">Đơn tối thiểu {formatVND(v.minOrderAmount)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "tickets" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-xs">
                {["", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((st) => (
                  <button
                    key={st || "ALL"}
                    onClick={() => setTicketFilter(st)}
                    className={`rounded-xl px-3.5 py-2 font-medium ${
                      ticketFilter === st ? "bg-indigo-500 text-white" : "border border-zinc-800 bg-zinc-900 text-zinc-300"
                    }`}
                  >
                    {st || "Tất cả"}
                  </button>
                ))}
              </div>

              {visibleTickets.length === 0 ? (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
                  Không có ticket nào.
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleTickets.map((t) => (
                    <div key={t.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-sky-400">{t.ticketCode}</span>
                          <span className="ml-2 text-sm font-semibold text-white">{t.subject}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-zinc-200">{t.status}</span>
                          <button onClick={() => updateTicket(t.id, "IN_PROGRESS")} className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:bg-zinc-800">
                            Nhận xử lý
                          </button>
                          <button onClick={() => updateTicket(t.id, "RESOLVED")} className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-emerald-300 hover:bg-emerald-500/30">
                            Đã giải quyết
                          </button>
                          <button onClick={() => updateTicket(t.id, "CLOSED")} className="rounded-lg bg-zinc-800 px-3 py-1.5 text-zinc-300 hover:bg-zinc-700">
                            Đóng
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-zinc-200">{t.message}</p>
                      {t.staffNote && <p className="mt-2 rounded-lg bg-zinc-950 p-2.5 text-sky-300">Phản hồi: {t.staffNote}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    value={orderCode}
                    onChange={(e) => setOrderCode(e.target.value)}
                    placeholder="Nhập mã đơn (VD: GNV-...)"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-indigo-400"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200"
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="PENDING">PENDING</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="PACKING">PACKING</option>
                  <option value="SHIPPING">SHIPPING</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
                <button onClick={searchOrders} className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white">
                  Tra cứu
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-300">
                    <tr>
                      <th className="whitespace-nowrap p-3">Mã đơn</th>
                      <th className="whitespace-nowrap p-3">Khách nhận</th>
                      <th className="whitespace-nowrap p-3">SĐT (ẩn)</th>
                      <th className="whitespace-nowrap p-3">Tổng tiền</th>
                      <th className="whitespace-nowrap p-3">Trạng thái</th>
                      <th className="whitespace-nowrap p-3">Thao tác CSKH</th>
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
                        <td className="p-3 flex flex-wrap items-center gap-2">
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
                          {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                            <button
                              onClick={() => assistCancelOrder(o.id)}
                              className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-red-300 hover:bg-red-500/20"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Hỗ trợ hủy
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <input
                  value={prodQuery}
                  onChange={(e) => setProdQuery(e.target.value)}
                  placeholder="Tìm tên máy, hãng để tư vấn khách..."
                  className="w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-[15px] text-white outline-none focus:border-indigo-400"
                />
                <button onClick={searchProducts} className="rounded-xl bg-indigo-500 px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-indigo-400">
                  Tra cứu kho
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                <table className="w-full text-left text-[15px]">
                  <thead className="bg-zinc-900 text-sm text-zinc-200">
                    <tr>
                      <th className="whitespace-nowrap p-3.5">Sản phẩm</th>
                      <th className="whitespace-nowrap p-3.5">SKU</th>
                      <th className="whitespace-nowrap p-3.5">Hãng</th>
                      <th className="whitespace-nowrap p-3.5">Giá niêm yết</th>
                      <th className="whitespace-nowrap p-3.5">Tồn kho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-zinc-900/40">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <img src={p.imageUrl || ""} alt={p.name} referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded-lg bg-white object-contain p-1" />
                            <span className="font-medium text-white">{p.name}</span>
                          </div>
                        </td>
                        <td className="p-3.5 font-mono text-sm text-zinc-400">{p.sku}</td>
                        <td className="p-3.5 text-sky-300">{p.brand}</td>
                        <td className="p-3.5 font-bold tabular-nums text-rose-400">{formatVND(p.price)}</td>
                        <td className="p-3.5">{p.stock} máy</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-200">
                <span>
                  Trang <strong>{prodPage + 1}</strong> / {prodMeta.totalPages} · {prodMeta.totalElements} sản phẩm
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={prodPage === 0}
                    onClick={() => {
                      const next = Math.max(0, prodPage - 1);
                      setProdPage(next);
                      loadProductsPage(next, prodQuery).catch(() => {});
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Trước
                  </button>
                  <button
                    disabled={!prodMeta.hasNext}
                    onClick={() => {
                      const next = prodPage + 1;
                      setProdPage(next);
                      loadProductsPage(next, prodQuery).catch(() => {});
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    Sau <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "customers" && (
            <div className="space-y-6">
              <div className="flex gap-2">
                <input
                  value={custQuery}
                  onChange={(e) => setCustQuery(e.target.value)}
                  placeholder="Tìm khách hàng theo tên hoặc email..."
                  className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-white outline-none focus:border-indigo-400"
                />
                <button onClick={searchCustomers} className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white">
                  Tra cứu
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-300">
                    <tr>
                      <th className="whitespace-nowrap p-3">ID</th>
                      <th className="whitespace-nowrap p-3">Họ tên</th>
                      <th className="whitespace-nowrap p-3">Email (ẩn)</th>
                      <th className="whitespace-nowrap p-3">SĐT (ẩn)</th>
                      <th className="whitespace-nowrap p-3">Xác thực</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="p-3 text-zinc-500">#{c.id}</td>
                        <td className="p-3 font-medium text-white">{c.fullName}</td>
                        <td className="p-3 text-zinc-300">{c.emailMasked}</td>
                        <td className="p-3 text-zinc-300">{c.phoneMasked || "—"}</td>
                        <td className="p-3 text-emerald-300">{c.emailVerified ? "Đã xác thực" : "Chưa"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                  <Ticket className="h-4 w-4 text-rose-400" /> Danh sách Voucher đang áp dụng
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {vouchers.map((v) => (
                    <div key={v.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs">
                      <span className="font-mono font-bold text-rose-300">{v.code}</span>
                      <p className="mt-1 font-semibold text-white">{v.title}</p>
                      <p className="text-zinc-400">Còn {Math.max(0, v.totalQuantity - v.claimedCount)} lượt</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
