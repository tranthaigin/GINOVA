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

interface ProfileOverview {
  fullName: string;
  email: string;
  phone: string | null;
  membershipTier: string;
  totalOrders: number;
  totalSpent: number;
  activeVouchers: number;
  feedbackCount: number;
}

type ProfileTab = "info" | "orders" | "vouchers" | "addresses" | "feedback" | "password";

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<ProfileTab>("info");

  const [overview, setOverview] = useState<ProfileOverview | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [feedbacks, setFeedbacks] = useState<CustomerFeedbackItem[]>([]);

  // Address form
  const [label, setLabel] = useState("Nhà riêng");
  const [recvName, setRecvName] = useState("");
  const [recvPhone, setRecvPhone] = useState("");
  const [recvAddr, setRecvAddr] = useState("");
  const [isDefault, setIsDefault] = useState(true);

  // Feedback form
  const [fbCategory, setFbCategory] = useState("SERVICE");
  const [fbRating, setFbRating] = useState(5);
  const [fbTitle, setFbTitle] = useState("");
  const [fbContent, setFbContent] = useState("");

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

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
      setMsg("Đã gửi góp ý đến đội ngũ CSKH & Quản trị GINOVA!");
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

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header + Membership Stats */}
      <div className="rounded-3xl border border-zinc-700/80 bg-gradient-to-r from-zinc-900 via-zinc-900 to-sky-950/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{user.fullName}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-extrabold text-amber-300">
                <Award className="h-3.5 w-3.5" /> HẠNG {overview?.membershipTier || "BẠC"}
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-300">
              {user.email} · Đăng nhập: {user.authProvider}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" /> Tài khoản đã xác thực
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-xs text-zinc-400">Tổng đã chi tiêu</p>
            <p className="mt-1 text-lg font-extrabold text-rose-400">{formatVND(overview?.totalSpent || 0)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-xs text-zinc-400">Đơn hàng đã đặt</p>
            <p className="mt-1 text-lg font-extrabold text-white">{overview?.totalOrders ?? orders.length} đơn</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-xs text-zinc-400">Voucher chưa dùng</p>
            <p className="mt-1 text-lg font-extrabold text-sky-400">{vouchers.filter((v) => !v.usedByMe).length} mã</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-xs text-zinc-400">Sổ địa chỉ & Góp ý</p>
            <p className="mt-1 text-lg font-extrabold text-emerald-400">{addresses.length} ĐC · {feedbacks.length} Feedback</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-4 text-[15px] font-medium">
        {[
          { id: "info" as const, label: "Thông tin cá nhân", icon: User },
          { id: "orders" as const, label: `Đơn hàng (${orders.length})`, icon: ShoppingBag },
          { id: "vouchers" as const, label: `Kho Voucher (${vouchers.filter((v) => !v.usedByMe).length})`, icon: Ticket },
          { id: "addresses" as const, label: `Sổ địa chỉ (${addresses.length})`, icon: MapPin },
          { id: "feedback" as const, label: `Feedback (${feedbacks.length})`, icon: MessageSquareHeart },
          { id: "password" as const, label: "Đổi mật khẩu", icon: Lock },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap inline-flex items-center gap-2 rounded-xl px-4 py-2.5 transition ${
                tab === item.id ? "bg-sky-500 text-zinc-950 font-bold" : "bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
              }`}
            >
              <Icon className="h-4 w-4" /> {item.label}
            </button>
          );
        })}
      </div>

      {msg && <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">{err}</div>}

      {tab === "info" && (
        <form onSubmit={updateProfile} className="max-w-xl space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 text-[15px]">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">Họ và tên</label>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-200">Số điện thoại liên hệ</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxx" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400" />
          </div>
          <button type="submit" className="rounded-xl bg-sky-500 px-6 py-3 text-[15px] font-bold text-zinc-950 hover:bg-sky-400">
            Lưu thay đổi
          </button>
        </form>
      )}

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-base text-zinc-300">
              Bạn chưa có đơn hàng nào.
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 text-[15px]">
                <div>
                  <Link href={`/orders/${o.orderCode}`} className="font-mono font-extrabold text-sky-400 hover:underline">
                    {o.orderCode}
                  </Link>
                  <p className="mt-1 text-sm text-zinc-300">
                    {o.items.length} sản phẩm · {o.paymentMethod} ({o.paymentStatus}) · Trạng thái: <strong>{o.status}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-rose-400">{formatVND(o.totalAmount)}</span>
                  <Link href={`/orders/${o.orderCode}`} className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-white hover:border-sky-400">
                    Xem chi tiết
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "vouchers" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-base text-zinc-300">Các mã giảm giá bạn đã săn được:</p>
            <Link href="/vouchers" className="text-sm font-bold text-rose-400 hover:underline">
              + Quay vòng quay / Săn thêm Voucher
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
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Nhãn địa chỉ</label>
                <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nhà riêng / Công ty" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">Tên người nhận</label>
                <input required value={recvName} onChange={(e) => setRecvName(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Số điện thoại nhận hàng</label>
              <input required value={recvPhone} onChange={(e) => setRecvPhone(e.target.value)} placeholder="09xxxxxxxx" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Địa chỉ chi tiết</label>
              <textarea required rows={2} value={recvAddr} onChange={(e) => setRecvAddr(e.target.value)} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white" />
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-200">
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="accent-sky-500" /> Đặt làm địa chỉ mặc định
            </label>
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-6 py-3 font-bold text-zinc-950 hover:bg-sky-400">
              <Plus className="h-4 w-4" /> Lưu địa chỉ
            </button>
          </form>
        </div>
      )}

      {tab === "feedback" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form onSubmit={submitFeedback} className="h-fit space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 text-[15px]">
            <h3 className="text-lg font-bold text-white">Gửi Feedback cho GINOVA</h3>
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
              <span className="text-sm text-zinc-300">Chấm điểm:</span>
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
              Gửi góp ý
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

      {tab === "password" && (
        <form onSubmit={changePassword} className="max-w-xl space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 text-[15px]">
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
      )}
    </div>
  );
}
