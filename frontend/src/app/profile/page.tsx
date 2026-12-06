"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, MapPin, Ticket, Lock, Plus, Trash2, ShieldCheck } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { VoucherItem } from "@/app/vouchers/page";

interface AddressItem {
  id: number;
  label: string;
  receiverName: string;
  receiverPhone: string;
  address: string;
  defaultAddress: boolean;
}

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"info" | "vouchers" | "addresses" | "password">("info");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);

  // Address form
  const [label, setLabel] = useState("Nhà riêng");
  const [recvName, setRecvName] = useState("");
  const [recvPhone, setRecvPhone] = useState("");
  const [recvAddr, setRecvAddr] = useState("");
  const [isDefault, setIsDefault] = useState(true);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadData = async () => {
    try {
      const [v, a] = await Promise.all([
        apiFetch<VoucherItem[]>("/api/vouchers/my"),
        apiFetch<AddressItem[]>("/api/users/me/addresses"),
      ]);
      setVouchers(v);
      setAddresses(a);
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

  if (authLoading || !user) return <div className="p-10 text-sm text-zinc-300">Đang tải hồ sơ...</div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-700/80 bg-zinc-900/90 p-5">
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">{user.fullName}</h1>
          <p className="text-sm text-zinc-300">
            {user.email} · Vai trò: <span className="font-semibold text-sky-300">{user.role}</span> · Đăng nhập: {user.authProvider}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-300">
          <ShieldCheck className="h-4 w-4" /> Tài khoản đã xác thực
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3 text-sm font-medium">
        <button onClick={() => setTab("info")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "info" ? "bg-sky-500 text-zinc-950 font-semibold" : "bg-zinc-900 text-zinc-200"}`}>
          <User className="h-4 w-4" /> Thông tin cá nhân
        </button>
        <button onClick={() => setTab("vouchers")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "vouchers" ? "bg-sky-500 text-zinc-950 font-semibold" : "bg-zinc-900 text-zinc-200"}`}>
          <Ticket className="h-4 w-4" /> Kho Voucher ({vouchers.filter((v) => !v.usedByMe).length})
        </button>
        <button onClick={() => setTab("addresses")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "addresses" ? "bg-sky-500 text-zinc-950 font-semibold" : "bg-zinc-900 text-zinc-200"}`}>
          <MapPin className="h-4 w-4" /> Sổ địa chỉ ({addresses.length})
        </button>
        <button onClick={() => setTab("password")} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 ${tab === "password" ? "bg-sky-500 text-zinc-950 font-semibold" : "bg-zinc-900 text-zinc-200"}`}>
          <Lock className="h-4 w-4" /> Đổi mật khẩu
        </button>
      </div>

      {msg && <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-2.5 text-sm text-red-200">{err}</div>}

      {tab === "info" && (
        <form onSubmit={updateProfile} className="max-w-lg space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-[15px]">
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

      {tab === "vouchers" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-zinc-300">Các mã giảm giá bạn đã săn được:</p>
            <Link href="/vouchers" className="text-sm font-semibold text-rose-400 hover:underline">
              + Săn thêm Voucher
            </Link>
          </div>
          {vouchers.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-300">
              Kho voucher trống. <Link href="/vouchers" className="text-rose-400 underline">Đi săn ngay!</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {vouchers.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-2xl border border-zinc-700 bg-zinc-900 p-4">
                  <div>
                    <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-xs font-bold text-rose-300">{v.code}</span>
                    <h3 className="mt-1.5 text-sm font-bold text-white">{v.title}</h3>
                    <p className="text-xs text-zinc-300">Đơn tối thiểu {formatVND(v.minOrderAmount)}</p>
                  </div>
                  {v.usedByMe ? (
                    <span className="text-xs text-zinc-400">Đã dùng</span>
                  ) : (
                    <Link href="/cart" className="rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-zinc-950">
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
              <div key={a.id} className="flex items-start justify-between rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-sky-300">{a.label}</span>
                    {a.defaultAddress && <span className="text-xs text-emerald-300">Mặc định</span>}
                  </div>
                  <p className="mt-1.5 font-semibold text-white">{a.receiverName} · {a.receiverPhone}</p>
                  <p className="mt-0.5 text-xs text-zinc-300">{a.address}</p>
                </div>
                <button onClick={() => deleteAddress(a.id)} className="text-zinc-400 hover:text-red-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={addAddress} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 text-sm">
            <h3 className="font-bold text-white inline-flex items-center gap-1.5"><Plus className="h-4 w-4 text-sky-400" /> Thêm địa chỉ giao hàng</h3>
            <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nhãn (Nhà riêng / Công ty)" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-white" />
            <input required value={recvName} onChange={(e) => setRecvName(e.target.value)} placeholder="Tên người nhận" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-white" />
            <input required value={recvPhone} onChange={(e) => setRecvPhone(e.target.value)} placeholder="Số điện thoại (09xxxxxxxx)" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-white" />
            <textarea required rows={2} value={recvAddr} onChange={(e) => setRecvAddr(e.target.value)} placeholder="Địa chỉ chi tiết" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-white" />
            <label className="flex items-center gap-2 text-xs text-zinc-200">
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="accent-sky-500" />
              Đặt làm địa chỉ mặc định
            </label>
            <button type="submit" className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400">
              Lưu địa chỉ
            </button>
          </form>
        </div>
      )}

      {tab === "password" && (
        <form onSubmit={changePassword} className="max-w-lg space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-sm">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">Mật khẩu hiện tại</label>
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white outline-none focus:border-sky-400" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">Mật khẩu mới (ít nhất 8 ký tự, gồm Hoa + thường + số)</label>
            <input type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-white outline-none focus:border-sky-400" />
          </div>
          <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400">
            Cập nhật mật khẩu
          </button>
        </form>
      )}
    </div>
  );
}
