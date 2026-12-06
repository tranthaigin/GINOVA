"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Headset,
  PackageCheck,
  PackageSearch,
  MessageSquare,
  UserCheck,
  LogOut,
  XCircle,
  CheckCircle2,
  Clock,
  Truck,
  ChevronLeft,
  ChevronRight,
  Search,
  PlayCircle,
  StopCircle,
  MessageSquareHeart,
  Ticket,
  Sparkles,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import {
  CustomerFeedbackItem,
  OrderView,
  PageResult,
  Product,
  StaffAttendanceItem,
  StaffPayrollItem,
  SupportTicket,
} from "@/types";
import { useAuth } from "@/context/AuthContext";
import { GinovaLogo } from "@/components/GinovaLogo";
import { NotificationBell } from "@/components/NotificationBell";
import { OpsChatPanel } from "@/components/OpsChatPanel";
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

interface StaffProfileData {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  todayAttendance: StaffAttendanceItem | null;
  monthWorkedDays: number;
  monthWorkedHours: number;
  resolvedTicketsCount: number;
  recentAttendance: StaffAttendanceItem[];
  payrolls: StaffPayrollItem[];
}

type StaffTab = "dashboard" | "tickets" | "orders" | "chat" | "products" | "profile";

const TICKET_MACROS = [
  "GINOVA đã tiếp nhận và đang kiểm tra chi tiết cho bạn.",
  "Đã xác nhận hỗ trợ đổi/bảo hành sản phẩm theo chính sách 1 đổi 1.",
  "Đã cập nhật thông tin giao hàng và chuyển đơn vị vận chuyển ưu tiên.",
];

const FEEDBACK_MACROS = [
  "Cảm ơn bạn đã tin tưởng GINOVA! Chúc bạn trải nghiệm sản phẩm thật tuyệt vời.",
  "GINOVA ghi nhận góp ý quý báu của bạn và đã chuyển bộ phận kỹ thuật cải thiện ngay.",
];

export default function StaffPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<StaffTab>("dashboard");
  const [csSubTab, setCsSubTab] = useState<"tickets" | "feedbacks" | "customers">("tickets");

  const [summary, setSummary] = useState<StaffSummary | null>(null);
  const [profile, setProfile] = useState<StaffProfileData | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [feedbacks, setFeedbacks] = useState<CustomerFeedbackItem[]>([]);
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
  const [err, setErr] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const t = new URLSearchParams(window.location.search).get("tab") as StaffTab | null;
      if (t) setTab(t);
    }
  }, []);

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
      const [s, prof, t, fb, o, pPage, c, v] = await Promise.all([
        apiFetch<StaffSummary>("/api/staff/summary"),
        apiFetch<StaffProfileData>("/api/staff/profile"),
        apiFetch<SupportTicket[]>("/api/staff/tickets"),
        apiFetch<CustomerFeedbackItem[]>("/api/staff/feedbacks").catch(() => []),
        apiFetch<OrderView[]>("/api/staff/orders"),
        apiFetch<PageResult<Product>>(`/api/staff/products?page=${prodPage}&size=20`),
        apiFetch<MaskedCustomer[]>("/api/staff/customers"),
        apiFetch<VoucherItem[]>("/api/staff/vouchers"),
      ]);
      setSummary(s);
      setProfile(prof);
      setTickets(t);
      setFeedbacks(fb);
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
    if (!authLoading && (!user || (user.role !== "STAFF" && user.role !== "ADMIN" && user.role !== "OWNER"))) {
      router.replace("/login");
      return;
    }
    if (user) loadAll();
  }, [user, authLoading, router]);

  const doCheckIn = async () => {
    setErr("");
    try {
      await apiFetch("/api/staff/attendance/check-in", {
        method: "POST",
        body: JSON.stringify({ shiftName: "CA SÁNG-CHIỀU" }),
      });
      setBanner("Check-in ca làm việc thành công! Chúc bạn ca trực hiệu quả.");
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể check-in.");
    }
  };

  const doCheckOut = async () => {
    setErr("");
    try {
      await apiFetch("/api/staff/attendance/check-out", {
        method: "POST",
        body: JSON.stringify({ note: "Hoàn thành ca hỗ trợ CSKH" }),
      });
      setBanner("Đã Check-out và ghi nhận giờ công hôm nay.");
      loadAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể check-out.");
    }
  };

  const updateTicket = async (id: number, status: string, presetNote?: string) => {
    const note = presetNote ?? window.prompt("Nhập nội dung phản hồi cho khách hàng:");
    if (note === null) return;
    await apiFetch(`/api/staff/tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, staffNote: note }),
    });
    setBanner("Đã cập nhật trạng thái ticket & gửi thông báo cho khách.");
    loadAll();
  };

  const replyFeedback = async (id: number, status: "REVIEWED" | "RESOLVED", presetReply?: string) => {
    const reply = presetReply ?? window.prompt("Nhập phản hồi cảm ơn / giải quyết:");
    if (!reply) return;
    await apiFetch(`/api/staff/feedbacks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, reply }),
    });
    setBanner("Đã phản hồi góp ý của khách hàng.");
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

  const searchCustomers = async () => {
    const res = await apiFetch<MaskedCustomer[]>(`/api/staff/customers?q=${encodeURIComponent(custQuery.trim())}`);
    setCustomers(res);
  };

  if (authLoading || !user) {
    return <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-base text-zinc-200">Đang tải không gian CSKH...</div>;
  }

  const todayAtt = profile?.todayAttendance;
  const isWorking = todayAtt && todayAtt.status === "WORKING";
  const newFeedbacksCount = feedbacks.filter((f) => f.status === "NEW").length;

  const navItems: { id: StaffTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "dashboard", label: "Tổng quan ca trực", icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    {
      id: "tickets",
      label: "CSKH & Feedback",
      icon: <Headset className="h-4 w-4 shrink-0" />,
      badge: (summary?.openTickets || 0) + newFeedbacksCount,
    },
    { id: "orders", label: "Đơn hàng & TT", icon: <PackageCheck className="h-4 w-4 shrink-0" />, badge: summary?.pendingOrders },
    { id: "chat", label: "Chat nội bộ", icon: <MessageSquare className="h-4 w-4 shrink-0" /> },
    { id: "products", label: "Kho & Voucher", icon: <PackageSearch className="h-4 w-4 shrink-0" /> },
    { id: "profile", label: "Hồ sơ & Lương", icon: <UserCheck className="h-4 w-4 shrink-0" /> },
  ];

  const visibleTickets = ticketFilter ? tickets.filter((t) => t.status === ticketFilter) : tickets;

  return (
    <div className="flex min-h-screen w-full bg-zinc-950 text-[15px] text-zinc-100">
      {/* Left Fixed Staff Sidebar */}
      <aside className="hidden w-[290px] shrink-0 flex-col justify-between border-r border-zinc-800 bg-zinc-950 p-5 lg:flex">
        <div className="space-y-6">
          <div className="px-2">
            <GinovaLogo size={32} />
            <span className="mt-2.5 inline-block rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-300">
              Staff Operations Hub
            </span>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-3 text-left text-[15px] font-medium transition ${
                  tab === item.id
                    ? "bg-indigo-500 font-bold text-white shadow-lg shadow-indigo-500/20"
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
                      tab === item.id ? "bg-white/20 text-white" : "bg-zinc-800 text-zinc-200"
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
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5">
            <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
            <p className="truncate text-xs text-zinc-400">{user.email}</p>
            <div className="mt-2.5 flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${isWorking ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"}`} />
              <span className="text-xs font-semibold text-zinc-200">
                {isWorking ? "Đang trong ca trực" : todayAtt?.checkOut ? "Đã hoàn tất ca hôm nay" : "Chưa check-in hôm nay"}
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 text-sm font-semibold text-zinc-200 hover:border-rose-500/50 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 overflow-x-hidden">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-950/90 px-6 py-4 backdrop-blur lg:px-8">
          <div>
            <h1 className="text-xl font-extrabold text-white sm:text-2xl">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="text-xs text-zinc-400">
              Không gian CSKH, Chấm công & Điều phối đơn hàng GINOVA
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!todayAtt ? (
              <button
                onClick={doCheckIn}
                className="whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400"
              >
                <PlayCircle className="h-4 w-4" /> Check-in vào ca
              </button>
            ) : isWorking ? (
              <button
                onClick={doCheckOut}
                className="whitespace-nowrap inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-200 transition hover:bg-amber-500/25"
              >
                <StopCircle className="h-4 w-4" /> Check-out kết ca
              </button>
            ) : (
              <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-300">
                ✓ Đủ công hôm nay ({todayAtt.workedHours}h)
              </span>
            )}
            <NotificationBell onNavigate={(url) => {
              const t = new URL("http://localhost" + url).searchParams.get("tab") as StaffTab | null;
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
                tab === item.id ? "bg-indigo-500 text-white" : "bg-zinc-900 text-zinc-300"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="w-full space-y-6 px-6 py-6 lg:px-8">
          {banner && (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3.5 text-sm font-medium text-emerald-200">
              <span>{banner}</span>
              <button onClick={() => setBanner("")} className="text-xs underline">Đóng</button>
            </div>
          )}
          {err && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-5 py-3.5 text-sm text-rose-200">
              {err}
            </div>
          )}

          {tab === "dashboard" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Ticket đang mở</span>
                    <Clock className="h-5 w-5 text-amber-400" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-white">{summary?.openTickets ?? 0}</p>
                  <button onClick={() => { setTab("tickets"); setCsSubTab("tickets"); }} className="mt-2 text-xs font-semibold text-sky-400 hover:underline">
                    Xử lý ngay →
                  </button>
                </div>
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Feedback mới</span>
                    <MessageSquareHeart className="h-5 w-5 text-rose-400" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-rose-400">{newFeedbacksCount}</p>
                  <button onClick={() => { setTab("tickets"); setCsSubTab("feedbacks"); }} className="mt-2 text-xs font-semibold text-rose-300 hover:underline">
                    Phản hồi khách →
                  </button>
                </div>
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Đơn chờ xác nhận</span>
                    <PackageCheck className="h-5 w-5 text-sky-400" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-sky-400">{summary?.pendingOrders ?? 0}</p>
                  <button onClick={() => setTab("orders")} className="mt-2 text-xs font-semibold text-sky-300 hover:underline">
                    Duyệt & đóng gói →
                  </button>
                </div>
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                  <div className="flex items-center justify-between text-sm text-zinc-300">
                    <span>Đơn đang giao</span>
                    <Truck className="h-5 w-5 text-emerald-400" />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-emerald-400">{summary?.shippingOrders ?? 0}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4">
                  <h2 className="text-lg font-bold text-white">Chấm công & Ca làm việc hôm nay</h2>
                  {todayAtt ? (
                    <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm">
                      <p className="font-bold text-emerald-300">{todayAtt.shiftName} · {todayAtt.status}</p>
                      <p className="text-zinc-300">Check-in: {todayAtt.checkIn ? new Date(todayAtt.checkIn).toLocaleTimeString("vi-VN") : "—"}</p>
                      <p className="text-zinc-300">Check-out: {todayAtt.checkOut ? new Date(todayAtt.checkOut).toLocaleTimeString("vi-VN") : "Đang làm việc"}</p>
                      <p className="text-zinc-200 font-semibold">Giờ công ghi nhận: {todayAtt.workedHours} giờ</p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                      Bạn chưa Check-in hôm nay. Nhấn nút <strong>Check-in vào ca</strong> ở góc trên bên phải để bắt đầu tính công và nhận phân bổ Ticket tự động.
                    </div>
                  )}
                </div>

                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-3">
                  <h2 className="text-lg font-bold text-white">Hiệu suất tháng của bạn</h2>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-2xl bg-zinc-950 p-4">
                      <p className="text-xs text-zinc-400">Ngày công</p>
                      <p className="mt-1 text-2xl font-extrabold text-white">{profile?.monthWorkedDays ?? 0}</p>
                    </div>
                    <div className="rounded-2xl bg-zinc-950 p-4">
                      <p className="text-xs text-zinc-400">Tổng giờ</p>
                      <p className="mt-1 text-2xl font-extrabold text-sky-400">{profile?.monthWorkedHours ?? 0}h</p>
                    </div>
                    <div className="rounded-2xl bg-zinc-950 p-4">
                      <p className="text-xs text-zinc-400">Ticket xong</p>
                      <p className="mt-1 text-2xl font-extrabold text-emerald-400">{profile?.resolvedTicketsCount ?? 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "tickets" && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
                <button
                  onClick={() => setCsSubTab("tickets")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${csSubTab === "tickets" ? "bg-indigo-500 text-white" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Ticket Hỗ trợ ({tickets.length})
                </button>
                <button
                  onClick={() => setCsSubTab("feedbacks")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${csSubTab === "feedbacks" ? "bg-rose-600 text-white" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Feedback Khách hàng ({feedbacks.length})
                </button>
                <button
                  onClick={() => setCsSubTab("customers")}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ${csSubTab === "customers" ? "bg-sky-500 text-zinc-950" : "bg-zinc-900 text-zinc-300"}`}
                >
                  Tra cứu Khách hàng (Ẩn PII)
                </button>
              </div>

              {csSubTab === "tickets" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {["", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((st) => (
                      <button
                        key={st || "ALL"}
                        onClick={() => setTicketFilter(st)}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                          ticketFilter === st ? "bg-indigo-500 text-white" : "border border-zinc-800 bg-zinc-900 text-zinc-300"
                        }`}
                      >
                        {st || "Tất cả"}
                      </button>
                    ))}
                  </div>

                  {visibleTickets.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-base text-zinc-400">
                      Không có ticket nào khớp bộ lọc.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {visibleTickets.map((t) => (
                        <div key={t.id} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <span className="font-mono text-sm font-bold text-sky-400">{t.ticketCode}</span>
                              <span className="ml-2.5 text-base font-bold text-white">{t.subject}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-200">{t.status}</span>
                              <button onClick={() => updateTicket(t.id, "RESOLVED")} className="rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30">
                                Nhập ghi chú & Hoàn tất
                              </button>
                              <button onClick={() => updateTicket(t.id, "CLOSED", "Đã đóng yêu cầu.")} className="rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-700">
                                Đóng nhanh
                              </button>
                            </div>
                          </div>
                          <p className="text-[15px] text-zinc-200">{t.message}</p>
                          {t.staffNote && <p className="rounded-xl bg-zinc-950 p-3 text-sm text-sky-300">Phản hồi: {t.staffNote}</p>}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400">
                              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Phản hồi nhanh 1 chạm:
                            </span>
                            {TICKET_MACROS.map((m, idx) => (
                              <button
                                key={idx}
                                onClick={() => updateTicket(t.id, "IN_PROGRESS", m)}
                                className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-200 hover:border-indigo-400"
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {csSubTab === "feedbacks" && (
                <div className="space-y-3">
                  {feedbacks.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-base text-zinc-400">
                      Chưa có Feedback khách hàng nào.
                    </div>
                  ) : (
                    feedbacks.map((f) => (
                      <div key={f.id} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="rounded bg-rose-500/20 px-2.5 py-0.5 text-xs font-bold text-rose-300">{f.category}</span>
                            <span className="ml-2 font-bold text-white">{f.title}</span>
                            <span className="ml-2 text-sm text-amber-300">{"★".repeat(f.rating)}</span>
                          </div>
                          <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-200">{f.status}</span>
                        </div>
                        <p className="text-sm text-zinc-300">Khách hàng: <strong className="text-white">{f.userName}</strong> {f.orderCode ? `· Đơn ${f.orderCode}` : ""}</p>
                        <p className="text-[15px] text-zinc-200">{f.content}</p>
                        {f.reply && (
                          <p className="rounded-xl bg-zinc-950 p-3 text-sm text-emerald-300">Đã phản hồi ({f.handledByName}): {f.reply}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {FEEDBACK_MACROS.map((macro, idx) => (
                            <button
                              key={idx}
                              onClick={() => replyFeedback(f.id, "RESOLVED", macro)}
                              className="rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-emerald-400"
                            >
                              ✓ {macro}
                            </button>
                          ))}
                          <button
                            onClick={() => replyFeedback(f.id, "RESOLVED")}
                            className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-zinc-950"
                          >
                            Nhập phản hồi riêng
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {csSubTab === "customers" && (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      value={custQuery}
                      onChange={(e) => setCustQuery(e.target.value)}
                      placeholder="Tìm khách hàng theo tên hoặc email..."
                      className="w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-[15px] text-white outline-none focus:border-indigo-400"
                    />
                    <button onClick={searchCustomers} className="rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-bold text-white">
                      Tra cứu
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                    <table className="w-full text-left text-[15px]">
                      <thead className="bg-zinc-900 text-sm text-zinc-200">
                        <tr>
                          <th className="p-3.5">ID</th>
                          <th className="p-3.5">Họ tên</th>
                          <th className="p-3.5">Email (ẩn)</th>
                          <th className="p-3.5">SĐT (ẩn)</th>
                          <th className="p-3.5">Xác thực</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                        {customers.map((c) => (
                          <tr key={c.id}>
                            <td className="p-3.5 text-zinc-400">#{c.id}</td>
                            <td className="p-3.5 font-semibold text-white">{c.fullName}</td>
                            <td className="p-3.5 text-zinc-300">{c.emailMasked}</td>
                            <td className="p-3.5 text-zinc-300">{c.phoneMasked || "—"}</td>
                            <td className="p-3.5 text-emerald-300">{c.emailVerified ? "Đã xác thực" : "Chưa"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <div className="relative min-w-[240px] flex-1 max-w-md">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    value={orderCode}
                    onChange={(e) => setOrderCode(e.target.value)}
                    placeholder="Nhập mã đơn (VD: GNV-...)"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-[15px] text-white outline-none focus:border-indigo-400"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-[15px] text-zinc-100"
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="PENDING">PENDING</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="PACKING">PACKING</option>
                  <option value="SHIPPING">SHIPPING</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
                <button onClick={searchOrders} className="rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-bold text-white">
                  Tra cứu đơn
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                <table className="w-full text-left text-[15px]">
                  <thead className="bg-zinc-900 text-sm text-zinc-200">
                    <tr>
                      <th className="whitespace-nowrap p-3.5">Mã đơn</th>
                      <th className="whitespace-nowrap p-3.5">Khách nhận</th>
                      <th className="whitespace-nowrap p-3.5">Thanh toán</th>
                      <th className="whitespace-nowrap p-3.5">Tổng tiền</th>
                      <th className="whitespace-nowrap p-3.5">Trạng thái</th>
                      <th className="whitespace-nowrap p-3.5">Xử lý nhanh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800 bg-zinc-950">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="p-3.5 font-mono font-bold text-sky-400">{o.orderCode}</td>
                        <td className="p-3.5">
                          <p className="font-semibold text-white">{o.receiverName}</p>
                          <p className="text-xs text-zinc-400">{o.receiverPhone}</p>
                        </td>
                        <td className="p-3.5">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            o.paymentStatus === "PAID" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                          }`}>
                            {o.paymentMethod} · {o.paymentStatus}
                          </span>
                        </td>
                        <td className="p-3.5 font-bold text-white">{formatVND(o.totalAmount)}</td>
                        <td className="p-3.5 font-semibold text-sky-300">{o.status}</td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value=""
                              onChange={(e) => e.target.value && advanceOrder(o.id, e.target.value)}
                              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100"
                            >
                              <option value="">Chuyển bước...</option>
                              <option value="CONFIRMED">Xác nhận</option>
                              <option value="PACKING">Đóng gói</option>
                              <option value="SHIPPING">Đang giao</option>
                              <option value="DELIVERED">Đã giao</option>
                            </select>
                            {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                              <button
                                onClick={() => assistCancelOrder(o.id)}
                                className="whitespace-nowrap inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Hỗ trợ hủy
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "chat" && <OpsChatPanel />}

          {tab === "products" && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <input
                  value={prodQuery}
                  onChange={(e) => setProdQuery(e.target.value)}
                  placeholder="Tìm tên máy, hãng để tư vấn khách..."
                  className="w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-[15px] text-white outline-none focus:border-indigo-400"
                />
                <button
                  onClick={() => {
                    setProdPage(0);
                    loadProductsPage(0, prodQuery).catch(() => {});
                  }}
                  className="rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-bold text-white"
                >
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
                      <tr key={p.id}>
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <img src={p.imageUrl || ""} alt={p.name} referrerPolicy="no-referrer" className="h-12 w-12 shrink-0 rounded-lg bg-white object-contain p-1" />
                            <span className="font-medium text-white">{p.name}</span>
                          </div>
                        </td>
                        <td className="p-3.5 font-mono text-sm text-zinc-400">{p.sku}</td>
                        <td className="p-3.5 text-sky-300">{p.brand}</td>
                        <td className="p-3.5 font-bold text-rose-400">{formatVND(p.price)}</td>
                        <td className="p-3.5">{p.stock} máy</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-200">
                <span>Trang <strong>{prodPage + 1}</strong> / {prodMeta.totalPages} · {prodMeta.totalElements} sản phẩm</span>
                <div className="flex gap-2">
                  <button
                    disabled={prodPage === 0}
                    onClick={() => {
                      const next = Math.max(0, prodPage - 1);
                      setProdPage(next);
                      loadProductsPage(next, prodQuery).catch(() => {});
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 font-semibold text-white disabled:opacity-40"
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
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 font-semibold text-white disabled:opacity-40"
                  >
                    Sau <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6">
                <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                  <Ticket className="h-5 w-5 text-rose-400" /> Mã Voucher đang chạy để tư vấn khách
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {vouchers.map((v) => (
                    <div key={v.id} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm">
                      <span className="font-mono font-bold text-rose-300">{v.code}</span>
                      <p className="mt-1 font-bold text-white">{v.title}</p>
                      <p className="text-xs text-zinc-400">Còn {Math.max(0, v.totalQuantity - v.claimedCount)} lượt</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "profile" && profile && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 space-y-2">
                  <span className="rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-300">{profile.role}</span>
                  <h2 className="text-xl font-extrabold text-white">{profile.fullName}</h2>
                  <p className="text-sm text-zinc-300">{profile.email}</p>
                  <p className="text-sm text-zinc-400">SĐT: {profile.phone || "Chưa cập nhật"}</p>
                  <div className="pt-3 border-t border-zinc-800 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-zinc-950 p-2.5">
                      <p className="text-zinc-400">Ngày công</p>
                      <p className="font-bold text-white text-base">{profile.monthWorkedDays}</p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 p-2.5">
                      <p className="text-zinc-400">Giờ làm</p>
                      <p className="font-bold text-sky-400 text-base">{profile.monthWorkedHours}h</p>
                    </div>
                    <div className="rounded-xl bg-zinc-950 p-2.5">
                      <p className="text-zinc-400">Ticket</p>
                      <p className="font-bold text-emerald-400 text-base">{profile.resolvedTicketsCount}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 lg:col-span-2">
                  <h2 className="mb-4 text-lg font-bold text-white">Bảng lương hàng tháng (Tự động tính bởi Admin)</h2>
                  {profile.payrolls.length === 0 ? (
                    <p className="text-sm text-zinc-400">Chưa có bảng lương nào được chốt trong hệ thống. Admin có thể chốt tự động cuối tháng.</p>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-zinc-950 text-zinc-300">
                          <tr>
                            <th className="p-3">Tháng</th>
                            <th className="p-3">Công / Giờ</th>
                            <th className="p-3">Lương cơ bản</th>
                            <th className="p-3">Thưởng KPI</th>
                            <th className="p-3">Khấu trừ</th>
                            <th className="p-3">Thực nhận</th>
                            <th className="p-3">Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                          {profile.payrolls.map((pr) => (
                            <tr key={pr.id}>
                              <td className="p-3 font-mono font-bold text-white">{pr.monthKey}</td>
                              <td className="p-3 text-zinc-300">{pr.workedDays}d · {pr.workedHours}h</td>
                              <td className="p-3">{formatVND(pr.baseSalary)}</td>
                              <td className="p-3 text-emerald-300">+{formatVND(pr.bonusAmount)}</td>
                              <td className="p-3 text-rose-300">-{formatVND(pr.deductionAmount)}</td>
                              <td className="p-3 font-extrabold text-sky-400">{formatVND(pr.netSalary)}</td>
                              <td className="p-3">
                                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                  pr.status === "PAID" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                                }`}>
                                  {pr.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6">
                <h2 className="mb-4 text-lg font-bold text-white">Lịch sử Chấm công</h2>
                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-950 text-zinc-300">
                      <tr>
                        <th className="p-3">Ngày</th>
                        <th className="p-3">Ca làm việc</th>
                        <th className="p-3">Check-in</th>
                        <th className="p-3">Check-out</th>
                        <th className="p-3">Số giờ</th>
                        <th className="p-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {profile.recentAttendance.map((a) => (
                        <tr key={a.id}>
                          <td className="p-3 font-mono text-white">{a.workDate}</td>
                          <td className="p-3">{a.shiftName}</td>
                          <td className="p-3 text-zinc-300">{a.checkIn ? new Date(a.checkIn).toLocaleTimeString("vi-VN") : "—"}</td>
                          <td className="p-3 text-zinc-300">{a.checkOut ? new Date(a.checkOut).toLocaleTimeString("vi-VN") : "—"}</td>
                          <td className="p-3 font-semibold text-sky-300">{a.workedHours}h</td>
                          <td className="p-3">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              a.status === "APPROVED" ? "bg-emerald-500/20 text-emerald-300" : a.status === "WORKING" ? "bg-sky-500/20 text-sky-300" : "bg-amber-500/20 text-amber-300"
                            }`}>
                              {a.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
