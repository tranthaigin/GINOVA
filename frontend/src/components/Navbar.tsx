"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  ShieldCheck,
  Headset,
  Package,
  LogOut,
  User as UserIcon,
  Smartphone,
  Laptop,
  Headphones,
  Flame,
  PhoneCall,
  Ticket,
} from "lucide-react";
import { GinovaLogo } from "./GinovaLogo";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const { user, cartCount, logout } = useAuth();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(query.trim() ? `/?q=${encodeURIComponent(query.trim())}` : "/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-xl">
      {/* Top utility bar */}
      <div className="border-b border-zinc-800/80 bg-zinc-950 text-xs text-zinc-200">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-100">
              <PhoneCall className="h-3.5 w-3.5 text-sky-400" /> Hotline: <strong className="text-white">1800 6868</strong>
            </span>
            <span className="hidden sm:inline text-zinc-300">· Giao nhanh 2H nội thành · Thu cũ đổi mới trợ giá cao</span>
          </div>
          <div className="flex items-center gap-4 text-zinc-200">
            <Link href="/orders" className="hover:text-white">Tra cứu đơn hàng</Link>
            <Link href="/orders#support" className="hidden sm:inline hover:text-white">Chính sách bảo hành</Link>
          </div>
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <GinovaLogo size={32} />
        </Link>

        <nav className="hidden items-center gap-1 text-sm font-medium text-zinc-100 xl:flex">
          <Link href="/?category=dien-thoai" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 transition hover:bg-zinc-900 hover:text-white">
            <Smartphone className="h-3.5 w-3.5 text-sky-400" /> Điện thoại
          </Link>
          <Link href="/?category=laptop" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 transition hover:bg-zinc-900 hover:text-white">
            <Laptop className="h-3.5 w-3.5 text-indigo-400" /> Laptop
          </Link>
          <Link href="/?category=may-tinh-bang" className="rounded-lg px-2.5 py-2 transition hover:bg-zinc-900 hover:text-white">
            Tablet
          </Link>
          <Link href="/?category=dong-ho-thong-minh" className="rounded-lg px-2.5 py-2 transition hover:bg-zinc-900 hover:text-white">
            Đồng hồ
          </Link>
          <Link href="/?category=am-thanh" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 transition hover:bg-zinc-900 hover:text-white">
            <Headphones className="h-3.5 w-3.5 text-emerald-400" /> Âm thanh
          </Link>
          <Link href="/?category=man-hinh" className="rounded-lg px-2.5 py-2 transition hover:bg-zinc-900 hover:text-white">
            Màn hình
          </Link>
          <Link href="/?category=phu-kien" className="rounded-lg px-2.5 py-2 transition hover:bg-zinc-900 hover:text-white">
            Phụ kiện
          </Link>
          <Link href="/vouchers" className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-2 font-semibold text-rose-300 transition hover:bg-rose-500/25">
            <Ticket className="h-3.5 w-3.5" /> Săn Voucher
          </Link>
        </nav>

        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bạn cần tìm máy gì? (iPhone 18, S26, ROG...)"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2 pl-10 pr-4 text-sm text-white placeholder-zinc-400 outline-none transition focus:border-sky-400"
          />
        </form>

        <div className="flex items-center gap-2">
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-400 transition hover:bg-sky-500/20"
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden xl:inline">Quản trị</span>
            </Link>
          )}
          {(user?.role === "STAFF" || user?.role === "ADMIN") && (
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
            >
              <Headset className="h-4 w-4" />
              <span className="hidden xl:inline">CSKH</span>
            </Link>
          )}

          <Link
            href="/cart"
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:text-white"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="h-4 w-4 text-sky-400" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:border-sky-500/50"
              >
                <UserIcon className="h-4 w-4 text-sky-400" />
                <span className="hidden md:inline max-w-[110px] truncate">{user.fullName}</span>
              </Link>
              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:border-zinc-700"
              >
                <Package className="h-4 w-4 text-emerald-400" />
                <span className="hidden lg:inline">Đơn hàng</span>
              </Link>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="inline-flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-sky-400"
            >
              <UserIcon className="h-4 w-4" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
