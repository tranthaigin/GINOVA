"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Package,
  LogOut,
  User as UserIcon,
  Smartphone,
  Laptop,
  Tablet,
  Watch,
  Headphones,
  Monitor,
  Cable,
  Flame,
  PhoneCall,
  Ticket,
} from "lucide-react";
import { GinovaLogo } from "./GinovaLogo";
import { useAuth } from "@/context/AuthContext";

const NAV_CATEGORIES = [
  { label: "Điện thoại", href: "/home?category=dien-thoai", icon: <Smartphone className="h-3.5 w-3.5 text-sky-400" /> },
  { label: "Laptop", href: "/home?category=laptop", icon: <Laptop className="h-3.5 w-3.5 text-indigo-400" /> },
  { label: "Máy tính bảng", href: "/home?category=may-tinh-bang", icon: <Tablet className="h-3.5 w-3.5 text-cyan-400" /> },
  { label: "Đồng hồ", href: "/home?category=dong-ho-thong-minh", icon: <Watch className="h-3.5 w-3.5 text-amber-400" /> },
  { label: "Âm thanh", href: "/home?category=am-thanh", icon: <Headphones className="h-3.5 w-3.5 text-emerald-400" /> },
  { label: "Màn hình", href: "/home?category=man-hinh", icon: <Monitor className="h-3.5 w-3.5 text-purple-400" /> },
  { label: "Phụ kiện", href: "/home?category=phu-kien", icon: <Cable className="h-3.5 w-3.5 text-zinc-300" /> },
  { label: "Deal Hot", href: "/home?hot=true", icon: <Flame className="h-3.5 w-3.5 text-rose-400" />, hot: true },
];

export function Navbar() {
  const { user, cartCount, logout } = useAuth();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(query.trim() ? `/home?q=${encodeURIComponent(query.trim())}` : "/home");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/95 backdrop-blur-xl">
      {/* Top utility bar */}
      <div className="border-b border-zinc-900 bg-zinc-950 text-xs text-zinc-200">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4 whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 text-zinc-100">
              <PhoneCall className="h-3.5 w-3.5 text-sky-400" /> Hotline: <strong className="text-white">1800 6868</strong>
            </span>
            <span className="hidden md:inline text-zinc-300">· Giao nhanh 2H nội thành · Thu cũ đổi mới trợ giá cao</span>
          </div>
          <div className="flex items-center gap-4 whitespace-nowrap text-zinc-200">
            <Link href="/orders" className="hover:text-white">Tra cứu đơn hàng</Link>
            <Link href="/orders#support" className="hidden sm:inline hover:text-white">Chính sách bảo hành</Link>
          </div>
        </div>
      </div>

      {/* Row 1: Logo + Wide Search + Actions */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/home" className="shrink-0">
          <GinovaLogo size={32} />
        </Link>

        <form onSubmit={handleSearch} className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm điện thoại, laptop, phụ kiện chính hãng..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-400 outline-none transition focus:border-sky-400"
          />
        </form>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/vouchers"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
          >
            <Ticket className="h-4 w-4 shrink-0 text-rose-400" />
            <span className="hidden sm:inline">Săn Voucher</span>
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500 hover:text-white"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="h-4 w-4 shrink-0 text-sky-400" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-sky-400"
              >
                <UserIcon className="h-4 w-4 shrink-0 text-sky-400" />
                <span className="hidden md:inline max-w-[120px] truncate">{user.fullName}</span>
              </Link>
              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500"
              >
                <Package className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="hidden lg:inline">Đơn hàng</span>
              </Link>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="inline-flex shrink-0 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 transition hover:border-red-500/50 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-sky-400"
            >
              <UserIcon className="h-4 w-4 shrink-0" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>
      </div>

      {/* Row 2: Clean Single-line Category Bar (no wrapping) */}
      <div className="border-t border-zinc-900 bg-zinc-950/90">
        <nav className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 text-[13px] font-medium text-zinc-200 sm:px-6">
          {NAV_CATEGORIES.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
                item.hot
                  ? "text-rose-300 hover:bg-rose-500/15"
                  : "hover:bg-zinc-900 hover:text-white"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
