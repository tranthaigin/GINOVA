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
  Sparkles,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import {
  Category,
  CustomerFeedbackItem,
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

  const [banner, setBanner] = useState("");
  const [err, setErr] = useState("");
  const [prodQuery, setProdQuery] = useState("");
  const [prodCatFilter, setProdCatFilter] = useState<string>("");
  const [prodPage, setProdPage] = useState(0);
  const [prodMeta, setProdMeta] = useState({ totalElements: 0, totalPages: 1, hasNext: false });

  // Category quick create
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
      const [s, cs, r, p, prodsPage, cats, o, u, t, fb, v, l, hrData, gCfg] = await Promise.all([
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
      const res = await apiFetch<{ summary?: string; assigned?: number; approved?: number; paid?: number }>(endpoint, { method: "POST" });
      setBanner(res.summary || fallbackMsg || "Đã thực thi tự động hóa thành công.");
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
    setBanner("Đã lưu cấu hình tỷ lệ lương & tự động tính bảng lương cho toàn bộ Staff!");
    loadAll();
  };

  const applyGamePreset = (preset: "NORMAL" | "BALANCED" | "MEGA_SALE") => {
    if (!gameCfg) return;
    const weights =
      preset === "NORMAL"
        ? [2, 8, 15, 25, 25, 25]
        : preset === "MEGA_SALE"
        ? [15, 25, 25, 20, 10, 5]
        : [5, 15, 20, 25, 20, 15];
    setGameCfg({
      ...gameCfg,
      preset,
      dailyFreeSpins: preset === "MEGA_SALE" ? 5 : preset === "NORMAL" ? 2 : 3,
      slots: gameCfg.slots.map((s, idx) => ({ ...s, weight: weights[idx] ?? s.weight })),
    });
  };

  const adjustWheelWeight = (idx: number, newWeight: number) => {
    if (!gameCfg) return;
    const clamped = Math.max(0, Math.min(80, newWeight));
    const slots = [...gameCfg.slots];
    slots[idx] = { ...slots[idx], weight: clamped };
    // Auto-balance using the last slot ("Chúc may mắn") or next slot so sum always approaches 100
    const luckIdx = slots.length - 1;
    if (idx !== luckIdx) {
      const othersSum = slots.reduce((sum, s, i) => (i === luckIdx ? sum : sum + s.weight), 0);
      slots[luckIdx] = { ...slots[luckIdx], weight: Math.max(0, 100 - othersSum) };
    }
    setGameCfg({ ...gameCfg, preset: "CUSTOM", slots });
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
      setBanner("Đã cập nhật tỷ lệ Vòng Quay Săn Voucher (áp dụng tức thì cho khách hàng)!");
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Tổng tỷ lệ các ô phải đúng 100%.");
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
    { id: "overview", label: "Trung tâm Tự động hóa", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "hr", label: "Nhân sự, Công & Lương", icon: <UserCheck className="h-4 w-4" />, badge: users.length },
    { id: "vouchers", label: "Voucher & Tỷ lệ Game", icon: <Sliders className="h-4 w-4" />, badge: vouchers.length },
    { id: "orders", label: "Đơn hàng, Ticket & Feedback", icon: <ShoppingCart className="h-4 w-4" />, badge: summary.pendingOrders + feedbacks.filter((f) => f.status === "NEW").length },
    { id: "chat", label: "Chat Real-time Staff", icon: <MessageSquare className="h-4 w-4" /> },
    { id: "products", label: "Sản phẩm & Ngành hàng", icon: <Package className="h-4 w-4" />, badge: summary.totalProducts },
    { id: "audit", label: "Nhật ký bảo mật", icon: <ShieldAlert className="h-4 w-4" /> },
  ];

  const maxCatValue = Math.max(...catStats.map((c) => Number(c.inventoryValue)), 1);
  const wheelSum = gameCfg ? gameCfg.slots.reduce((s, x) => s + x.weight, 0) : 100;

  return (
    <div className="flex min-h-screen bg-zinc-950 text-[15px] text-zinc-100">
      {/* Left Enterprise Sidebar */}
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
                className={`whitespace-nowrap flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-[15px] font-medium transition ${
                  tab === item.id
                    ? "bg-sky-500 font-bold text-zinc-950 shadow-lg shadow-sky-500/20"
                    : "text-zinc-200 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-bold ${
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

      {/* Main Executive Workspace */}
      <div className="flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-950/90 px-6 py-4 backdrop-blur">
          <div>
            <h1 className="text-xl font-extrabold text-white sm:text-2xl">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="text-xs text-zinc-400">
              Hệ điều hành Thương mại điện tử Tự động hóa · {summary.totalProducts} sản phẩm · {summary.totalCustomers} khách hàng
            </p>
          </div>

          <div className="flex items-center gap-3">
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

        <main className="mx-auto max-w-7xl space-y-6 p-6">
          {banner && (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3.5 text-sm font-medium text-emerald-200">
              <span>{banner}</span>
              <button onClick={() => setBanner("")} className="text-emerald-300 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {err && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-5 py-3.5 text-sm text-rose-200">
              {err}
            </div>
          )}

          {/* TAB 1: OVERVIEW & 1-CLICK AUTOMATION */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Doanh thu thực</span>
                    <TrendingUp className="h-5 w-5 text-sky-400" />
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-white">{formatVND(summary.totalRevenue)}</p>
                  <p className="mt-1 text-sm text-emerald-400">Lợi nhuận ước tính: {formatVND(summary.estimatedProfit)}</p>
                </div>
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Đơn chờ duyệt</span>
                    <Zap className="h-5 w-5 text-amber-400" />
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-white">{summary.pendingOrders} / {summary.totalOrders}</p>
                  <p className="mt-1 text-sm text-zinc-400">Sẵn sàng duyệt tự động nếu Risk thấp</p>
                </div>
                <div className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-6">
                  <div className="flex items-center justify-between text-sm text-amber-300">
                    <span>Tồn kho thấp</span>
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-white">{summary.lowStockProducts} mã</p>
                  <p className="mt-1 text-sm text-zinc-400">Trên tổng {summary.totalProducts} sản phẩm</p>
                </div>
                <div className="rounded-3xl border border-rose-500/30 bg-rose-500/5 p-6">
                  <div className="flex items-center justify-between text-sm text-rose-300">
                    <span>Đơn rủi ro cao</span>
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-white">{summary.highRiskOrders}</p>
                  <p className="mt-1 text-sm text-zinc-400">Khách hàng: {summary.totalCustomers}</p>
                </div>
              </div>

              {/* Smart One-Click Automation Hub */}
              <div className="rounded-3xl border border-sky-500/30 bg-gradient-to-br from-sky-950/30 via-zinc-900/80 to-zinc-950 p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                      <Sparkles className="h-5 w-5 text-sky-400" /> Tự động hóa Vận hành 1 Chạm (Hạn chế thao tác tay)
                    </h2>
                    <p className="text-sm text-zinc-300">Thực thi hàng loạt tác vụ quản lý kho, đơn hàng, phân công ca trực và chốt lương tự động.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <button
                    onClick={() => runAutomation("/api/admin/automation/auto-triage-orders")}
                    className="flex items-center gap-3 rounded-2xl border border-sky-500/40 bg-sky-500/15 p-4 text-left transition hover:bg-sky-500/25"
                  >
                    <Zap className="h-6 w-6 shrink-0 text-sky-400" />
                    <div>
                      <p className="font-bold text-white">Tự động duyệt đơn an toàn</p>
                      <p className="text-xs text-zinc-300">Duyệt nhanh toàn bộ đơn có Risk &lt; 35</p>
                    </div>
                  </button>
                  <button
                    onClick={() => runAutomation("/api/admin/automation/auto-restock")}
                    className="flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-left transition hover:bg-emerald-500/25"
                  >
                    <PackagePlus className="h-6 w-6 shrink-0 text-emerald-400" />
                    <div>
                      <p className="font-bold text-white">Tự động nhập bù tồn kho</p>
                      <p className="text-xs text-zinc-300">Bù số lượng cho các mã dưới ngưỡng</p>
                    </div>
                  </button>
                  <button
                    onClick={() => runAutomation("/api/admin/automation/apply-smart-clearance")}
                    className="flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/15 p-4 text-left transition hover:bg-amber-500/25"
                  >
                    <TrendingUp className="h-6 w-6 shrink-0 text-amber-400" />
                    <div>
                      <p className="font-bold text-white">Tự động giảm giá kích cầu</p>
                      <p className="text-xs text-zinc-300">Áp dụng giá khuyến mãi cho hàng tồn cao</p>
                    </div>
                  </button>
                  <button
                    onClick={() => runAutomation("/api/admin/automation/auto-assign-tickets", "Đã phân bổ Ticket cho Staff trực ca.")}
                    className="flex items-center gap-3 rounded-2xl border border-indigo-500/40 bg-indigo-500/15 p-4 text-left transition hover:bg-indigo-500/25"
                  >
                    <Users className="h-6 w-6 shrink-0 text-indigo-400" />
                    <div>
                      <p className="font-bold text-white">Tự động chia Ticket CSKH</p>
                      <p className="text-xs text-zinc-300">Gán đều ticket mở cho Staff đang trực ca</p>
                    </div>
                  </button>
                  <button
                    onClick={() => runAutomation("/api/admin/vouchers/auto-flash-event", "Đã phát hành Flash Voucher 24H!")}
                    className="flex items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 text-left transition hover:bg-rose-500/25"
                  >
                    <Ticket className="h-6 w-6 shrink-0 text-rose-400" />
                    <div>
                      <p className="font-bold text-white">Tự động tạo Flash Voucher 24H</p>
                      <p className="text-xs text-zinc-300">Phát hành ngay sự kiện giảm 15%</p>
                    </div>
                  </button>
                  <button
                    onClick={saveAndGeneratePayroll}
                    className="flex items-center gap-3 rounded-2xl border border-violet-500/40 bg-violet-500/15 p-4 text-left transition hover:bg-violet-500/25"
                  >
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-violet-400" />
                    <div>
                      <p className="font-bold text-white">Tự động chốt Bảng lương tháng</p>
                      <p className="text-xs text-zinc-300">Tổng hợp công + KPI và phát hành ngay</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6">
                <h2 className="mb-4 text-base font-bold text-white">Phân bổ giá trị kho theo 7 ngành hàng</h2>
                <div className="space-y-4">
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

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6">
                  <h2 className="mb-4 text-base font-bold text-white">Dự báo nhập kho thông minh</h2>
                  <div className="max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-zinc-800 text-zinc-300">
                        <tr>
                          <th className="py-2.5">Sản phẩm</th>
                          <th className="py-2.5">Kho</th>
                          <th className="py-2.5">Mức độ</th>
                          <th className="py-2.5">Đề xuất</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/70">
                        {restock.slice(0, 10).map((r) => (
                          <tr key={r.productId}>
                            <td className="py-2.5 pr-2 font-medium text-white">{r.name}</td>
                            <td className="py-2.5">{r.currentStock}</td>
                            <td className="py-2.5">
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                r.urgency === "CRITICAL" ? "bg-rose-500/20 text-rose-300" : r.urgency === "LOW" ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/15 text-emerald-300"
                              }`}>
                                {r.urgency}
                              </span>
                            </td>
                            <td className="py-2.5 text-sky-400 font-semibold">{r.suggestedRestockQty > 0 ? `+${r.suggestedRestockQty}` : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6">
                  <h2 className="mb-4 text-base font-bold text-white">Tối ưu giá kích cầu ({pricing.length} đề xuất)</h2>
                  {pricing.length === 0 ? (
                    <p className="text-sm text-zinc-400">Giá bán đang tối ưu.</p>
                  ) : (
                    <div className="space-y-3">
                      {pricing.slice(0, 5).map((p) => (
                        <div key={p.productId} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm">
                          <div className="flex justify-between gap-2">
                            <span className="font-bold text-white">{p.name}</span>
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

          {/* TAB 2: HR, ATTENDANCE, AUTO PAYROLL (SLIDER/PRESET) & USER ROLES */}
          {tab === "hr" && (
            <div className="space-y-8">
              {/* Live Staff Attendance + Batch Approve */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-white">Nhân sự trực ca hôm nay</h2>
                    <button
                      onClick={() => runAutomation("/api/admin/hr/attendance/auto-approve-all", "Đã duyệt tất cả chấm công hoàn thành.")}
                      className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                    >
                      ✓ Duyệt công 1 chạm
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {(hr?.staffMembers || []).map((st) => (
                      <div key={st.id} className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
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

                {/* Payroll Rate Sliders & Presets */}
                {rateCfg && (
                  <div className="space-y-5 rounded-3xl border border-sky-500/30 bg-zinc-900/60 p-6 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-white">Tỷ lệ tính Lương & Thưởng tự động</h2>
                        <p className="text-sm text-zinc-300">Kéo thanh trượt hoặc chọn Preset nhanh — không cần nhập tay từng nhân viên.</p>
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
                              rateCfg.preset === pr.id ? "bg-sky-500 text-zinc-950" : "border border-zinc-700 bg-zinc-950 text-zinc-200"
                            }`}
                          >
                            {pr.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                        className="rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-sky-400"
                      >
                        ⚡ Lưu tỷ lệ & Tự động tính Bảng lương tháng {hr?.monthKey}
                      </button>
                      <button
                        onClick={() => runAutomation(`/api/admin/hr/payrolls/auto-pay-month?monthKey=${encodeURIComponent(hr?.monthKey || "")}`, "Đã chi trả toàn bộ bảng lương tháng.")}
                        className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3 text-sm font-bold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        ✓ Đánh dấu Đã chuyển lương tháng
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Payroll & Attendance Tables */}
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
                <h3 className="mb-4 text-lg font-bold text-white">Bảng lương tháng {hr?.monthKey}</h3>
                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-950 text-zinc-300">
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
                    <tbody className="divide-y divide-zinc-800">
                      {(hr?.payrolls || []).length === 0 ? (
                        <tr><td colSpan={7} className="p-6 text-center text-zinc-400">Nhấn "Lưu tỷ lệ & Tự động tính Bảng lương" ở trên để tạo bảng lương ngay.</td></tr>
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

              {/* Role Management */}
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
                <h3 className="mb-3 text-lg font-bold text-white">Phân quyền tài khoản hệ thống</h3>
                <p className="mb-4 text-sm text-zinc-300">
                  {user.role === "OWNER"
                    ? "Bạn là OWNER: toàn quyền phân công OWNER / ADMIN / STAFF / CUSTOMER."
                    : "Bạn là ADMIN: có thể chuyển đổi STAFF ↔ CUSTOMER (nâng lên ADMIN cần OWNER cấp)."}
                </p>
                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-[15px]">
                    <thead className="bg-zinc-950 text-sm text-zinc-200">
                      <tr>
                        <th className="p-3.5">Họ tên</th>
                        <th className="p-3.5">Email</th>
                        <th className="p-3.5">Vai trò</th>
                        <th className="p-3.5">Trạng thái</th>
                        <th className="p-3.5">Điều chỉnh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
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

          {/* TAB 3: VOUCHER EVENTS & SPIN GAME RATE CONFIG (SLIDERS + PRESETS) */}
          {tab === "vouchers" && (
            <div className="space-y-8">
              {gameCfg && (
                <div className="space-y-5 rounded-3xl border border-amber-500/35 bg-gradient-to-br from-amber-950/20 via-zinc-900 to-zinc-950 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-white">Cấu hình Tỷ lệ Game Vòng Quay Săn Voucher</h2>
                      <p className="text-sm text-zinc-300">Chỉnh tỷ lệ trúng quà trực tiếp bằng thanh trượt hoặc chọn Preset nhanh — tự động cân bằng 100%.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: "NORMAL" as const, label: "Ngày thường" },
                        { id: "BALANCED" as const, label: "Cân bằng chuẩn" },
                        { id: "MEGA_SALE" as const, label: "Siêu Sale 12.12" },
                      ].map((pr) => (
                        <button
                          key={pr.id}
                          onClick={() => applyGamePreset(pr.id)}
                          className={`rounded-xl px-4 py-2 text-xs font-bold ${
                            gameCfg.preset === pr.id ? "bg-amber-400 text-zinc-950" : "border border-zinc-700 bg-zinc-900 text-zinc-200"
                          }`}
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold text-zinc-200">Số lượt quay miễn phí mỗi ngày / khách</span>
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

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {gameCfg.slots.map((slot, idx) => (
                      <div key={slot.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{slot.label}</span>
                          <span className="rounded-lg bg-sky-500/20 px-2.5 py-0.5 font-mono text-sm font-extrabold text-sky-300">
                            {slot.weight}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={70}
                          value={slot.weight}
                          onChange={(e) => adjustWheelWeight(idx, Number(e.target.value))}
                          className="w-full accent-sky-400"
                        />
                        <p className="text-xs text-zinc-400">
                          {slot.voucherCode ? `Gắn mã: ${slot.voucherCode}` : "Ô may mắn / cân bằng 100%"}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-4">
                    <div className="text-sm">
                      Tổng tỷ lệ hiện tại:{" "}
                      <strong className={wheelSum === 100 ? "text-emerald-400" : "text-rose-400"}>{wheelSum}%</strong>
                      {wheelSum !== 100 && (
                        <button onClick={normalizeWheelTo100} className="ml-3 rounded-lg bg-zinc-800 px-3 py-1 text-xs font-semibold text-white">
                          Tự cân bằng về 100%
                        </button>
                      )}
                    </div>
                    <button
                      onClick={saveGameConfig}
                      className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-zinc-950 hover:bg-amber-300"
                    >
                      Lưu cấu hình Tỷ lệ Game
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/5 p-5">
                  <div>
                    <h3 className="text-base font-bold text-white">Danh sách Sự kiện Voucher</h3>
                    <p className="text-sm text-zinc-300">Bật/tắt nhanh hoặc tạo sự kiện Flash Hunt tự động 24H.</p>
                  </div>
                  <button
                    onClick={() => runAutomation("/api/admin/vouchers/auto-flash-event", "Đã tự động tạo Flash Voucher 24H!")}
                    className="whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-500"
                  >
                    <Zap className="h-4 w-4" /> Tự động tạo Flash Event 24H
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {vouchers.map((v) => {
                    const pct = Math.min(100, Math.round((v.claimedCount / v.totalQuantity) * 100));
                    return (
                      <div key={v.id} className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 text-sm">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-rose-500/20 px-2.5 py-0.5 font-mono font-bold text-rose-300">{v.code}</span>
                            <span className="rounded bg-zinc-800 px-2.5 py-0.5 text-zinc-200">{v.eventTag}</span>
                          </div>
                          <p className="text-base font-bold text-white">{v.title}</p>
                          <p className="text-zinc-300">Đã săn: {v.claimedCount}/{v.totalQuantity} ({pct}%) · Đã dùng: {v.usedCount}</p>
                        </div>
                        <button
                          onClick={async () => {
                            await apiFetch(`/api/admin/vouchers/${v.id}/toggle`, { method: "PATCH" });
                            loadAll();
                          }}
                          className={`rounded-xl px-4 py-2 font-bold ${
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
                <div className="space-y-3">
                  {feedbacks.length === 0 ? (
                    <p className="text-sm text-zinc-400">Chưa có Feedback khách hàng.</p>
                  ) : (
                    feedbacks.map((f) => (
                      <div key={f.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-[15px]">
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
                <div className="space-y-3">
                  {tickets.length === 0 ? (
                    <p className="text-sm text-zinc-400">Chưa có yêu cầu hỗ trợ nào.</p>
                  ) : (
                    tickets.map((t) => (
                      <div key={t.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 text-[15px]">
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

          {/* TAB 5: REALTIME CHAT WITH STAFF */}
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

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-200">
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
                  <form onSubmit={createCategory} className="h-fit space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-[15px]">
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
