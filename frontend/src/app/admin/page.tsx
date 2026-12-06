"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Users,
  Headset,
  ShieldAlert,
  Zap,
  TrendingUp,
  AlertTriangle,
  PackagePlus,
  Plus,
  Pencil,
  Eye,
  EyeOff,
  Search,
  X,
  Ticket,
  LogOut,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { Category, OrderView, Product, SupportTicket } from "@/types";
import { VoucherItem } from "@/app/vouchers/page";
import { useAuth } from "@/context/AuthContext";
import { GinovaLogo } from "@/components/GinovaLogo";

interface DashboardSummary {
  totalRevenue: number;
  estimatedProfit: number;
  totalOrders: number;
  pendingOrders: number;
  highRiskOrders: number;
  lowStockProducts: number;
  totalProducts: number;
  totalCustomers: number;
}

interface CategoryStat {
  categoryId: number;
  name: string;
  slug: string;
  productCount: number;
  totalStock: number;
  inventoryValue: number;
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
  role: "OWNER" | "ADMIN" | "STAFF" | "CUSTOMER";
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

type AdminTab = "overview" | "products" | "categories" | "vouchers" | "orders" | "users" | "tickets" | "audit";

export default function AdminPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [catStats, setCatStats] = useState<CategoryStat[]>([]);
  const [restock, setRestock] = useState<RestockAdvice[]>([]);
  const [pricing, setPricing] = useState<PricingAdvice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [banner, setBanner] = useState("");
  const [prodQuery, setProdQuery] = useState("");
  const [prodCatFilter, setProdCatFilter] = useState<string>("");

  // Voucher form
  const [vCode, setVCode] = useState("");
  const [vTitle, setVTitle] = useState("");
  const [vTag, setVTag] = useState("SIÊU SALE");
  const [vType, setVType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [vVal, setVVal] = useState("10");
  const [vMax, setVMax] = useState("500000");
  const [vMin, setVMin] = useState("2000000");
  const [vQty, setVQty] = useState("100");

  // Product modal
  const [showProdModal, setShowProdModal] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [pName, setPName] = useState("");
  const [pSku, setPSku] = useState("");
  const [pBrand, setPBrand] = useState("");
  const [pCatId, setPCatId] = useState<number>(1);
  const [pPrice, setPPrice] = useState<string>("0");
  const [pCost, setPCost] = useState<string>("0");
  const [pStock, setPStock] = useState<string>("10");
  const [pReorder, setPReorder] = useState<string>("5");
  const [pImg, setPImg] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pHot, setPHot] = useState(false);

  // Category form
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");

  const loadAll = async () => {
    try {
      const [s, cs, r, p, prods, cats, o, u, t, v, l] = await Promise.all([
        apiFetch<DashboardSummary>("/api/admin/dashboard"),
        apiFetch<CategoryStat[]>("/api/admin/analytics/categories"),
        apiFetch<RestockAdvice[]>("/api/admin/automation/restock-advisor"),
        apiFetch<PricingAdvice[]>("/api/admin/automation/pricing-optimizer"),
        apiFetch<Product[]>("/api/admin/products"),
        apiFetch<Category[]>("/api/catalog/categories"),
        apiFetch<OrderView[]>("/api/admin/orders"),
        apiFetch<AdminUser[]>("/api/admin/users"),
        apiFetch<SupportTicket[]>("/api/staff/tickets"),
        apiFetch<VoucherItem[]>("/api/admin/vouchers"),
        apiFetch<AuditLog[]>("/api/admin/audit-logs"),
      ]);
      setSummary(s);
      setCatStats(cs);
      setRestock(r);
      setPricing(p);
      setProducts(prods);
      setCategories(cats);
      setOrders(o);
      setUsers(u);
      setTickets(t);
      setVouchers(v);
      setLogs(l);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== "OWNER" && user.role !== "ADMIN"))) {
      router.replace("/login");
      return;
    }
    if (user?.role === "OWNER" || user?.role === "ADMIN") loadAll();
  }, [user, authLoading, router]);

  const runAutomation = async (endpoint: string) => {
    const res = await apiFetch<{ summary: string }>(endpoint, { method: "POST" });
    setBanner(res.summary);
    loadAll();
  };

  const openNewProduct = () => {
    setEditingProd(null);
    setPName("");
    setPSku("GNV-" + Math.floor(1000 + Math.random() * 9000));
    setPBrand("Apple");
    setPCatId(categories[0]?.id || 1);
    setPPrice("19990000");
    setPCost("17000000");
    setPStock("15");
    setPReorder("5");
    setPImg("");
    setPDesc("");
    setPHot(false);
    setShowProdModal(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProd(p);
    setPName(p.name);
    setPSku(p.sku);
    setPBrand(p.brand);
    setPCatId(p.category?.id || 1);
    setPPrice(String(p.price));
    setPCost(String(p.costPrice ?? 0));
    setPStock(String(p.stock));
    setPReorder(String(p.reorderPoint ?? 5));
    setPImg(p.imageUrl || "");
    setPDesc(p.description || "");
    setPHot(p.hot);
    setShowProdModal(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: pName,
      sku: pSku,
      brand: pBrand,
      categoryId: Number(pCatId),
      price: Number(pPrice),
      costPrice: Number(pCost),
      stock: Number(pStock),
      reorderPoint: Number(pReorder),
      description: pDesc,
      imageUrl: pImg,
      hot: pHot,
      active: editingProd ? editingProd.active : true,
    };
    if (editingProd) {
      await apiFetch(`/api/admin/products/${editingProd.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setBanner(`Đã cập nhật sản phẩm ${pName}`);
    } else {
      await apiFetch("/api/admin/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setBanner(`Đã thêm sản phẩm ${pName}`);
    }
    setShowProdModal(false);
    loadAll();
  };

  const toggleProduct = async (id: number) => {
    await apiFetch(`/api/admin/products/${id}/toggle`, { method: "PATCH" });
    setBanner("Đã cập nhật trạng thái hiển thị sản phẩm.");
    loadAll();
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify({ name: catName, slug: catSlug, description: catDesc }),
    });
    setCatName("");
    setCatSlug("");
    setCatDesc("");
    setBanner("Đã thêm danh mục mới.");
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

  const filteredProducts = products.filter((p) => {
    const matchCat = !prodCatFilter || String(p.category?.id) === prodCatFilter;
    const q = prodQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (authLoading || !summary || !user) {
    return <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-300">Đang tải hệ thống quản trị...</div>;
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview", label: "Tổng quan & Tự động hóa", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "products", label: "Sản phẩm & Kho", icon: <Package className="h-4 w-4" />, badge: summary.totalProducts },
    { id: "categories", label: "Danh mục ngành hàng", icon: <FolderTree className="h-4 w-4" />, badge: categories.length },
    { id: "vouchers", label: "Sự kiện & Voucher", icon: <Ticket className="h-4 w-4" />, badge: vouchers.length },
    { id: "orders", label: "Đơn hàng & Risk", icon: <ShoppingCart className="h-4 w-4" />, badge: summary.pendingOrders },
    { id: "users", label: "Nhân sự & Phân quyền", icon: <Users className="h-4 w-4" />, badge: users.length },
    { id: "tickets", label: "Ticket CSKH", icon: <Headset className="h-4 w-4" />, badge: tickets.length },
    { id: "audit", label: "Nhật ký bảo mật", icon: <ShieldAlert className="h-4 w-4" /> },
  ];

  const maxCatValue = Math.max(...catStats.map((c) => Number(c.inventoryValue)), 1);

  return (
    <div className="flex min-h-screen bg-zinc-950 text-sm text-zinc-100">
      {/* Left Fixed Enterprise Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col justify-between border-r border-zinc-800 bg-zinc-950 p-5 lg:flex">
        <div className="space-y-6">
          <div className="px-2">
            <GinovaLogo size={32} />
            <span className={`mt-2.5 inline-block rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
              user.role === "OWNER" ? "bg-amber-500/20 text-amber-300" : "bg-sky-500/15 text-sky-300"
            }`}>
              {user.role === "OWNER" ? "Owner Supreme Console" : "Admin Command Center"}
            </span>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${
                  tab === item.id
                    ? "bg-sky-500 text-zinc-950 font-semibold"
                    : "text-zinc-200 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <span className="whitespace-nowrap inline-flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      tab === item.id ? "bg-zinc-950/20 text-zinc-950" : "bg-zinc-800 text-zinc-300"
                    }`}
                  >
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

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-zinc-800 bg-zinc-950/90 px-6 backdrop-blur">
          <h1 className="text-base font-bold text-white">
            {navItems.find((n) => n.id === tab)?.label}
          </h1>
          <div className="flex items-center gap-2 lg:hidden">
            <select
              value={tab}
              onChange={(e) => setTab(e.target.value as AdminTab)}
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
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-200">
              <span>{banner}</span>
              <button onClick={() => setBanner("")} className="text-emerald-300 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Tổng doanh thu</span>
                    <TrendingUp className="h-4 w-4 text-sky-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-white">{formatVND(summary.totalRevenue)}</p>
                  <p className="mt-1 text-xs text-emerald-300">Lợi nhuận ước tính: {formatVND(summary.estimatedProfit)}</p>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Đơn chờ duyệt</span>
                    <Zap className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-white">
                    {summary.pendingOrders} / {summary.totalOrders}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">Duyệt tự động đơn rủi ro thấp</p>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Sản phẩm sắp hết</span>
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-white">{summary.lowStockProducts} mã</p>
                  <p className="mt-1 text-xs text-zinc-400">Trên tổng {summary.totalProducts} sản phẩm</p>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Đơn rủi ro cao</span>
                    <ShieldAlert className="h-4 w-4 text-red-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-white">{summary.highRiskOrders}</p>
                  <p className="mt-1 text-xs text-zinc-400">Khách hàng: {summary.totalCustomers}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400">Tự động hóa vận hành:</span>
                <button
                  onClick={() => runAutomation("/api/admin/automation/auto-triage-orders")}
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-sky-400"
                >
                  <Zap className="h-3.5 w-3.5" /> Tự động duyệt đơn an toàn
                </button>
                <button
                  onClick={() => runAutomation("/api/admin/automation/auto-restock")}
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-sky-500"
                >
                  <PackagePlus className="h-3.5 w-3.5 text-emerald-400" /> Tự động nhập bù hàng sắp hết
                </button>
                <button
                  onClick={() => runAutomation("/api/admin/automation/apply-smart-clearance")}
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-indigo-500"
                >
                  <TrendingUp className="h-3.5 w-3.5 text-indigo-400" /> Tối ưu giá kích cầu tồn kho cao
                </button>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h2 className="mb-4 text-sm font-bold text-white">Giá trị tồn kho theo 7 ngành hàng</h2>
                <div className="space-y-3">
                  {catStats.map((c) => {
                    const pct = Math.max(4, Math.round((Number(c.inventoryValue) / maxCatValue) * 100));
                    return (
                      <div key={c.categoryId} className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="font-medium text-zinc-200">
                            {c.name} <span className="text-zinc-400">({c.productCount} mẫu · {c.totalStock} máy)</span>
                          </span>
                          <span className="font-semibold tabular-nums text-sky-300">{formatVND(c.inventoryValue)}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                          <div className="h-full rounded-full bg-sky-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
                  <div className="border-b border-zinc-800 px-4 py-3 text-sm font-semibold text-white">
                    Dự báo nhập kho thông minh
                  </div>
                  <div className="max-h-[340px] overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-950 text-zinc-400">
                        <tr>
                          <th className="whitespace-nowrap p-3">Sản phẩm</th>
                          <th className="whitespace-nowrap p-3">Kho</th>
                          <th className="whitespace-nowrap p-3">Mức độ</th>
                          <th className="whitespace-nowrap p-3">Đề xuất</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {restock.slice(0, 15).map((r) => (
                          <tr key={r.productId}>
                            <td className="p-3 font-medium text-zinc-200">{r.name}</td>
                            <td className="p-3">{r.currentStock}</td>
                            <td className="p-3">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  r.urgency === "CRITICAL"
                                    ? "bg-red-500/20 text-red-300"
                                    : r.urgency === "LOW"
                                    ? "bg-amber-500/20 text-amber-300"
                                    : "bg-emerald-500/15 text-emerald-300"
                                }`}
                              >
                                {r.urgency}
                              </span>
                            </td>
                            <td className="p-3 font-semibold text-sky-400">
                              {r.suggestedRestockQty > 0 ? `+${r.suggestedRestockQty}` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
                  <div className="border-b border-zinc-800 px-4 py-3 text-sm font-semibold text-white">
                    Tối ưu giá kích cầu ({pricing.length} đề xuất)
                  </div>
                  <div className="max-h-[340px] space-y-2.5 overflow-y-auto p-4">
                    {pricing.slice(0, 12).map((p) => (
                      <div key={p.productId} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs">
                        <div className="flex justify-between gap-2 font-semibold text-white">
                          <span className="truncate">{p.name}</span>
                          <span className="shrink-0 text-sky-400">
                            {formatVND(p.currentPrice)} → {formatVND(p.suggestedPromoPrice)}
                          </span>
                        </div>
                        <p className="mt-1 text-zinc-400">{p.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[220px] max-w-sm">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      value={prodQuery}
                      onChange={(e) => setProdQuery(e.target.value)}
                      placeholder="Tìm tên máy, SKU, hãng..."
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-sky-500"
                    />
                  </div>
                  <select
                    value={prodCatFilter}
                    onChange={(e) => setProdCatFilter(e.target.value)}
                    className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200"
                  >
                    <option value="">Tất cả ngành hàng</option>
                    {categories.map((c) => (
                      <option key={c.id} value={String(c.id)}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={openNewProduct}
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-sky-400"
                >
                  <Plus className="h-4 w-4" /> Thêm sản phẩm mới
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-300">
                    <tr>
                      <th className="whitespace-nowrap p-3">Sản phẩm</th>
                      <th className="whitespace-nowrap p-3">Ngành hàng</th>
                      <th className="whitespace-nowrap p-3">Giá bán</th>
                      <th className="whitespace-nowrap p-3">Kho</th>
                      <th className="whitespace-nowrap p-3">Trạng thái</th>
                      <th className="whitespace-nowrap p-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                    {filteredProducts.slice(0, 60).map((p) => (
                      <tr key={p.id}>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <img src={p.imageUrl || ""} alt={p.name} referrerPolicy="no-referrer" className="h-10 w-10 rounded-lg bg-white object-contain p-1" />
                            <div>
                              <p className="font-semibold text-white">{p.name}</p>
                              <p className="text-[11px] text-zinc-400">{p.sku} · {p.brand}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-zinc-300">{p.category?.name || "—"}</td>
                        <td className="p-3 font-semibold tabular-nums text-rose-400">{formatVND(p.price)}</td>
                        <td className="p-3">{p.stock}</td>
                        <td className="p-3">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.active ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-800 text-zinc-400"}`}>
                            {p.active ? "Đang bán" : "Đã ẩn"}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => openEditProduct(p)} className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-200 hover:border-sky-500">
                              <Pencil className="h-3 w-3" /> Sửa
                            </button>
                            <button onClick={() => toggleProduct(p.id)} className="whitespace-nowrap inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-zinc-300 hover:border-amber-500">
                              {p.active ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                              {p.active ? "Ẩn" : "Hiện"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-zinc-400">Hiển thị tối đa 60 kết quả đầu ({filteredProducts.length} sản phẩm khớp bộ lọc).</p>
            </div>
          )}

          {tab === "categories" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="overflow-x-auto rounded-2xl border border-zinc-800 lg:col-span-2">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-300">
                    <tr>
                      <th className="whitespace-nowrap p-3">Ngành hàng</th>
                      <th className="whitespace-nowrap p-3">Slug</th>
                      <th className="whitespace-nowrap p-3">Số mẫu</th>
                      <th className="whitespace-nowrap p-3">Tổng tồn kho</th>
                      <th className="whitespace-nowrap p-3">Giá trị kho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                    {catStats.map((c) => (
                      <tr key={c.categoryId}>
                        <td className="p-3 font-semibold text-white">{c.name}</td>
                        <td className="p-3 font-mono text-zinc-400">{c.slug}</td>
                        <td className="p-3">{c.productCount}</td>
                        <td className="p-3">{c.totalStock}</td>
                        <td className="p-3 font-semibold text-sky-400">{formatVND(c.inventoryValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form onSubmit={createCategory} className="h-fit space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-xs">
                <h3 className="text-sm font-bold text-white">Thêm danh mục mới</h3>
                <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Tên danh mục" className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-sky-500" />
                <input required value={catSlug} onChange={(e) => setCatSlug(e.target.value)} placeholder="Slug URL" className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-sky-500" />
                <input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Mô tả ngắn" className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-sky-500" />
                <button type="submit" className="w-full rounded-xl bg-sky-500 py-2 font-semibold text-zinc-950 hover:bg-sky-400">
                  Thêm danh mục
                </button>
              </form>
            </div>
          )}

          {tab === "vouchers" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/5 p-4">
                <div>
                  <h2 className="text-sm font-bold text-white">Quản lý Sự kiện Săn Voucher (Shopee-style)</h2>
                  <p className="text-xs text-zinc-300">Tạo mã giảm giá theo sự kiện hoặc phát hành tự động Flash Hunt 24H.</p>
                </div>
                <button
                  onClick={async () => {
                    const v = await apiFetch<VoucherItem>("/api/admin/vouchers/auto-flash-event", { method: "POST" });
                    setBanner(`Đã phát hành sự kiện Flash Voucher ${v.code}`);
                    loadAll();
                  }}
                  className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                >
                  <Zap className="h-3.5 w-3.5" /> Tự động tạo Flash Event 24H
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-3 lg:col-span-2">
                  {vouchers.map((v) => {
                    const pct = Math.min(100, Math.round((v.claimedCount / v.totalQuantity) * 100));
                    return (
                      <div key={v.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono font-bold text-rose-300">{v.code}</span>
                            <span className="rounded bg-zinc-800 px-2 py-0.5 text-zinc-200">{v.eventTag}</span>
                          </div>
                          <p className="text-sm font-bold text-white">{v.title}</p>
                          <p className="text-zinc-300">Đã săn: {v.claimedCount}/{v.totalQuantity} ({pct}%) · Đã dùng: {v.usedCount}</p>
                        </div>
                        <button
                          onClick={async () => {
                            await apiFetch(`/api/admin/vouchers/${v.id}/toggle`, { method: "PATCH" });
                            loadAll();
                          }}
                          className={`rounded-xl px-3.5 py-2 font-semibold ${
                            v.active ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {v.active ? "Đang bật" : "Đã tắt"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch("/api/admin/vouchers", {
                      method: "POST",
                      body: JSON.stringify({
                        code: vCode,
                        title: vTitle,
                        description: `Sự kiện ${vTag}`,
                        eventTag: vTag,
                        discountType: vType,
                        discountValue: Number(vVal),
                        maxDiscount: Number(vMax),
                        minOrderAmount: Number(vMin),
                        totalQuantity: Number(vQty),
                        validDays: 14,
                      }),
                    });
                    setVCode("");
                    setVTitle("");
                    setBanner("Đã tạo sự kiện voucher mới.");
                    loadAll();
                  }}
                  className="h-fit space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-xs"
                >
                  <h3 className="text-sm font-bold text-white">Tạo Voucher Sự kiện</h3>
                  <input required value={vCode} onChange={(e) => setVCode(e.target.value.toUpperCase())} placeholder="Mã (VD: TET2027)" className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white" />
                  <input required value={vTitle} onChange={(e) => setVTitle(e.target.value)} placeholder="Tiêu đề" className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white" />
                  <input required value={vTag} onChange={(e) => setVTag(e.target.value)} placeholder="Tên sự kiện" className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white" />
                  <select value={vType} onChange={(e) => setVType(e.target.value as "PERCENT" | "FIXED")} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white">
                    <option value="PERCENT">Giảm theo %</option>
                    <option value="FIXED">Giảm tiền cố định</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input required type="number" value={vVal} onChange={(e) => setVVal(e.target.value)} placeholder="Giá trị" className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white" />
                    <input required type="number" value={vMax} onChange={(e) => setVMax(e.target.value)} placeholder="Tối đa" className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white" />
                    <input required type="number" value={vMin} onChange={(e) => setVMin(e.target.value)} placeholder="Đơn tối thiểu" className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white" />
                    <input required type="number" value={vQty} onChange={(e) => setVQty(e.target.value)} placeholder="Số lượng" className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-white" />
                  </div>
                  <button type="submit" className="w-full rounded-xl bg-sky-500 py-2.5 font-semibold text-zinc-950 hover:bg-sky-400">
                    Phát hành Voucher
                  </button>
                </form>
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="overflow-x-auto rounded-2xl border border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-zinc-300">
                  <tr>
                    <th className="whitespace-nowrap p-3">Mã đơn</th>
                    <th className="whitespace-nowrap p-3">Người nhận</th>
                    <th className="whitespace-nowrap p-3">Tổng tiền</th>
                    <th className="whitespace-nowrap p-3">Risk Score</th>
                    <th className="whitespace-nowrap p-3">Trạng thái</th>
                    <th className="whitespace-nowrap p-3">Điều chỉnh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-3 font-mono font-semibold text-sky-400">{o.orderCode}</td>
                      <td className="p-3 text-white">{o.receiverName} ({o.receiverPhone})</td>
                      <td className="p-3 font-semibold text-white">{formatVND(o.totalAmount)}</td>
                      <td className="p-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${o.riskScore >= 35 ? "bg-red-500/20 text-red-300" : "bg-emerald-500/15 text-emerald-300"}`}>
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
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-zinc-200">
                  <tr>
                    <th className="whitespace-nowrap p-3.5">ID</th>
                    <th className="whitespace-nowrap p-3.5">Họ tên</th>
                    <th className="whitespace-nowrap p-3.5">Email</th>
                    <th className="whitespace-nowrap p-3.5">Vai trò</th>
                    <th className="whitespace-nowrap p-3.5">Trạng thái khóa</th>
                    <th className="whitespace-nowrap p-3.5">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                  {users.map((u) => {
                    const isProtectedForAdmin = user.role !== "OWNER" && (u.role === "OWNER" || u.role === "ADMIN");
                    return (
                      <tr key={u.id}>
                        <td className="p-3.5 text-zinc-400">#{u.id}</td>
                        <td className="p-3.5 font-medium text-white">{u.fullName}</td>
                        <td className="p-3.5 text-zinc-200">{u.email}</td>
                        <td className="p-3.5">
                          {isProtectedForAdmin ? (
                            <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
                              {u.role} (Chỉ OWNER chỉnh)
                            </span>
                          ) : (
                            <select
                              value={u.role}
                              onChange={async (e) => {
                                try {
                                  await updateUser(u.id, e.target.value, false);
                                } catch (err: unknown) {
                                  setBanner(err instanceof Error ? err.message : "Không có quyền thay đổi vai trò này.");
                                }
                              }}
                              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-sky-300"
                            >
                              <option value="CUSTOMER">CUSTOMER</option>
                              <option value="STAFF">STAFF</option>
                              {user.role === "OWNER" && <option value="ADMIN">ADMIN</option>}
                              {user.role === "OWNER" && <option value="OWNER">OWNER</option>}
                            </select>
                          )}
                        </td>
                        <td className="p-3.5">
                          {u.locked ? (
                            <span className="text-red-400">Đang bị khóa ({u.failedLoginAttempts} lần sai)</span>
                          ) : (
                            <span className="text-emerald-300">Bình thường</span>
                          )}
                        </td>
                        <td className="p-3.5">
                          {(u.locked || u.failedLoginAttempts > 0) && (
                            <button
                              onClick={() => updateUser(u.id, u.role, true)}
                              className="whitespace-nowrap rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/30"
                            >
                              Mở khóa
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === "tickets" && (
            <div className="space-y-3">
              {tickets.length === 0 ? (
                <p className="text-xs text-zinc-400">Chưa có yêu cầu hỗ trợ nào.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold text-sky-400">{t.ticketCode} · {t.subject}</span>
                      <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-zinc-200">{t.status}</span>
                    </div>
                    <p className="mt-1.5 text-zinc-200">{t.message}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "audit" && (
            <div className="overflow-x-auto rounded-2xl border border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-zinc-300">
                  <tr>
                    <th className="whitespace-nowrap p-3">Thời gian</th>
                    <th className="whitespace-nowrap p-3">Role</th>
                    <th className="whitespace-nowrap p-3">Hành động</th>
                    <th className="whitespace-nowrap p-3">Đối tượng</th>
                    <th className="whitespace-nowrap p-3">Chi tiết</th>
                    <th className="whitespace-nowrap p-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3 text-zinc-400">{new Date(l.createdAt).toLocaleString("vi-VN")}</td>
                      <td className="p-3 text-sky-400">{l.actorRole}</td>
                      <td className="p-3 font-mono text-white">{l.action}</td>
                      <td className="p-3 text-zinc-300">{l.targetType} #{l.targetId}</td>
                      <td className="p-3 text-zinc-300">{l.details}</td>
                      <td className="p-3 text-zinc-400">{l.ipAddress}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Add/Edit Product Modal */}
      {showProdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form onSubmit={saveProduct} className="w-full max-w-xl space-y-3 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{editingProd ? "Cập nhật sản phẩm" : "Thêm sản phẩm mới"}</h3>
              <button type="button" onClick={() => setShowProdModal(false)} className="text-zinc-400 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Tên sản phẩm" className="col-span-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <input required value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="Mã SKU" className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <input required value={pBrand} onChange={(e) => setPBrand(e.target.value)} placeholder="Hãng" className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <select value={pCatId} onChange={(e) => setPCatId(Number(e.target.value))} className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input value={pImg} onChange={(e) => setPImg(e.target.value)} placeholder="URL ảnh" className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <input required type="number" value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Giá bán" className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <input required type="number" value={pCost} onChange={(e) => setPCost(e.target.value)} placeholder="Giá vốn" className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <input required type="number" value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder="Tồn kho" className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <input required type="number" value={pReorder} onChange={(e) => setPReorder(e.target.value)} placeholder="Ngưỡng nhập bù" className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
              <textarea rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Mô tả" className="col-span-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-white" />
            </div>
            <label className="whitespace-nowrap inline-flex items-center gap-2 text-zinc-300">
              <input type="checkbox" checked={pHot} onChange={(e) => setPHot(e.target.checked)} className="accent-sky-500" /> Đánh dấu Hot / Sale
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowProdModal(false)} className="rounded-xl border border-zinc-800 px-4 py-2 text-zinc-300">Hủy</button>
              <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2 font-semibold text-zinc-950 hover:bg-sky-400">Lưu sản phẩm</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
