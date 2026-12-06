"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  MapPin,
  Ticket,
  Lock,
  Plus,
  Trash2,
  ShieldCheck,
  Award,
  ShoppingBag,
  MessageSquareHeart,
  Star,
  Crown,
  Sparkles,
  Gift,
  Coins,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { CustomerFeedbackItem, OrderView } from "@/types";
import { VoucherItem } from "@/app/vouchers/page";

interface AddressItem {
  id: number;
  label: string;
  receiverName: string;
  receiverPhone: string;
  address: string;
  defaultAddress: boolean;
}

interface VipTierSpec {
  level: number;
  name: string;
  minLoyaltyScore: number;
  perkSummary: string;
}

interface VipStatus {
  vipLevel: number;
  vipName: string;
  rewardPoints: number;
  loyaltyScore: number;
  nextVipLevel: number;
  nextVipScoreRequired: number;
  progressPercent: number;
  currentPerks: string;
  allTiers: VipTierSpec[];
}

interface PointTransaction {
  id: number;
  pointsDelta: number;
  source: string;
  description: string;
  createdAt: string;
}

interface ProfileOverview {
  fullName: string;
  email: string;
  phone: string | null;
  membershipTier: string;
  totalOrders: number;
  totalSpent: number;
  activeVouchers: number;
  feedbackCount: number;
  vip: VipStatus;
  pointHistory: PointTransaction[];
}

type ProfileTab = "vip" | "info" | "orders" | "vouchers" | "addresses" | "feedback" | "password";

const REDEEM_CATALOG = [
  { key: "VOUCHER_100K", title: "Voucher 100.000₫", desc: "Áp dụng đơn từ 1.000.000₫", cost: 300, badge: "Phổ biến" },
  { key: "VOUCHER_300K", title: "Voucher 300.000₫", desc: "Áp dụng đơn từ 3.000.000₫", cost: 800, badge: "Tiết kiệm" },
  { key: "VOUCHER_1TR", title: "Voucher 1.000.000₫", desc: "Áp dụng Flagship từ 10.000.000₫", cost: 2200, badge: "Cao cấp" },
];

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<ProfileTab>("vip");

  const [overview, setOverview] = useState<ProfileOverview | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [feedbacks, setFeedbacks] = useState<CustomerFeedbackItem[]>([]);

  const [label, setLabel] = useState("Nhà riêng");
  const [recvName, setRecvName] = useState("");
  const [recvPhone, setRecvPhone] = useState("");
  const [recvAddr, setRecvAddr] = useState("");
  const [isDefault, setIsDefault] = useState(true);

  const [fbCategory, setFbCategory] = useState("SERVICE");
  const [fbRating, setFbRating] = useState(5);
  const [fbTitle, setFbTitle] = useState("");
  const [fbContent, setFbContent] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const t = new URLSearchParams(window.location.search).get("tab") as ProfileTab | null;
      if (t) setTab(t);
    }
  }, []);

  const loadData = async () => {
    try {
      const [ov, v, a, o, f] = await Promise.all([
        apiFetch<ProfileOverview>("/api/users/me/summary").catch(() => null),
        apiFetch<VoucherItem[]>("/api/vouchers/my").catch(() => []),
        apiFetch<AddressItem[]>("/api/users/me/addresses").catch(() => []),
        apiFetch<OrderView[]>("/api/orders").catch(() => []),
        apiFetch<CustomerFeedbackItem[]>("/api/feedbacks/my").catch(() => []),
      ]);
      if (ov) {
        setOverview(ov);
        setFullName(ov.fullName);
        if (ov.phone) setPhone(ov.phone);
      }
      setVouchers(v);
      setAddresses(a);
      setOrders(o);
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
    if (user) {
      setFullName(user.fullName);
      setRecvName(user.fullName);
      loadData();
    }
  }, [user, authLoading, router]);

  const handleRedeem = async (rewardKey: string) => {
    setMsg("");
    setErr("");
    setRedeeming(rewardKey);
    try {
      const res = await apiFetch<{ remainingPoints: number; voucherCode: string; voucherTitle: string }>(
        "/api/users/me/points/redeem",
        {
          method: "POST",
          body: JSON.stringify({ rewardKey }),
        }
      );
      setMsg(`Đổi điểm thành công! Mã ${res.voucherCode} (${res.voucherTitle}) đã thêm vào ví.`);
      await loadData();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không đủ điểm để đổi quà.");
    } finally {
      setRedeeming(null);
    }
  };

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await apiFetch("/api/users/me/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName, phone }),
      });
      setMsg("Đã cập nhật thông tin cá nhân.");
      loadData();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Cập nhật thất bại.");
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await apiFetch("/api/users/me/addresses", {
        method: "POST",
        body: JSON.stringify({
          label,
          receiverName: recvName,
          receiverPhone: recvPhone,
          address: recvAddr,
          defaultAddress: isDefault,
        }),
      });
      setRecvPhone("");
      setRecvAddr("");
      setMsg("Đã lưu địa chỉ mới (mã hóa AES-256).");
      loadData();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể lưu địa chỉ.");
    }
  };

  const deleteAddress = async (id: number) => {
    await apiFetch(`/api/users/me/addresses/${id}`, { method: "DELETE" });
    loadData();
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await apiFetch("/api/feedbacks", {
        method: "POST",
        body: JSON.stringify({
          category: fbCategory,
          rating: fbRating,
          title: fbTitle,
          content: fbContent,
        }),
      });
      setFbTitle("");
      setFbContent("");
      setMsg("Đã gửi góp ý & cộng +50 điểm thưởng VIP vào tài khoản!");
      loadData();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Không thể gửi feedback.");
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await apiFetch("/api/users/me/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setMsg("Đã đổi mật khẩu thành công.");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Đổi mật khẩu thất bại.");
    }
  };

  if (authLoading || !user) return <div className="p-10 text-base text-zinc-200">Đang tải hồ sơ...</div>;

  const vip = overview?.vip;
  const vipLevel = vip?.vipLevel ?? 1;
  const heroGradient =
    vipLevel >= 9
      ? "from-zinc-900 via-amber-950/60 to-rose-950/60 border-amber-400/50"
      : vipLevel >= 6
      ? "from-zinc-900 via-emerald-950/50 to-sky-950/60 border-emerald-400/40"
      : vipLevel >= 4
      ? "from-zinc-900 via-amber-950/40 to-zinc-900 border-amber-500/40"
      : "from-zinc-900 via-sky-950/40 to-zinc-950 border-sky-500/35";

  const navItems: { id: ProfileTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "vip", label: "Hạng VIP 1–10 & Đổi điểm", icon: <Crown className="h-4 w-4 shrink-0 text-amber-400" /> },
    { id: "info", label: "Thông tin cá nhân", icon: <User className="h-4 w-4 shrink-0 text-sky-400" /> },
    { id: "orders", label: "Đơn hàng của tôi", icon: <ShoppingBag className="h-4 w-4 shrink-0 text-emerald-400" />, badge: orders.length },
    { id: "vouchers", label: "Kho Voucher", icon: <Ticket className="h-4 w-4 shrink-0 text-rose-400" />, badge: vouchers.filter((v) => !v.usedByMe).length },
    { id: "addresses", label: "Sổ địa chỉ", icon: <MapPin className="h-4 w-4 shrink-0 text-amber-400" />, badge: addresses.length },
    { id: "feedback", label: "Góp ý & Feedback", icon: <MessageSquareHeart className="h-4 w-4 shrink-0 text-pink-400" />, badge: feedbacks.length },
    { id: "password", label: "Bảo mật tài khoản", icon: <Lock className="h-4 w-4 shrink-0 text-zinc-300" /> },
  ];

  const initials = user.fullName.trim().split(/\s+/).slice(-2).map((w) => w[0]?.toUpperCase() || "").join("") || "U";

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* Top VIP Member Identity Card */}
      <section className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br p-6 sm:p-8 ${heroGradient}`}>
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="flex items-center gap-5 lg:col-span-7">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-amber-400/70 bg-gradient-to-br from-amber-400 to-rose-500 text-2xl font-extrabold text-zinc-950 shadow-xl">
              {initials}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-2xl font-extrabold text-white sm:text-3xl">{user.fullName}</h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1 text-xs font-extrabold text-zinc-950 shadow">
                  <Crown className="h-3.5 w-3.5" /> {vip?.vipName || "VIP 1 · Khởi Đầu"}
                </span>
              </div>
              <p className="truncate text-sm text-zinc-300">
                {user.email} · {user.authProvider} · <span className="text-emerald-300 font-semibold">Đã xác thực</span>
              </p>
              <p className="text-sm text-amber-200/90">
                <Sparkles className="mr-1 inline h-4 w-4 text-amber-300" />
                Đặc quyền hiện tại: <strong>{vip?.currentPerks || "Tích điểm mỗi đơn hàng & quay thưởng"}</strong>
              </p>
            </div>
          </div>

          {/* VIP Level Progress */}
          <div className="rounded-2xl border border-white/10 bg-black/35 p-5 backdrop-blur lg:col-span-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-white">Tiến trình lên VIP {vip?.nextVipLevel ?? 2}</span>
              <span className="font-mono font-bold text-amber-300">
                {vip?.loyaltyScore ?? 0} / {vip?.nextVipScoreRequired ?? 200} XP
              </span>
            </div>
            <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500 transition-all duration-500"
                style={{ width: `${vip?.progressPercent ?? 10}%` }}
              />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-white/5 p-2.5">
                <p className="text-[11px] text-zinc-400">Điểm khả dụng</p>
                <p className="text-lg font-extrabold text-amber-300">{vip?.rewardPoints ?? 150}</p>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <p className="text-[11px] text-zinc-400">Tổng chi tiêu</p>
                <p className="text-sm font-extrabold text-white">{formatVND(overview?.totalSpent || 0)}</p>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5">
                <p className="text-[11px] text-zinc-400">Đơn · Voucher</p>
                <p className="text-base font-extrabold text-sky-300">
                  {overview?.totalOrders ?? orders.length} · {vouchers.filter((v) => !v.usedByMe).length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {msg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3.5 text-sm font-medium text-emerald-200">
          <CheckCircle2 className="h-5 w-5 shrink-0" /> {msg}
        </div>
      )}
      {err && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-5 py-3.5 text-sm text-rose-200">
          {err}
        </div>
      )}

      {/* Left Sidebar Navigation + Full Right Workspace */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="space-y-1.5 lg:col-span-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-2xl px-4 py-3.5 text-left text-[15px] font-medium transition ${
                tab === item.id
                  ? "bg-sky-500 font-bold text-zinc-950 shadow-lg shadow-sky-500/15"
                  : "bg-zinc-900/50 text-zinc-200 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2.5">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${
                    tab === item.id ? "bg-zinc-950/20 text-zinc-950" : "bg-zinc-800 text-zinc-300"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {/* TAB 1: VIP 1-10 ROADMAP + POINT REDEEM + LEDGER */}
          {tab === "vip" && (
            <div className="space-y-8">
              {/* How to earn points strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-zinc-900/60 p-5">
                  <p className="flex items-center gap-2 font-bold text-white">
                    <ShoppingBag className="h-4 w-4 text-sky-400" /> Mua sắm tích điểm
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">+1 điểm / mỗi 100.000₫ giá trị đơn hàng & +30 điểm khi thanh toán Online.</p>
                </div>
                <div className="rounded-2xl bg-zinc-900/60 p-5">
                  <p className="flex items-center gap-2 font-bold text-white">
                    <Gift className="h-4 w-4 text-amber-400" /> Vòng quay mỗi ngày
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">+20 điểm mỗi lượt tham gia Vòng Quay Săn Voucher tại <Link href="/vouchers" className="text-sky-400 underline">Săn Voucher</Link>.</p>
                </div>
                <div className="rounded-2xl bg-zinc-900/60 p-5">
                  <p className="flex items-center gap-2 font-bold text-white">
                    <MessageSquareHeart className="h-4 w-4 text-rose-400" /> Góp ý nhận thưởng
                  </p>
                  <p className="mt-1 text-sm text-zinc-300">Cộng ngay +50 điểm thưởng khi gửi Feedback trải nghiệm dịch vụ GINOVA.</p>
                </div>
              </div>

              {/* Redeem Points for Vouchers */}
              <div className="space-y-4 border-t border-zinc-800 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
                      <Coins className="h-5 w-5 text-amber-400" /> Đổi Điểm Thưởng lấy Voucher
                    </h2>
                    <p className="text-sm text-zinc-400">Bạn đang có <strong className="text-amber-300">{vip?.rewardPoints ?? 150} điểm</strong> khả dụng.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {REDEEM_CATALOG.map((item) => {
                    const enough = (vip?.rewardPoints ?? 0) >= item.cost;
                    return (
                      <div key={item.key} className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                        <div>
                          <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                            {item.badge}
                          </span>
                          <h3 className="mt-3 text-lg font-extrabold text-white">{item.title}</h3>
                          <p className="mt-1 text-sm text-zinc-300">{item.desc}</p>
                        </div>
                        <div className="mt-5 flex items-center justify-between border-t border-zinc-800 pt-4">
                          <span className="font-mono text-base font-extrabold text-amber-400">{item.cost} điểm</span>
                          <button
                            type="button"
                            disabled={!enough || redeeming === item.key}
                            onClick={() => handleRedeem(item.key)}
                            className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-zinc-950 transition hover:bg-amber-300 disabled:bg-zinc-800 disabled:text-zinc-500"
                          >
                            {redeeming === item.key ? "Đang đổi..." : enough ? "Đổi ngay" : "Chưa đủ"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* VIP 1 - 10 Tier Ladder */}
              <div className="space-y-4 border-t border-zinc-800 pt-6">
                <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <Award className="h-5 w-5 text-sky-400" /> Lộ trình Thăng Hạng VIP 1 → VIP 10
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(vip?.allTiers || []).map((tier) => {
                    const unlocked = vipLevel >= tier.level;
                    const isCurrent = vipLevel === tier.level;
                    return (
                      <div
                        key={tier.level}
                        className={`rounded-2xl border p-4 transition ${
                          isCurrent
                            ? "border-amber-400 bg-amber-500/10"
                            : unlocked
                            ? "border-emerald-500/35 bg-emerald-500/5"
                            : "border-zinc-800 bg-zinc-900/40 opacity-75"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`font-extrabold ${isCurrent ? "text-amber-300" : unlocked ? "text-emerald-300" : "text-zinc-200"}`}>
                            {tier.name}
                          </span>
                          <span className="rounded-md bg-zinc-950 px-2.5 py-0.5 font-mono text-xs text-zinc-300">
                            {isCurrent ? "Cấp hiện tại" : unlocked ? "✓ Đã mở" : `${tier.minLoyaltyScore.toLocaleString("vi-VN")} XP`}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-zinc-300">{tier.perkSummary}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Point History */}
              <div className="space-y-3 border-t border-zinc-800 pt-6">
                <h2 className="text-lg font-bold text-white">Lịch sử tích & đổi điểm thưởng</h2>
                <div className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/50">
                  {(overview?.pointHistory || []).length === 0 ? (
                    <p className="p-6 text-sm text-zinc-400">Chưa có giao dịch điểm thưởng.</p>
                  ) : (
                    overview?.pointHistory.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                        <div>
                          <p className="font-semibold text-white">{tx.description}</p>
                          <p className="text-xs text-zinc-400">{tx.source} · {new Date(tx.createdAt).toLocaleString("vi-VN")}</p>
                        </div>
                        <span className={`font-mono text-base font-extrabold ${tx.pointsDelta >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                          {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PERSONAL INFO */}
          {tab === "info" && (
            <form onSubmit={updateProfile} className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8 text-[15px]">
              <h2 className="text-xl font-bold text-white">Thông tin cá nhân</h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-zinc-200">Họ và tên</label>
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400" />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-zinc-200">Số điện thoại liên hệ</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxx" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400" />
                </div>
              </div>
              <button type="submit" className="rounded-xl bg-sky-500 px-6 py-3 text-[15px] font-bold text-zinc-950 hover:bg-sky-400">
                Lưu thay đổi
              </button>
            </form>
          )}

          {/* TAB 3: ORDERS */}
          {tab === "orders" && (
            <div className="space-y-3">
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-base text-zinc-300">
                  Bạn chưa có đơn hàng nào. <Link href="/home" className="text-sky-400 underline">Mua sắm ngay</Link>
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 text-[15px]">
                    <div>
                      <Link href={`/orders/${o.orderCode}`} className="font-mono font-extrabold text-sky-400 hover:underline">
                        {o.orderCode}
                      </Link>
                      <p className="mt-1 text-sm text-zinc-300">
                        {o.items.length} sản phẩm · {o.paymentMethod} ({o.paymentStatus}) · <strong>{o.status}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-rose-400">{formatVND(o.totalAmount)}</span>
                      <Link href={`/orders/${o.orderCode}`} className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-white hover:border-sky-400">
                        Chi tiết <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: VOUCHERS */}
          {tab === "vouchers" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-base text-zinc-300">Các mã giảm giá trong ví của bạn:</p>
                <Link href="/vouchers" className="text-sm font-bold text-rose-400 hover:underline">
                  + Săn & Quay thêm Voucher
                </Link>
              </div>
              {vouchers.length === 0 ? (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-base text-zinc-300">
                  Kho voucher trống. <Link href="/vouchers" className="text-rose-400 underline">Đi săn ngay!</Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {vouchers.map((v) => (
                    <div key={v.id} className="flex items-center justify-between rounded-2xl border border-zinc-700 bg-zinc-900 p-5">
                      <div>
                        <span className="rounded bg-rose-500/20 px-2.5 py-0.5 font-mono text-xs font-bold text-rose-300">{v.code}</span>
                        <h3 className="mt-2 text-base font-bold text-white">{v.title}</h3>
                        <p className="text-sm text-zinc-300">Đơn tối thiểu {formatVND(v.minOrderAmount)}</p>
                      </div>
                      {v.usedByMe ? (
                        <span className="text-sm text-zinc-400">Đã dùng</span>
                      ) : (
                        <Link href="/cart" className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-zinc-950">
                          Dùng ngay
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ADDRESSES */}
          {tab === "addresses" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                {addresses.map((a) => (
                  <div key={a.id} className="flex items-start justify-between rounded-2xl border border-zinc-700 bg-zinc-900 p-5 text-[15px]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-sky-500/20 px-2.5 py-0.5 text-xs font-bold text-sky-300">{a.label}</span>
                        {a.defaultAddress && <span className="text-xs font-semibold text-emerald-300">Mặc định</span>}
                      </div>
                      <p className="mt-2 font-bold text-white">{a.receiverName} · {a.receiverPhone}</p>
                      <p className="mt-1 text-sm text-zinc-300">{a.address}</p>
                    </div>
                    <button onClick={() => deleteAddress(a.id)} className="text-zinc-400 hover:text-red-400">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={addAddress} className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 text-[15px]">
                <h3 className="text-lg font-bold text-white">Thêm địa chỉ giao hàng mới</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">Nhãn</label>
                    <input required value={label} onChange={(e) => setLabel(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-zinc-300">Người nhận</label>
                    <input required value={recvName} onChange={(e) => setRecvName(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">Số điện thoại</label>
                  <input required value={recvPhone} onChange={(e) => setRecvPhone(e.target.value)} placeholder="09xxxxxxxx" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">Địa chỉ chi tiết</label>
                  <textarea required rows={2} value={recvAddr} onChange={(e) => setRecvAddr(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                </div>
                <label className="flex items-center gap-2 text-sm text-zinc-200">
                  <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="accent-sky-500" /> Đặt làm mặc định
                </label>
                <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 font-bold text-zinc-950 hover:bg-sky-400">
                  <Plus className="h-4 w-4" /> Lưu địa chỉ
                </button>
              </form>
            </div>
          )}

          {/* TAB 6: FEEDBACK */}
          {tab === "feedback" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form onSubmit={submitFeedback} className="h-fit space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 text-[15px]">
                <h3 className="text-lg font-bold text-white">Gửi Feedback (+50 điểm VIP)</h3>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">Chủ đề</label>
                  <select value={fbCategory} onChange={(e) => setFbCategory(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white">
                    <option value="SERVICE">Chất lượng dịch vụ</option>
                    <option value="PRODUCT">Sản phẩm chính hãng</option>
                    <option value="DELIVERY">Giao hàng 2H</option>
                    <option value="SUPPORT">Nhân viên CSKH</option>
                    <option value="SYSTEM">Website & Thanh toán</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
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
                <input required value={fbTitle} onChange={(e) => setFbTitle(e.target.value)} placeholder="Tiêu đề góp ý" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                <textarea required rows={3} value={fbContent} onChange={(e) => setFbContent(e.target.value)} placeholder="Nội dung góp ý chi tiết..." className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
                <button type="submit" className="rounded-xl bg-rose-600 px-6 py-3 font-bold text-white hover:bg-rose-500">
                  Gửi góp ý & Nhận +50 điểm
                </button>
              </form>

              <div className="space-y-3">
                {feedbacks.length === 0 ? (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
                    Bạn chưa gửi góp ý nào.
                  </div>
                ) : (
                  feedbacks.map((f) => (
                    <div key={f.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 text-[15px]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{f.title}</span>
                        <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-amber-300">{"★".repeat(f.rating)} · {f.status}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-zinc-300">{f.content}</p>
                      {f.reply && (
                        <p className="mt-2 rounded-xl bg-zinc-950 p-3 text-sm text-emerald-300">
                          Phản hồi từ {f.handledByName || "GINOVA"}: {f.reply}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 7: PASSWORD / SECURITY */}
          {tab === "password" && (
            <div className="space-y-5 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 sm:p-8 text-[15px]">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-emerald-400" />
                <div>
                  <h2 className="text-xl font-bold text-white">Bảo mật tài khoản</h2>
                  <p className="text-sm text-zinc-400">Phương thức đăng nhập hiện tại: {user.authProvider}</p>
                </div>
              </div>
              <form onSubmit={changePassword} className="max-w-lg space-y-4 pt-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-zinc-200">Mật khẩu hiện tại</label>
                  <input required type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none focus:border-sky-400" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-zinc-200">Mật khẩu mới (8+ ký tự, gồm hoa, thường, số)</label>
                  <input required type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none focus:border-sky-400" />
                </div>
                <button type="submit" className="rounded-xl bg-sky-500 px-6 py-3 font-bold text-zinc-950 hover:bg-sky-400">
                  Cập nhật mật khẩu
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
