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
  LayoutGrid,
  ChevronDown,
  Ticket,
} from "lucide-react";
import { GinovaLogo } from "./GinovaLogo";
import { useAuth } from "@/context/AuthContext";
import { NotificationBell } from "./NotificationBell";

const NAV_CATEGORIES = [
  { label: "Điện thoại", href: "/home?category=dien-thoai", icon: <Smartphone className="h-5 w-5 text-sky-400" /> },
  { label: "Laptop", href: "/home?category=laptop", icon: <Laptop className="h-5 w-5 text-indigo-400" /> },
  { label: "Máy tính bảng", href: "/home?category=may-tinh-bang", icon: <Tablet className="h-5 w-5 text-cyan-400" /> },
  { label: "Đồng hồ thông minh", href: "/home?category=dong-ho-thong-minh", icon: <Watch className="h-5 w-5 text-amber-400" /> },
  { label: "Âm thanh", href: "/home?category=am-thanh", icon: <Headphones className="h-5 w-5 text-emerald-400" /> },
  { label: "Màn hình", href: "/home?category=man-hinh", icon: <Monitor className="h-5 w-5 text-purple-400" /> },
  { label: "Phụ kiện", href: "/home?category=phu-kien", icon: <Cable className="h-5 w-5 text-zinc-200" /> },
  { label: "Deal Hot", href: "/home?hot=true", icon: <Flame className="h-5 w-5 text-rose-400" /> },
];

export function Navbar() {
  const { user, cartCount, logout } = useAuth();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMenuOpen(false);
    router.push(query.trim() ? `/home?q=${encodeURIComponent(query.trim())}` : "/home");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-xl">
      <div className="relative mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/home" className="shrink-0">
            <GinovaLogo size={34} />
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:border-sky-400"
            >
              <LayoutGrid className="h-4 w-4 text-sky-400" />
              <span className="hidden sm:inline">Danh mục</span>
              <ChevronDown className={`h-4 w-4 transition ${menuOpen ? "rotate-180" : ""}`} />
            </button>

            {menuOpen && (
              <div
                onMouseLeave={() => setMenuOpen(false)}
                className="absolute left-0 top-full mt-2 w-[320px] rounded-2xl border border-zinc-700 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur-xl sm:w-[440px]"
              >
                <div className="grid grid-cols-2 gap-2">
                  {NAV_CATEGORIES.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/70 px-3.5 py-3 text-sm font-medium text-zinc-100 transition hover:border-sky-400/60 hover:bg-zinc-800"
                    >
                      {item.icon}
                      <span className="whitespace-nowrap">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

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
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25"
          >
            <Ticket className="h-4 w-4 shrink-0 text-rose-400" />
            <span className="hidden md:inline">Săn Voucher</span>
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:text-white"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="h-4 w-4 shrink-0 text-sky-400" />
            <span className="hidden lg:inline">Giỏ hàng</span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex shrink-0 items-center gap-2">
              <NotificationBell />
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-sky-400"
              >
                <UserIcon className="h-4 w-4 shrink-0 text-sky-400" />
                <span className="hidden md:inline max-w-[120px] truncate">{user.fullName}</span>
              </Link>
              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500"
              >
                <Package className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="hidden xl:inline">Đơn hàng</span>
              </Link>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="inline-flex shrink-0 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-2.5 text-zinc-300 transition hover:border-red-500/50 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-sky-400"
            >
              <UserIcon className="h-4 w-4 shrink-0" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
