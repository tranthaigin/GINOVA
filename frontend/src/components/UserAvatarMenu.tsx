"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  User as UserIcon,
  Package,
  Ticket,
  MapPin,
  MessageSquareHeart,
  LogOut,
  ChevronDown,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface UserAvatarMenuProps {
  onSelectTab?: (tab: string) => void;
}

export function UserAvatarMenu({ onSelectTab }: UserAvatarMenuProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (!user) return null;

  const initials = user.fullName
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "U";

  const avatarGradient =
    user.role === "OWNER"
      ? "from-amber-400 to-orange-500 text-zinc-950"
      : user.role === "ADMIN"
      ? "from-sky-400 to-blue-600 text-white"
      : user.role === "STAFF"
      ? "from-indigo-400 to-violet-600 text-white"
      : "from-sky-400 to-emerald-400 text-zinc-950";

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="group inline-flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-900 p-1 pr-2.5 transition hover:border-sky-400"
        aria-label="Menu tài khoản"
        title={user.fullName}
      >
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br text-sm font-extrabold shadow-md ${avatarGradient}`}
        >
          {initials}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-zinc-300 transition ${open ? "rotate-180 text-white" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950/95 shadow-2xl backdrop-blur-xl">
          <div className="border-b border-zinc-800 bg-zinc-900/70 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-extrabold ${avatarGradient}`}
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
                <p className="truncate text-xs text-zinc-400">{user.email}</p>
              </div>
            </div>
            <span className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
              <ShieldCheck className="h-3 w-3" /> {user.role}
            </span>
          </div>

          <div className="p-2 text-sm">
            {user.role === "CUSTOMER" ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium text-zinc-100 transition hover:bg-zinc-900 hover:text-white"
                >
                  <UserIcon className="h-4 w-4 text-sky-400" /> Hồ sơ cá nhân
                </Link>
                <Link
                  href="/orders"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium text-zinc-100 transition hover:bg-zinc-900 hover:text-white"
                >
                  <Package className="h-4 w-4 text-emerald-400" /> Đơn hàng của tôi
                </Link>
                <Link
                  href="/profile?tab=vouchers"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium text-zinc-100 transition hover:bg-zinc-900 hover:text-white"
                >
                  <Ticket className="h-4 w-4 text-rose-400" /> Kho Voucher
                </Link>
                <Link
                  href="/profile?tab=addresses"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium text-zinc-100 transition hover:bg-zinc-900 hover:text-white"
                >
                  <MapPin className="h-4 w-4 text-amber-400" /> Sổ địa chỉ
                </Link>
                <Link
                  href="/profile?tab=feedback"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium text-zinc-100 transition hover:bg-zinc-900 hover:text-white"
                >
                  <MessageSquareHeart className="h-4 w-4 text-pink-400" /> Góp ý & Feedback
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSelectTab?.(user.role === "STAFF" ? "profile" : "hr");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-medium text-zinc-100 transition hover:bg-zinc-900 hover:text-white"
                >
                  <UserCheck className="h-4 w-4 text-sky-400" />
                  {user.role === "STAFF" ? "Hồ sơ, Công & Lương" : "Nhân sự & Phân quyền"}
                </button>
                {user.role !== "STAFF" && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onSelectTab?.("audit");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-medium text-zinc-100 transition hover:bg-zinc-900 hover:text-white"
                  >
                    <ShieldCheck className="h-4 w-4 text-amber-400" /> Nhật ký bảo mật
                  </button>
                )}
              </>
            )}

            <div className="my-1.5 border-t border-zinc-800" />
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                logout();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-semibold text-rose-400 transition hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
