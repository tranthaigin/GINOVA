"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Zap,
  Smartphone,
  Laptop,
  Tablet,
  Watch,
  Headphones,
  Monitor,
  Cable,
} from "lucide-react";

const CATEGORY_MENU = [
  { name: "Điện thoại", slug: "dien-thoai", icon: <Smartphone className="h-4 w-4 text-sky-400" /> },
  { name: "Laptop", slug: "laptop", icon: <Laptop className="h-4 w-4 text-indigo-400" /> },
  { name: "Máy tính bảng", slug: "may-tinh-bang", icon: <Tablet className="h-4 w-4 text-cyan-400" /> },
  { name: "Đồng hồ thông minh", slug: "dong-ho-thong-minh", icon: <Watch className="h-4 w-4 text-amber-400" /> },
  { name: "Âm thanh", slug: "am-thanh", icon: <Headphones className="h-4 w-4 text-emerald-400" /> },
  { name: "Màn hình", slug: "man-hinh", icon: <Monitor className="h-4 w-4 text-purple-400" /> },
  { name: "Phụ kiện", slug: "phu-kien", icon: <Cable className="h-4 w-4 text-zinc-400" /> },
];

const BANNERS = [
  {
    tag: "SIÊU PHẨM MỚI",
    title: "iPhone 18 Pro Max 256GB",
    subtitle: "Super Retina XDR 6.9\" · Chính hãng VN/A · Trả chậm 0%",
    price: "41.590.000₫",
    href: "/products/iphone-18-pro-max-256gb",
    image: "https://cdn.tgdd.vn/Products/Images/42/370982/iphone-18-pro-max-do-thumb.jpg",
    gradient: "from-rose-950/85 via-zinc-900 to-zinc-950",
    accent: "text-rose-400",
    btnClass: "bg-rose-500 text-white hover:bg-rose-400",
  },
  {
    tag: "FLAGSHIP XIAOMI",
    title: "Xiaomi 18 Pro Max 5G",
    subtitle: "12GB/256GB · Chính hãng bảo hành 24 tháng · Giao nhanh 2H",
    price: "39.990.000₫",
    href: "/products/xiaomi-18-pro-max-5g-12gb-256gb-o",
    image: "https://cdnv2.tgdd.vn/pim/cdn/images/202611/xiaomi-18-pro-max-do-thumbn222457.jpg",
    gradient: "from-sky-950/90 via-zinc-900 to-indigo-950/90",
    accent: "text-sky-400",
    btnClass: "bg-sky-500 text-zinc-950 hover:bg-sky-400",
  },
  {
    tag: "GALAXY AI",
    title: "Samsung Galaxy S26 Ultra 5G",
    subtitle: "6.9\" Quad HD+ · 12GB/256GB · Thu cũ đổi mới trợ giá cao",
    price: "30.490.000₫",
    href: "/products/samsung-galaxy-s26-ultra-5g-12gb-256gb",
    image: "https://cdn.tgdd.vn/Products/Images/42/361951/samsung-galaxy-s26-ultra-12gb-256gb-den-thumb.jpg",
    gradient: "from-indigo-950/90 via-zinc-900 to-cyan-950/80",
    accent: "text-indigo-300",
    btnClass: "bg-white text-zinc-950 hover:bg-zinc-200",
  },
];

export function HeroPromoSection() {
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(3 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setIndex((i) => (i + 1) % BANNERS.length);
    }, 5000);
    const clockTimer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => {
      clearInterval(slideTimer);
      clearInterval(clockTimer);
    };
  }, []);

  const current = BANNERS[index];
  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Vertical Category Sidebar (CellphoneS style) */}
        <aside className="hidden rounded-2xl border border-zinc-700/80 bg-zinc-900/90 p-2 lg:col-span-3 lg:block xl:col-span-2">
          <div className="space-y-1">
            {CATEGORY_MENU.map((c) => (
              <Link
                key={c.slug}
                href={`/home?category=${c.slug}`}
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium text-zinc-100 transition hover:bg-zinc-800 hover:text-white"
              >
                <span className="inline-flex items-center gap-2.5">
                  {c.icon}
                  {c.name}
                </span>
                <ChevronRight className="h-4 w-4 text-zinc-400" />
              </Link>
            ))}
            <Link
              href="/home?hot=true"
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-semibold text-rose-300 transition hover:bg-rose-500/15"
            >
              <span className="inline-flex items-center gap-2.5">
                <Flame className="h-4 w-4" /> Deal Hot / Sale
              </span>
              <ChevronRight className="h-4 w-4 text-rose-300" />
            </Link>
          </div>
        </aside>

        {/* Main Promo Slider */}
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 lg:col-span-6 xl:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.35 }}
              className={`grid h-full min-h-[290px] grid-cols-1 items-center gap-4 bg-gradient-to-br ${current.gradient} p-6 sm:grid-cols-12 sm:p-7`}
            >
              <div className="space-y-3 sm:col-span-7">
                <span className={`inline-block rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-bold tracking-wider ${current.accent}`}>
                  {current.tag}
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {current.title}
                </h2>
                <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {current.subtitle}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <span className="text-xl font-bold tabular-nums text-white sm:text-2xl">{current.price}</span>
                  <Link
                    href={current.href}
                    className={`rounded-xl px-5 py-2.5 text-xs font-bold transition ${current.btnClass}`}
                  >
                    Mua ngay
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-center rounded-2xl bg-white p-3 sm:col-span-5">
                <img
                  src={current.image}
                  alt={current.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[195px] w-full object-contain"
                />
              </div>
            </motion.div>
          </AnimatePresence>

          <button
            onClick={() => setIndex((i) => (i - 1 + BANNERS.length) % BANNERS.length)}
            aria-label="Banner trước"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-zinc-200 backdrop-blur transition hover:bg-black/80"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setIndex((i) => (i + 1) % BANNERS.length)}
            aria-label="Banner tiếp"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-zinc-200 backdrop-blur transition hover:bg-black/80"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {BANNERS.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-6 bg-white" : "w-1.5 bg-white/40"
                }`}
              />
            ))}
          </div>
        </div>

        {/* 2 Side Event Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-1">
          <Link
            href="/home?category=laptop"
            className="group flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-r from-zinc-900 to-sky-950/60 p-4 transition hover:border-sky-500/50"
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                <Flame className="h-3 w-3" /> Back to School
              </span>
              <h3 className="text-sm font-bold text-white">Laptop Chính Hãng</h3>
              <p className="text-xs font-semibold text-sky-400">Giảm đến 3 triệu</p>
            </div>
            <img
              src="https://cdn.tgdd.vn/2026/11/timerseo/0220042104187-thumb530-20261116-a24d9f3a.jpg"
              alt="Laptop"
              referrerPolicy="no-referrer"
              className="h-20 w-20 shrink-0 rounded-xl bg-white object-contain p-1 transition duration-300 group-hover:scale-105"
            />
          </Link>

          <Link
            href="/home?category=am-thanh"
            className="group flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-r from-zinc-900 to-indigo-950/60 p-4 transition hover:border-indigo-500/50"
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-400">
                <Zap className="h-3 w-3" /> Âm thanh Hot
              </span>
              <h3 className="text-sm font-bold text-white">AirPods 5 Mới</h3>
              <p className="text-xs font-semibold text-indigo-300">Chỉ 3.490.000₫</p>
            </div>
            <img
              src="https://cdn.tgdd.vn/2026/11/timerseo/0166400000038-thumb530-20261116-8bdabbd3.jpg"
              alt="AirPods 5"
              referrerPolicy="no-referrer"
              className="h-20 w-20 shrink-0 rounded-xl bg-white object-contain p-1 transition duration-300 group-hover:scale-105"
            />
          </Link>
        </div>
      </div>

      {/* Flash Sale Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-950/50 via-zinc-900 to-amber-950/40 px-5 py-3">
        <div className="flex items-center gap-2.5">
          <Zap className="h-5 w-5 fill-amber-400 text-amber-400" />
          <span className="text-sm font-extrabold uppercase tracking-wide text-white">
            Flash Sale Hôm Nay
          </span>
          <span className="hidden text-xs text-zinc-400 sm:inline">· Số lượng có hạn, giao nhanh 2H</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="text-zinc-200">Kết thúc sau:</span>
          <span className="rounded-md bg-rose-500 px-2 py-1 font-mono text-white">{hrs}</span>
          <span className="text-zinc-300">:</span>
          <span className="rounded-md bg-rose-500 px-2 py-1 font-mono text-white">{mins}</span>
          <span className="text-zinc-300">:</span>
          <span className="rounded-md bg-rose-500 px-2 py-1 font-mono text-white">{secs}</span>
          <Link
            href="/vouchers"
            className="ml-2 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-extrabold text-zinc-950 transition hover:bg-amber-300"
          >
            Săn Voucher ngay →
          </Link>
        </div>
      </div>
    </section>
  );
}
