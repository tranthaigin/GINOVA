"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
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
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Sliders,
  CheckCircle2,
  UserCheck,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import {
  Category,
  CustomerFeedbackItem,
  FlashSaleCampaignItem,
  FlashSalePolicy,
  GameWheelConfig,
  OrderView,
  PageResult,
  Product,
  StaffAttendanceItem,
  StaffPayrollItem,
  SupportTicket,
} from "@/types";
import { VoucherItem } from "@/app/vouchers/page";
import { useAuth } from "@/context/AuthContext";
import { GinovaLogo } from "@/components/GinovaLogo";
import { NotificationBell } from "@/components/NotificationBell";
import { OpsChatPanel } from "@/components/OpsChatPanel";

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

interface PayrollRateConfig {
  preset: string;
  baseMonthly: number;
  hourlyBonus: number;
  ticketBonus: number;
  orderBonus: number;
  taxPercent: number;
  targetHours: number;
}

interface AdminHrOverview {
  monthKey: string;
  staffMembers: { id: number; fullName: string; email: string; role: string; workingToday: boolean }[];
  recentAttendances: StaffAttendanceItem[];
  payrolls: StaffPayrollItem[];
  rateConfig: PayrollRateConfig;
}

type AdminTab = "overview" | "hr" | "vouchers" | "orders" | "chat" | "products" | "audit";

export default function AdminPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [opsSubTab, setOpsSubTab] = useState<"orders" | "feedbacks" | "tickets">("orders");
  const [catalogSubTab, setCatalogSubTab] = useState<"products" | "categories">("products");

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [catStats, setCatStats] = useState<CategoryStat[]>([]);
  const [restock, setRestock] = useState<RestockAdvice[]>([]);
  const [pricing, setPricing] = useState<PricingAdvice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [feedbacks, setFeedbacks] = useState<CustomerFeedbackItem[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [hr, setHr] = useState<AdminHrOverview | null>(null);
  const [rateCfg, setRateCfg] = useState<PayrollRateConfig | null>(null);
  const [gameCfg, setGameCfg] = useState<GameWheelConfig | null>(null);
  const [flashPolicy, setFlashPolicy] = useState<FlashSalePolicy | null>(null);
  const [flashCampaigns, setFlashCampaigns] = useState<FlashSaleCampaignItem[]>([]);

  const [banner, setBanner] = useState("");
  const [err, setErr] = useState("");
  const [prodQuery, setProdQuery] = useState("");
  const [prodCatFilter, setProdCatFilter] = useState<string>("");
  const [prodPage, setProdPage] = useState(0);
  const [prodMeta, setProdMeta] = useState({ totalElements: 0, totalPages: 1, hasNext: false });

  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const t = new URLSearchParams(window.location.search).get("tab") as AdminTab | null;
      if (t) setTab(t);
    }
  }, []);

  const loadProductsPage = async (pageNum: number, query = prodQuery, catId = prodCatFilter) => {
    const params = new URLSearchParams();
    params.set("page", String(pageNum));
    params.set("size", "20");
    if (query.trim()) params.set("q", query.trim());
    if (catId) params.set("categoryId", catId);
    const res = await apiFetch<PageResult<Product>>(`/api/admin/products?${params.toString()}`);
    setProducts(res.items || []);
    setProdMeta({
      totalElements: res.totalElements ?? 0,
      totalPages: Math.max(1, res.totalPages ?? 1),
      hasNext: Boolean(res.hasNext),
    });
  };

  const loadAll = async () => {
    try {
      const [s, cs, r, p, prodsPage, cats, o, u, t, fb, v, l, hrData, gCfg, fsData] = await Promise.all([
        apiFetch<DashboardSummary>("/api/admin/dashboard"),
        apiFetch<CategoryStat[]>("/api/admin/analytics/categories"),
        apiFetch<RestockAdvice[]>("/api/admin/automation/restock-advisor"),
        apiFetch<PricingAdvice[]>("/api/admin/automation/pricing-optimizer"),
        apiFetch<PageResult<Product>>(`/api/admin/products?page=${prodPage}&size=20`),
        apiFetch<Category[]>("/api/catalog/categories"),
        apiFetch<OrderView[]>("/api/admin/orders"),
        apiFetch<AdminUser[]>("/api/admin/users"),
        apiFetch<SupportTicket[]>("/api/staff/tickets"),
        apiFetch<CustomerFeedbackItem[]>("/api/staff/feedbacks").catch(() => []),
        apiFetch<VoucherItem[]>("/api/admin/vouchers"),
        apiFetch<AuditLog[]>("/api/admin/audit-logs"),
        apiFetch<AdminHrOverview>("/api/admin/hr/overview").catch(() => null),
        apiFetch<GameWheelConfig>("/api/admin/game/config").catch(() => null),
        apiFetch<{ policy: FlashSalePolicy; campaigns: FlashSaleCampaignItem[] }>("/api/admin/flash-sales/schedule").catch(() => null),
      ]);
      setSummary(s);
      setCatStats(cs);
      setRestock(r);
      setPricing(p);
      setProducts(prodsPage.items || []);
      setProdMeta({
        totalElements: prodsPage.totalElements ?? 0,
        totalPages: Math.max(1, prodsPage.totalPages ?? 1),
        hasNext: Boolean(prodsPage.hasNext),
      });
      setCategories(cats);
      setOrders(o);
      setUsers(u);
      setTickets(t);
      setFeedbacks(fb);
      setVouchers(v);
      setLogs(l);
      if (hrData) {
        setHr(hrData);
        setRateCfg(hrData.rateConfig);
      }
      if (gCfg) setGameCfg(gCfg);
      if (fsData) {
        setFlashPolicy(fsData.policy);
        setFlashCampaigns(fsData.campaigns || []);
      }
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

  useEffect(() => {
    if (!user || (user.role !== "OWNER" && user.role !== "ADMIN")) return;
    const timer = setTimeout(() => {
      loadProductsPage(prodPage, prodQuery, prodCatFilter).catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [prodPage, prodQuery, prodCatFilter, user]);

  const runAutomation = async (endpoint: string, fallbackMsg?: string) => {
    setErr("");
    try {
      const res = await apiFetch<{ summary?: string }>(endpoint, { method: "POST" });
      setBanner(res.summary || fallbackMsg || "Đã thực thi thành công.");
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Thao tác thất bại.");
    }
  };

  const applyPayrollPreset = (preset: "LEAN" | "STANDARD" | "GENEROUS") => {
    if (preset === "LEAN") {
      setRateCfg({ preset, baseMonthly: 7500000, hourlyBonus: 40000, ticketBonus: 20000, orderBonus: 12000, taxPercent: 5, targetHours: 160 });
    } else if (preset === "GENEROUS") {
      setRateCfg({ preset, baseMonthly: 11500000, hourlyBonus: 75000, ticketBonus: 50000, orderBonus: 30000, taxPercent: 5, targetHours: 150 });
    } else {
      setRateCfg({ preset: "STANDARD", baseMonthly: 9000000, hourlyBonus: 55000, ticketBonus: 35000, orderBonus: 20000, taxPercent: 5, targetHours: 160 });
    }
  };

  const saveAndGeneratePayroll = async () => {
    if (!rateCfg) return;
    setErr("");
    await apiFetch("/api/admin/hr/payroll-config", {
      method: "PUT",
      body: JSON.stringify(rateCfg),
    });
    await apiFetch(`/api/admin/hr/payrolls/auto-generate?monthKey=${encodeURIComponent(hr?.monthKey || "")}`, {
      method: "POST",
    });
    setBanner("Đã cập nhật tỷ lệ & chốt bảng lương tháng cho toàn bộ Staff.");
    loadAll();
  };

  const applyGamePreset = (preset: "NORMAL" | "BALANCED" | "MEGA_SALE") => {
    if (!gameCfg) return;
    const realWeights =
      preset === "NORMAL" ? [1, 4, 10, 15, 15, 55] : preset === "MEGA_SALE" ? [10, 20, 25, 20, 15, 10] : [5, 15, 20, 25, 20, 15];
    const displayWeights =
      preset === "NORMAL" ? [10, 15, 20, 25, 20, 10] : preset === "MEGA_SALE" ? [20, 25, 25, 15, 10, 5] : [15, 20, 25, 20, 15, 5];
    setGameCfg({
      ...gameCfg,
      preset,
      dailyFreeSpins: preset === "MEGA_SALE" ? 5 : preset === "NORMAL" ? 2 : 3,
      slots: gameCfg.slots.map((s, idx) => ({
        ...s,
        weight: realWeights[idx] ?? s.weight,
        displayWeight: displayWeights[idx] ?? s.displayWeight ?? 15,
      })),
    });
  };

  const adjustRealWeight = (idx: number, newWeight: number) => {
    if (!gameCfg) return;
    const clamped = Math.max(0, Math.min(85, newWeight));
    const slots = [...gameCfg.slots];
    slots[idx] = { ...slots[idx], weight: clamped };
    const luckIdx = slots.length - 1;
    if (idx !== luckIdx) {
      const othersSum = slots.reduce((sum, s, i) => (i === luckIdx ? sum : sum + s.weight), 0);
      slots[luckIdx] = { ...slots[luckIdx], weight: Math.max(0, 100 - othersSum) };
    }
    setGameCfg({ ...gameCfg, preset: "CUSTOM", slots });
  };

  const adjustDisplayWeight = (idx: number, newWeight: number) => {
    if (!gameCfg) return;
    const clamped = Math.max(0, Math.min(100, newWeight));
    const slots = [...gameCfg.slots];
    slots[idx] = { ...slots[idx], displayWeight: clamped };
    setGameCfg({ ...gameCfg, slots });
  };

  const normalizeWheelTo100 = () => {
    if (!gameCfg) return;
    const total = gameCfg.slots.reduce((s, x) => s + x.weight, 0) || 1;
    const slots = gameCfg.slots.map((s) => ({ ...s, weight: Math.round((s.weight / total) * 100) }));
    const diff = 100 - slots.reduce((s, x) => s + x.weight, 0);
    slots[slots.length - 1].weight = Math.max(0, slots[slots.length - 1].weight + diff);
    setGameCfg({ ...gameCfg, slots });
  };

  const saveGameConfig = async () => {
    if (!gameCfg) return;
    setErr("");
    try {
      await apiFetch("/api/admin/game/config", {
        method: "PUT",
        body: JSON.stringify(gameCfg),
      });
      setBanner("Đã lưu tỷ lệ trúng thật & tỷ lệ hiển thị cho khách hàng!");
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Tổng tỷ lệ trúng thật các ô phải đúng 100%.");
    }
  };

  const toggleProduct = async (id: number) => {
    await apiFetch(`/api/admin/products/${id}/toggle`, { method: "PATCH" });
    setBanner("Đã cập nhật trạng thái hiển thị sản phẩm.");
    loadProductsPage(prodPage, prodQuery, prodCatFilter).catch(() => {});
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

  if (authLoading || !summary || !user) {
    return <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-base text-zinc-200">Đang tải hệ thống quản trị...</div>;
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview", label: "Tổng quan", icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    { id: "hr", label: "Nhân sự & Lương", icon: <UserCheck className="h-4 w-4 shrink-0" />, badge: users.length },
    { id: "vouchers", label: "Voucher & Game", icon: <Sliders className="h-4 w-4 shrink-0" />, badge: vouchers.length },
    { id: "orders", label: "Đơn hàng & CSKH", icon: <ShoppingCart className="h-4 w-4 shrink-0" />, badge: summary.pendingOrders + feedbacks.filter((f) => f.status === "NEW").length },
    { id: "chat", label: "Chat nội bộ", icon: <MessageSquare className="h-4 w-4 shrink-0" /> },
    { id: "products", label: "Kho sản phẩm", icon: <Package className="h-4 w-4 shrink-0" />, badge: summary.totalProducts },
    { id: "audit", label: "Nhật ký bảo mật", icon: <ShieldAlert className="h-4 w-4 shrink-0" /> },
  ];

  const maxCatValue = Math.max(...catStats.map((c) => Number(c.inventoryValue)), 1);
  const wheelSum = gameCfg ? gameCfg.slots.reduce((s, x) => s + x.weight, 0) : 100;

  return (
    <div className="flex min-h-screen w-full bg-zinc-950 text-[15px] text-zinc-100">
      {/* Left Fixed Enterprise Sidebar */}
      <aside className="hidden w-[290px] shrink-0 flex-col justify-between border-r border-zinc-800 bg-zinc-950 p-5 lg:flex">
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
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-3 text-left text-[15px] font-medium transition ${
                  tab === item.id
                    ? "bg-sky-500 font-bold text-zinc-950 shadow-lg shadow-sky-500/20"
                    : "text-zinc-200 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${
                      tab === item.id ? "bg-zinc-950/20 text-zinc-950" : "bg-zinc-800 text-zinc-200"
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
            <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
            <p className="truncate text-xs text-zinc-400">{user.email}</p>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 text-sm font-semibold text-zinc-200 hover:border-rose-500/50 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Executive Workspace - Full Width */}
      <div className="min-w-0 flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-950/90 px-6 py-4 backdrop-blur lg:px-8">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold text-white sm:text-2xl">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="truncate text-xs text-zinc-400">
              {summary.totalProducts} sản phẩm · {summary.totalOrders} đơn hàng · {summary.totalCustomers} khách hàng
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className={`hidden sm:inline-block rounded-xl px-3.5 py-2 text-xs font-bold ${
              user.role === "OWNER" ? "bg-amber-500/20 text-amber-300" : "bg-sky-500/20 text-sky-300"
            }`}>
              Quyền: {user.role}
            </span>
            <NotificationBell onNavigate={(url) => {
              const t = new URL("http://localhost" + url).searchParams.get("tab") as AdminTab | null;
              if (t) setTab(t);
            }} />
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="flex gap-2 overflow-x-auto border-b border-zinc-800 px-4 py-3 lg:hidden">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === item.id ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="w-full space-y-8 px-6 py-6 lg:px-8">
          {banner && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3 text-sm font-medium text-emerald-200">
              <span>{banner}</span>
              <button onClick={() => setBanner("")} className="text-emerald-300 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {err && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-5 py-3 text-sm text-rose-200">
              {err}
            </div>
          )}

          {/* TAB 1: OVERVIEW - FULL WIDTH CLEAN FLAT BANDS */}
          {tab === "overview" && (
            <div className="space-y-8">
              {/* Top KPI Metrics Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Doanh thu thực</span>
                    <TrendingUp className="h-5 w-5 text-sky-400" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-white">{formatVND(summary.totalRevenue)}</p>
                  <p className="mt-1 text-sm text-emerald-400">Lợi nhuận: {formatVND(summary.estimatedProfit)}</p>
                </div>
                <div className="rounded-2xl bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Đơn chờ duyệt</span>
                    <Zap className="h-5 w-5 text-amber-400" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-white">{summary.pendingOrders} / {summary.totalOrders}</p>
                  <p className="mt-1 text-sm text-zinc-400">Đơn đang chờ xử lý</p>
                </div>
                <div className="rounded-2xl bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-amber-300">
                    <span>Tồn kho thấp</span>
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-white">{summary.lowStockProducts} mã</p>
                  <p className="mt-1 text-sm text-zinc-400">Trên tổng {summary.totalProducts} sản phẩm</p>
                </div>
                <div className="rounded-2xl bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-rose-300">
                    <span>Đơn rủi ro cao</span>
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-white">{summary.highRiskOrders}</p>
                  <p className="mt-1 text-sm text-zinc-400">{summary.totalCustomers} khách hàng</p>
                </div>
              </div>

              {/* Sleek Operational Action Toolbar (no dev meta-copy) */}
              <div className="flex flex-wrap items-center gap-3 border-y border-zinc-800/80 py-4">
                <span className="mr-1 text-sm font-bold uppercase tracking-wider text-zinc-400">Tác vụ nhanh:</span>
                <button
                  onClick={() => runAutomation("/api/admin/automation/auto-triage-orders")}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/25"
                >
                  <Zap className="h-4 w-4" /> Duyệt đơn an toàn
                </button>
                <button
                  onClick={() => runAutomation("/api/admin/automation/auto-restock")}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                >
                  <PackagePlus className="h-4 w-4" /> Nhập bù tồn kho
                </button>
                <button
                  onClick={() => runAutomation("/api/admin/automation/apply-smart-clearance")}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/25"
                >
                  <TrendingUp className="h-4 w-4" /> Kích cầu tồn cao
                </button>
                <button
                  onClick={() => runAutomation("/api/admin/automation/auto-assign-tickets", "Đã phân bổ Ticket cho Staff trực ca.")}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-500/15 px-4 py-2.5 text-sm font-semibold text-indigo-300 transition hover:bg-indigo-500/25"
                >
                  <Users className="h-4 w-4" /> Phân bổ Ticket
                </button>
                <button
                  onClick={() => runAutomation("/api/admin/vouchers/auto-flash-event", "Đã phát hành Flash Voucher 24H!")}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/25"
                >
                  <Ticket className="h-4 w-4" /> Phát hành Flash Voucher
                </button>
                <button
                  onClick={saveAndGeneratePayroll}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-500/15 px-4 py-2.5 text-sm font-semibold text-violet-300 transition hover:bg-violet-500/25"
                >
                  <CheckCircle2 className="h-4 w-4" /> Chốt lương tháng
                </button>
              </div>

              {/* Full-width Category Distribution */}
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-white">Phân bổ giá trị kho theo 7 ngành hàng</h2>
                <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
                  {catStats.map((c) => {
                    const pct = Math.max(4, Math.round((Number(c.inventoryValue) / maxCatValue) * 100));
                    return (
                      <div key={c.categoryId}>
                        <div className="mb-1.5 flex justify-between text-sm">
                          <span className="font-semibold text-white">
                            {c.name} <span className="text-zinc-400">({c.productCount} mẫu · {c.totalStock} máy)</span>
                          </span>
                          <span className="font-bold text-sky-400">{formatVND(c.inventoryValue)}</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-zinc-800">
                          <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Restock & Pricing Grid */}
              <div className="grid grid-cols-1 gap-8 border-t border-zinc-800 pt-6 lg:grid-cols-2">
                <div>
                  <h2 className="mb-4 text-lg font-bold text-white">Cảnh báo tồn kho cần nhập</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-zinc-800 text-zinc-400">
                        <tr>
                          <th className="py-2.5">Sản phẩm</th>
                          <th className="py-2.5">Kho</th>
                          <th className="py-2.5">Mức độ</th>
                          <th className="py-2.5">Đề xuất</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/70">
                        {restock.slice(0, 8).map((r) => (
                          <tr key={r.productId}>
                            <td className="py-2.5 pr-3 font-medium text-white">{r.name}</td>
                            <td className="py-2.5">{r.currentStock}</td>
                            <td className="py-2.5">
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                r.urgency === "CRITICAL" ? "bg-rose-500/20 text-rose-300" : r.urgency === "LOW" ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/15 text-emerald-300"
                              }`}>
                                {r.urgency}
                              </span>
                            </td>
                            <td className="py-2.5 font-semibold text-sky-400">{r.suggestedRestockQty > 0 ? `+${r.suggestedRestockQty}` : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h2 className="mb-4 text-lg font-bold text-white">Đề xuất điều chỉnh giá ({pricing.length})</h2>
                  {pricing.length === 0 ? (
                    <p className="text-sm text-zinc-400">Giá bán đang ở mức tối ưu.</p>
                  ) : (
                    <div className="divide-y divide-zinc-800/80">
                      {pricing.slice(0, 6).map((p) => (
                        <div key={p.productId} className="py-3 text-sm">
                          <div className="flex justify-between gap-3">
                            <span className="font-semibold text-white">{p.name}</span>
                            <span className="whitespace-nowrap font-bold text-sky-400">{formatVND(p.currentPrice)} → {formatVND(p.suggestedPromoPrice)}</span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-400">{p.reason}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HR, ATTENDANCE, PAYROLL SLIDERS & ROLES */}
          {tab === "hr" && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-white">Nhân sự trực ca hôm nay</h2>
                    <button
                      onClick={() => runAutomation("/api/admin/hr/attendance/auto-approve-all", "Đã duyệt toàn bộ công hoàn thành.")}
                      className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                    >
                      ✓ Duyệt công hôm nay
                    </button>
                  </div>
                  <div className="divide-y divide-zinc-800 rounded-2xl bg-zinc-900/50">
                    {(hr?.staffMembers || []).map((st) => (
                      <div key={st.id} className="flex items-center justify-between p-4">
                        <div>
                          <p className="font-bold text-white">{st.fullName}</p>
                          <p className="text-xs text-zinc-400">{st.email}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                          st.workingToday ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-800 text-zinc-400"
                        }`}>
                          {st.workingToday ? "Đang trực ca" : "Chưa vào ca"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {rateCfg && (
                  <div className="space-y-5 rounded-2xl bg-zinc-900/50 p-6 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-white">Cấu hình Tỷ lệ Lương & Thưởng KPI</h2>
                        <p className="text-sm text-zinc-400">Chọn mẫu có sẵn hoặc kéo thanh trượt áp dụng cho toàn đội Staff.</p>
                      </div>
                      <div className="flex gap-2">
                        {[
                          { id: "LEAN" as const, label: "Tiết kiệm" },
                          { id: "STANDARD" as const, label: "Tiêu chuẩn" },
                          { id: "GENEROUS" as const, label: "Thưởng cao" },
                        ].map((pr) => (
                          <button
                            key={pr.id}
                            onClick={() => applyPayrollPreset(pr.id)}
                            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                              rateCfg.preset === pr.id ? "bg-sky-500 text-zinc-950" : "bg-zinc-950 text-zinc-200"
                            }`}
                          >
                            {pr.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-zinc-300">Lương cứng tháng</span>
                          <strong className="text-sky-400">{formatVND(rateCfg.baseMonthly)}</strong>
                        </div>
                        <input type="range" min={5000000} max={20000000} step={500000} value={rateCfg.baseMonthly}
                          onChange={(e) => setRateCfg({ ...rateCfg, preset: "CUSTOM", baseMonthly: Number(e.target.value) })}
                          className="w-full accent-sky-500" />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-zinc-300">Phụ cấp / giờ làm</span>
                          <strong className="text-emerald-400">{formatVND(rateCfg.hourlyBonus)}</strong>
                        </div>
                        <input type="range" min={20000} max={120000} step={5000} value={rateCfg.hourlyBonus}
                          onChange={(e) => setRateCfg({ ...rateCfg, preset: "CUSTOM", hourlyBonus: Number(e.target.value) })}
                          className="w-full accent-emerald-500" />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-zinc-300">Thưởng mỗi Ticket xong</span>
                          <strong className="text-amber-300">{formatVND(rateCfg.ticketBonus)}</strong>
                        </div>
                        <input type="range" min={10000} max={100000} step={5000} value={rateCfg.ticketBonus}
                          onChange={(e) => setRateCfg({ ...rateCfg, preset: "CUSTOM", ticketBonus: Number(e.target.value) })}
                          className="w-full accent-amber-500" />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-zinc-300">Khấu trừ bảo hiểm / thuế</span>
                          <strong className="text-rose-400">{rateCfg.taxPercent}%</strong>
                        </div>
                        <input type="range" min={0} max={15} step={1} value={rateCfg.taxPercent}
                          onChange={(e) => setRateCfg({ ...rateCfg, preset: "CUSTOM", taxPercent: Number(e.target.value) })}
                          className="w-full accent-rose-500" />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        onClick={saveAndGeneratePayroll}
                        className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-zinc-950 hover:bg-sky-400"
                      >
                        Tính & Chốt bảng lương tháng {hr?.monthKey}
                      </button>
                      <button
                        onClick={() => runAutomation(`/api/admin/hr/payrolls/auto-pay-month?monthKey=${encodeURIComponent(hr?.monthKey || "")}`, "Đã chi trả toàn bộ bảng lương tháng.")}
                        className="rounded-xl bg-emerald-500/20 px-5 py-2.5 text-sm font-bold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Đánh dấu Đã chuyển lương
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-zinc-800 pt-6">
                <h3 className="mb-4 text-lg font-bold text-white">Bảng lương tháng {hr?.monthKey}</h3>
                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-900 text-zinc-300">
                      <tr>
                        <th className="p-3.5">Nhân viên</th>
                        <th className="p-3.5">Ngày công / Giờ</th>
                        <th className="p-3.5">Ticket / Đơn</th>
                        <th className="p-3.5">Lương cứng</th>
                        <th className="p-3.5">Thưởng KPI</th>
                        <th className="p-3.5">Thực nhận</th>
                        <th className="p-3.5">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                      {(hr?.payrolls || []).length === 0 ? (
                        <tr><td colSpan={7} className="p-6 text-center text-zinc-400">Chưa có bảng lương tháng này.</td></tr>
                      ) : (
                        hr?.payrolls.map((pr) => (
                          <tr key={pr.id}>
                            <td className="p-3.5 font-bold text-white">{pr.staffName}</td>
                            <td className="p-3.5">{pr.workedDays} ngày · {pr.workedHours}h</td>
                            <td className="p-3.5">{pr.ticketsResolved} TK · {pr.ordersHandled} đơn</td>
                            <td className="p-3.5">{formatVND(pr.baseSalary)}</td>
                            <td className="p-3.5 text-emerald-300">+{formatVND(pr.bonusAmount)}</td>
                            <td className="p-3.5 font-extrabold text-sky-400">{formatVND(pr.netSalary)}</td>
                            <td className="p-3.5">
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                pr.status === "PAID" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                              }`}>{pr.status}</span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border-t border-zinc-800 pt-6">
                <h3 className="mb-2 text-lg font-bold text-white">Phân quyền tài khoản hệ thống</h3>
                <p className="mb-4 text-sm text-zinc-400">
                  {user.role === "OWNER"
                    ? "OWNER: toàn quyền phân công OWNER / ADMIN / STAFF / CUSTOMER."
                    : "ADMIN: chuyển đổi STAFF ↔ CUSTOMER (cấp ADMIN cần OWNER duyệt)."}
                </p>
                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-[15px]">
                    <thead className="bg-zinc-900 text-sm text-zinc-200">
                      <tr>
                        <th className="p-3.5">Họ tên</th>
                        <th className="p-3.5">Email</th>
                        <th className="p-3.5">Vai trò</th>
                        <th className="p-3.5">Trạng thái</th>
                        <th className="p-3.5">Điều chỉnh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                      {users.map((u) => {
                        const isTargetProtected = u.role === "OWNER" || u.role === "ADMIN";
                        const canChangeRole = user.role === "OWNER" || !isTargetProtected;
                        return (
                          <tr key={u.id}>
                            <td className="p-3.5 font-semibold text-white">{u.fullName}</td>
                            <td className="p-3.5 text-zinc-300">{u.email}</td>
                            <td className="p-3.5">
                              {canChangeRole ? (
                                <select
                                  value={u.role}
                                  onChange={(e) => updateUser(u.id, e.target.value, false)}
                                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100"
                                >
                                  <option value="CUSTOMER">CUSTOMER</option>
                                  <option value="STAFF">STAFF</option>
                                  {user.role === "OWNER" && <option value="ADMIN">ADMIN</option>}
                                  {user.role === "OWNER" && <option value="OWNER">OWNER</option>}
                                </select>
                              ) : (
                                <span className="rounded-lg bg-zinc-800 px-3 py-1 text-xs font-bold text-amber-300">
                                  {u.role} (Chỉ OWNER sửa)
                                </span>
                              )}
                            </td>
                            <td className="p-3.5">
                              {u.locked ? <span className="text-rose-400">Đang khóa</span> : <span className="text-emerald-400">Hoạt động</span>}
                            </td>
                            <td className="p-3.5">
                              {u.locked && (
                                <button onClick={() => updateUser(u.id, u.role, true)} className="rounded-xl bg-sky-500/20 px-3.5 py-1.5 text-xs font-bold text-sky-300">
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
              </div>
            </div>
          )}

          {/* TAB 3: VOUCHER & DUAL-RATE GAME CONFIG (REAL RNG vs CUSTOMER DISPLAY) */}
          {tab === "vouchers" && (
            <div className="space-y-8">
              {gameCfg && (
                <div className="space-y-5 rounded-2xl bg-zinc-900/50 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-white">Cấu hình Tỷ lệ Game Vòng Quay Săn Voucher</h2>
                      <p className="text-sm text-zinc-400">
                        Tách biệt <strong>Tỷ lệ trúng thật (Server RNG)</strong> và <strong>Tỷ lệ hiển thị cho Khách hàng</strong>.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="mr-2 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-zinc-200">
                        <input
                          type="checkbox"
                          checked={gameCfg.showRateToCustomer ?? true}
                          onChange={(e) => setGameCfg({ ...gameCfg, showRateToCustomer: e.target.checked })}
                          className="accent-amber-400"
                        />
                        Hiện % tỷ lệ với Khách
                      </label>
                      {[
                        { id: "NORMAL" as const, label: "Ngày thường" },
                        { id: "BALANCED" as const, label: "Cân bằng" },
                        { id: "MEGA_SALE" as const, label: "Siêu Sale" },
                      ].map((pr) => (
                        <button
                          key={pr.id}
                          onClick={() => applyGamePreset(pr.id)}
                          className={`rounded-xl px-4 py-2 text-xs font-bold ${
                            gameCfg.preset === pr.id ? "bg-amber-400 text-zinc-950" : "bg-zinc-950 text-zinc-200"
                          }`}
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl bg-zinc-950/70 p-4">
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold text-zinc-200">Lượt quay miễn phí mỗi ngày / khách</span>
                      <strong className="text-amber-300">{gameCfg.dailyFreeSpins} lượt</strong>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={gameCfg.dailyFreeSpins}
                      onChange={(e) => setGameCfg({ ...gameCfg, dailyFreeSpins: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {gameCfg.slots.map((slot, idx) => (
                      <div key={slot.id} className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{slot.label}</span>
                          <span className="text-xs text-zinc-400">{slot.voucherCode || "Trượt"}</span>
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="text-rose-300">Tỷ lệ trúng THẬT (Server)</span>
                            <strong className="font-mono text-rose-300">{slot.weight}%</strong>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={85}
                            value={slot.weight}
                            onChange={(e) => adjustRealWeight(idx, Number(e.target.value))}
                            className="w-full accent-rose-500"
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="text-sky-300">Tỷ lệ HIỂN THỊ với Khách</span>
                            <strong className="font-mono text-sky-300">{slot.displayWeight ?? 15}%</strong>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={slot.displayWeight ?? 15}
                            onChange={(e) => adjustDisplayWeight(idx, Number(e.target.value))}
                            className="w-full accent-sky-400"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-4">
                    <div className="text-sm">
                      Tổng tỷ lệ trúng THẬT:{" "}
                      <strong className={wheelSum === 100 ? "text-emerald-400" : "text-rose-400"}>{wheelSum}%</strong>
                      {wheelSum !== 100 && (
                        <button onClick={normalizeWheelTo100} className="ml-3 rounded-lg bg-zinc-800 px-3 py-1 text-xs font-semibold text-white">
                          Cân bằng về 100%
                        </button>
                      )}
                    </div>
                    <button
                      onClick={saveGameConfig}
                      className="rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-extrabold text-zinc-950 hover:bg-amber-300"
                    >
                      Lưu cấu hình Game
                    </button>
                  </div>
                </div>
              )}

              {/* Automated Daily Flash Sale Schedule */}
              {flashPolicy && (
                <div className="space-y-5 border-t border-zinc-800 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-white">Lịch Flash Sale Tự Động Hằng Ngày</h3>
                      <p className="text-sm text-zinc-400">
                        Hệ thống tự động luân phiên sản phẩm, tạo khung giờ vàng và phát hành mã giảm giá mỗi ngày lúc 00:02.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white">
                        <input
                          type="checkbox"
                          checked={flashPolicy.enabled}
                          onChange={(e) => setFlashPolicy({ ...flashPolicy, enabled: e.target.checked })}
                          className="accent-emerald-400"
                        />
                        Tự động xếp lịch hằng ngày
                      </label>
                      {[
                        { id: "GENTLE", label: "2 ca/ngày · 10%", slots: 2, disc: 10 },
                        { id: "STANDARD", label: "4 ca/ngày · 15%", slots: 4, disc: 15 },
                        { id: "MEGA", label: "Siêu hội 4 ca · 25%", slots: 4, disc: 25 },
                      ].map((pr) => (
                        <button
                          key={pr.id}
                          onClick={() => setFlashPolicy({ ...flashPolicy, preset: pr.id, slotsPerDay: pr.slots, discountPercent: pr.disc })}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                            flashPolicy.preset === pr.id ? "bg-rose-500 text-white" : "bg-zinc-900 text-zinc-200"
                          }`}
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 rounded-2xl bg-zinc-900/50 p-5 md:grid-cols-3">
                    <div>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-zinc-300">Mức giảm Flash Sale</span>
                        <strong className="text-rose-400">{flashPolicy.discountPercent}%</strong>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={40}
                        step={5}
                        value={flashPolicy.discountPercent}
                        onChange={(e) => setFlashPolicy({ ...flashPolicy, preset: "CUSTOM", discountPercent: Number(e.target.value) })}
                        className="w-full accent-rose-500"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="text-zinc-300">Số sản phẩm mỗi khung giờ</span>
                        <strong className="text-sky-400">{flashPolicy.productsPerSlot} máy</strong>
                      </div>
                      <input
                        type="range"
                        min={4}
                        max={16}
                        step={2}
                        value={flashPolicy.productsPerSlot}
                        onChange={(e) => setFlashPolicy({ ...flashPolicy, preset: "CUSTOM", productsPerSlot: Number(e.target.value) })}
                        className="w-full accent-sky-400"
                      />
                    </div>
                    <div className="flex items-end justify-end gap-2">
                      <button
                        onClick={async () => {
                          const res = await apiFetch<{ policy: FlashSalePolicy; campaigns: FlashSaleCampaignItem[] }>("/api/admin/flash-sales/policy", {
                            method: "PUT",
                            body: JSON.stringify(flashPolicy),
                          });
                          setFlashPolicy(res.policy);
                          setFlashCampaigns(res.campaigns || []);
                          setBanner("Đã cập nhật quy tắc & lịch Flash Sale tự động 7 ngày tới!");
                        }}
                        className="w-full rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-500"
                      >
                        Lưu & Áp dụng lịch tự động
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-zinc-900 text-zinc-300">
                        <tr>
                          <th className="p-3.5">Ngày</th>
                          <th className="p-3.5">Khung giờ</th>
                          <th className="p-3.5">Mã Voucher tự động</th>
                          <th className="p-3.5">Mức giảm</th>
                          <th className="p-3.5">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                        {flashCampaigns.slice(0, 12).map((c) => (
                          <tr key={c.id}>
                            <td className="p-3.5 font-mono text-white">{c.saleDate}</td>
                            <td className="p-3.5 font-semibold text-sky-300">{c.slotLabel}</td>
                            <td className="p-3.5 font-mono font-bold text-rose-300">{c.voucherCode}</td>
                            <td className="p-3.5 font-bold">{c.discountPercent}%</td>
                            <td className="p-3.5">
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                c.status === "LIVE"
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : c.status === "ENDED"
                                  ? "bg-zinc-800 text-zinc-400"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}>
                                {c.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="space-y-4 border-t border-zinc-800 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-white">Sự kiện Voucher đang phát hành</h3>
                  <button
                    onClick={() => runAutomation("/api/admin/vouchers/auto-flash-event", "Đã tạo Flash Voucher 24H!")}
                    className="whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-500"
                  >
                    <Zap className="h-4 w-4" /> Phát hành Flash Event 24H
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {vouchers.map((v) => {
                    const pct = Math.min(100, Math.round((v.claimedCount / v.totalQuantity) * 100));
                    return (
                      <div key={v.id} className="flex items-center justify-between gap-4 rounded-2xl bg-zinc-900/60 p-5 text-sm">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-rose-500/20 px-2.5 py-0.5 font-mono font-bold text-rose-300">{v.code}</span>
                            <span className="truncate rounded bg-zinc-800 px-2.5 py-0.5 text-zinc-200">{v.eventTag}</span>
                          </div>
                          <p className="truncate text-base font-bold text-white">{v.title}</p>
                          <p className="text-zinc-400">Đã săn: {v.claimedCount}/{v.totalQuantity} ({pct}%)</p>
                        </div>
                        <button
                          onClick={async () => {
                            await apiFetch(`/api/admin/vouchers/${v.id}/toggle`, { method: "PATCH" });
                            loadAll();
                          }}
                          className={`shrink-0 rounded-xl px-4 py-2 font-bold ${
                            v.active ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {v.active ? "Đang bật" : "Đã tắt"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ORDERS, FEEDBACKS & TICKETS */}
          {tab === "orders" && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
                <button
                  onClick={() => setOpsSubTab("orders")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${opsSubTab === "orders" ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Đơn hàng & Risk ({orders.length})
                </button>
                <button
                  onClick={() => setOpsSubTab("feedbacks")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${opsSubTab === "feedbacks" ? "bg-rose-600 text-white" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Feedback Khách hàng ({feedbacks.length})
                </button>
                <button
                  onClick={() => setOpsSubTab("tickets")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${opsSubTab === "tickets" ? "bg-indigo-500 text-white" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Ticket CSKH ({tickets.length})
                </button>
              </div>

              {opsSubTab === "orders" && (
                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-[15px]">
                    <thead className="bg-zinc-900 text-sm text-zinc-200">
                      <tr>
                        <th className="whitespace-nowrap p-3.5">Mã đơn</th>
                        <th className="whitespace-nowrap p-3.5">Người nhận</th>
                        <th className="whitespace-nowrap p-3.5">Thanh toán</th>
                        <th className="whitespace-nowrap p-3.5">Tổng tiền</th>
                        <th className="whitespace-nowrap p-3.5">Risk</th>
                        <th className="whitespace-nowrap p-3.5">Trạng thái</th>
                        <th className="whitespace-nowrap p-3.5">Điều chỉnh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="p-3.5 font-mono font-bold text-sky-400">{o.orderCode}</td>
                          <td className="p-3.5 text-white">{o.receiverName} ({o.receiverPhone})</td>
                          <td className="p-3.5">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              o.paymentStatus === "PAID" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                            }`}>{o.paymentMethod} · {o.paymentStatus}</span>
                          </td>
                          <td className="p-3.5 font-bold text-white">{formatVND(o.totalAmount)}</td>
                          <td className="p-3.5">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${o.riskScore >= 35 ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/15 text-emerald-300"}`}>
                              {o.riskScore}
                            </span>
                          </td>
                          <td className="p-3.5 font-semibold text-sky-300">{o.status}</td>
                          <td className="p-3.5">
                            <select
                              value={o.status}
                              onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100"
                            >
                              <option value="PENDING">PENDING</option>
                              <option value="CONFIRMED">CONFIRMED</option>
                              <option value="PACKING">PACKING</option>
                              <option value="SHIPPING">SHIPPING</option>
                              <option value="DELIVERED">DELIVERED</option>
                              <option value="CANCELLED">CANCELLED</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {opsSubTab === "feedbacks" && (
                <div className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/40">
                  {feedbacks.length === 0 ? (
                    <p className="p-8 text-center text-sm text-zinc-400">Chưa có Feedback khách hàng.</p>
                  ) : (
                    feedbacks.map((f) => (
                      <div key={f.id} className="p-5 text-[15px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-white">{f.title} · <span className="text-amber-300">{"★".repeat(f.rating)}</span></span>
                          <span className="rounded-full bg-zinc-800 px-3 py-0.5 text-xs font-bold text-zinc-200">{f.status}</span>
                        </div>
                        <p className="mt-1 text-xs text-zinc-400">Từ {f.userName} · Mảng {f.category}</p>
                        <p className="mt-2 text-zinc-200">{f.content}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {opsSubTab === "tickets" && (
                <div className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/40">
                  {tickets.length === 0 ? (
                    <p className="p-8 text-center text-sm text-zinc-400">Chưa có yêu cầu hỗ trợ nào.</p>
                  ) : (
                    tickets.map((t) => (
                      <div key={t.id} className="p-5 text-[15px]">
                        <div className="flex justify-between">
                          <span className="font-mono font-bold text-sky-400">{t.ticketCode} · {t.subject}</span>
                          <span className="rounded-full bg-zinc-800 px-3 py-0.5 text-xs font-bold text-zinc-200">{t.status}</span>
                        </div>
                        <p className="mt-2 text-zinc-200">{t.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: REALTIME CHAT */}
          {tab === "chat" && <OpsChatPanel />}

          {/* TAB 6: PRODUCTS & CATEGORIES */}
          {tab === "products" && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
                <button
                  onClick={() => setCatalogSubTab("products")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${catalogSubTab === "products" ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Danh sách Sản phẩm ({summary.totalProducts})
                </button>
                <button
                  onClick={() => setCatalogSubTab("categories")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${catalogSubTab === "categories" ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Ngành hàng ({categories.length})
                </button>
              </div>

              {catalogSubTab === "products" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-1 flex-wrap items-center gap-3">
                      <div className="relative min-w-[240px] flex-1 max-w-md">
                        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                        <input
                          value={prodQuery}
                          onChange={(e) => { setProdQuery(e.target.value); setProdPage(0); }}
                          placeholder="Tìm tên máy, SKU, hãng..."
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-[15px] text-white outline-none focus:border-sky-400"
                        />
                      </div>
                      <select
                        value={prodCatFilter}
                        onChange={(e) => { setProdCatFilter(e.target.value); setProdPage(0); }}
                        className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-[15px] text-zinc-100"
                      >
                        <option value="">Tất cả ngành hàng</option>
                        {categories.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                      </select>
                    </div>
                    <Link
                      href="/admin/products/new"
                      className="whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-[15px] font-bold text-zinc-950 hover:bg-sky-400"
                    >
                      <Plus className="h-4 w-4" /> Thêm sản phẩm mới
                    </Link>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                    <table className="w-full text-left text-[15px]">
                      <thead className="bg-zinc-900 text-sm text-zinc-200">
                        <tr>
                          <th className="whitespace-nowrap p-3.5">Sản phẩm</th>
                          <th className="whitespace-nowrap p-3.5">Ngành hàng</th>
                          <th className="whitespace-nowrap p-3.5">Giá bán</th>
                          <th className="whitespace-nowrap p-3.5">Kho</th>
                          <th className="whitespace-nowrap p-3.5">Trạng thái</th>
                          <th className="whitespace-nowrap p-3.5">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                        {products.map((p) => (
                          <tr key={p.id}>
                            <td className="p-3.5">
                              <div className="flex items-center gap-3.5">
                                <img src={p.imageUrl || ""} alt={p.name} referrerPolicy="no-referrer" className="h-14 w-14 shrink-0 rounded-xl bg-white object-contain p-1.5" />
                                <div>
                                  <p className="font-semibold text-white">{p.name}</p>
                                  <p className="text-sm text-zinc-400">{p.sku} · {p.brand}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-3.5 text-zinc-200">{p.category?.name || "—"}</td>
                            <td className="p-3.5 font-bold text-rose-400">{formatVND(p.price)}</td>
                            <td className="p-3.5">{p.stock}</td>
                            <td className="p-3.5">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.active ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-800 text-zinc-400"}`}>
                                {p.active ? "Đang bán" : "Đã ẩn"}
                              </span>
                            </td>
                            <td className="p-3.5">
                              <div className="flex items-center gap-2">
                                <Link href={`/admin/products/${p.id}`} className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:border-sky-400">
                                  <Pencil className="h-3.5 w-3.5" /> Sửa
                                </Link>
                                <button onClick={() => toggleProduct(p.id)} className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm font-medium text-zinc-200 hover:border-amber-400">
                                  {p.active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                  {p.active ? "Ẩn" : "Hiện"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-zinc-900/50 px-4 py-3 text-sm text-zinc-200">
                    <span>Trang <strong>{prodPage + 1}</strong> / {prodMeta.totalPages} · {prodMeta.totalElements} sản phẩm</span>
                    <div className="flex gap-2">
                      <button disabled={prodPage === 0} onClick={() => setProdPage((p) => Math.max(0, p - 1))} className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 font-semibold text-white disabled:opacity-40">
                        <ChevronLeft className="h-4 w-4" /> Trước
                      </button>
                      <button disabled={!prodMeta.hasNext} onClick={() => setProdPage((p) => p + 1)} className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 font-semibold text-white disabled:opacity-40">
                        Sau <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <div className="overflow-x-auto rounded-2xl border border-zinc-800 lg:col-span-2">
                    <table className="w-full text-left text-[15px]">
                      <thead className="bg-zinc-900 text-sm text-zinc-200">
                        <tr>
                          <th className="p-3.5">Ngành hàng</th>
                          <th className="p-3.5">Slug</th>
                          <th className="p-3.5">Số mẫu</th>
                          <th className="p-3.5">Tồn kho</th>
                          <th className="p-3.5">Giá trị kho</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                        {catStats.map((c) => (
                          <tr key={c.categoryId}>
                            <td className="p-3.5 font-semibold text-white">{c.name}</td>
                            <td className="p-3.5 font-mono text-sm text-zinc-400">{c.slug}</td>
                            <td className="p-3.5">{c.productCount}</td>
                            <td className="p-3.5">{c.totalStock}</td>
                            <td className="p-3.5 font-semibold text-sky-400">{formatVND(c.inventoryValue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <form onSubmit={createCategory} className="h-fit space-y-4 rounded-2xl bg-zinc-900/60 p-6 text-[15px]">
                    <h3 className="text-lg font-bold text-white">Thêm danh mục mới</h3>
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-zinc-200">Tên danh mục</label>
                      <input required value={catName} onChange={(e) => setCatName(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-zinc-200">Slug URL</label>
                      <input required value={catSlug} onChange={(e) => setCatSlug(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-white" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-zinc-200">Mô tả ngắn</label>
                      <input value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                    </div>
                    <button type="submit" className="w-full rounded-xl bg-sky-500 py-3 font-bold text-zinc-950 hover:bg-sky-400">
                      Thêm danh mục
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: AUDIT LOG */}
          {tab === "audit" && (
            <div className="overflow-x-auto rounded-2xl border border-zinc-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-900 text-zinc-200">
                  <tr>
                    <th className="p-3.5">Thời gian</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5">Hành động</th>
                    <th className="p-3.5">Đối tượng</th>
                    <th className="p-3.5">Chi tiết</th>
                    <th className="p-3.5">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3.5 text-zinc-400">{new Date(l.createdAt).toLocaleString("vi-VN")}</td>
                      <td className="p-3.5 font-bold text-sky-400">{l.actorRole}</td>
                      <td className="p-3.5 font-mono text-white">{l.action}</td>
                      <td className="p-3.5 text-zinc-300">{l.targetType} #{l.targetId}</td>
                      <td className="p-3.5 text-zinc-300">{l.details}</td>
                      <td className="p-3.5 text-zinc-400">{l.ipAddress}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
