"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, ShieldCheck, Headset, Package, LogOut, User as UserIcon } from "lucide-react";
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
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <GinovaLogo size={32} />
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-400 md:flex">
          <Link href="/?category=dien-thoai" className="transition hover:text-white">
            Điện thoại
          </Link>
          <Link href="/?category=laptop" className="transition hover:text-white">
            Laptop
          </Link>
          <Link href="/?category=phu-kien" className="transition hover:text-white">
            Phụ kiện
          </Link>
        </nav>

        <form onSubmit={handleSearch} className="relative hidden max-w-xs flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm iPhone, ROG, Logitech..."
            className="w-full rounded-full border border-zinc-800 bg-zinc-900/90 py-1.5 pl-9 pr-4 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-sky-500"
          />
        </form>

        <div className="flex items-center gap-2 sm:gap-3">
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-400 transition hover:bg-sky-500/20"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          {(user?.role === "STAFF" || user?.role === "ADMIN") && (
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20"
            >
              <Headset className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSKH</span>
            </Link>
          )}

          <Link
            href="/cart"
            className="relative inline-flex items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sky-500 px-1 text-[10px] font-bold text-zinc-950">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700"
              >
                <Package className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden md:inline">{user.fullName}</span>
              </Link>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="inline-flex items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              <UserIcon className="h-3.5 w-3.5" />
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
