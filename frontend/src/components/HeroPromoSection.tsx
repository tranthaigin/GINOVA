"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Flame, Zap } from "lucide-react";

const BANNERS = [
  {
    tag: "MỚI RA MẮT",
    title: "iPhone 17 Pro Max",
    subtitle: "Titan Tự Nhiên · Chip A19 Pro · Thu cũ trợ giá đến 3 triệu",
    price: "34.990.000₫",
    href: "/products/iphone-17-pro-max-256gb",
    image: "/products/iphone17promax.png",
    gradient: "from-sky-950/90 via-zinc-900 to-indigo-950/90",
    accent: "text-sky-400",
    btnClass: "bg-sky-500 text-zinc-950 hover:bg-sky-400",
  },
  {
    tag: "GAMING WEEK",
    title: "ASUS ROG Zephyrus G16",
    subtitle: "OLED 240Hz · RTX 4070 · Tặng kèm chuột Logitech G304",
    price: "48.990.000₫",
    href: "/products/asus-rog-zephyrus-g16",
    image: "/products/ASUSROGZephyrusG16.png",
    gradient: "from-rose-950/80 via-zinc-900 to-zinc-950",
    accent: "text-rose-400",
    btnClass: "bg-rose-500 text-white hover:bg-rose-400",
  },
  {
    tag: "GALAXY AI",
    title: "Samsung Galaxy S25 Ultra",
    subtitle: "Snapdragon 8 Elite · Camera 200MP · Ưu đãi đặt trước 2.5 triệu",
    price: "31.990.000₫",
    href: "/products/samsung-galaxy-s25-ultra-256gb",
    image: "/products/samsunggalaxys25ultra.png",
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
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Main Promo Slider */}
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 lg:col-span-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.35 }}
              className={`grid min-h-[290px] grid-cols-1 items-center gap-4 bg-gradient-to-br ${current.gradient} p-6 sm:grid-cols-12 sm:p-8`}
            >
              <div className="space-y-3 sm:col-span-7">
                <span className={`inline-block rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-bold tracking-wider ${current.accent}`}>
                  {current.tag}
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {current.title}
                </h2>
                <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {current.subtitle}
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <span className="text-xl font-bold text-white sm:text-2xl">{current.price}</span>
                  <Link
                    href={current.href}
                    className={`rounded-xl px-5 py-2.5 text-xs font-bold transition ${current.btnClass}`}
                  >
                    Mua ngay
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-center sm:col-span-5">
                <img
                  src={current.image}
                  alt={current.title}
                  className="max-h-[210px] w-full object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.6)]"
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

        {/* 2 Side Event / Hot Deal Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <Link
            href="/products/lenovo-legion-5-pro"
            className="group flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-r from-zinc-900 to-sky-950/60 p-4 transition hover:border-sky-500/50"
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                <Flame className="h-3 w-3" /> Sale cuối tuần
              </span>
              <h3 className="text-sm font-bold text-white">Lenovo Legion 5 Pro</h3>
              <p className="text-xs font-semibold text-sky-400">36.990.000₫</p>
            </div>
            <img
              src="/products/LenovoLegion5Pro.png"
              alt="Lenovo Legion 5 Pro"
              className="h-24 w-28 shrink-0 object-contain transition duration-300 group-hover:scale-105"
            />
          </Link>

          <Link
            href="/products/apple-airpods-3"
            className="group flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-r from-zinc-900 to-indigo-950/60 p-4 transition hover:border-indigo-500/50"
          >
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-400">
                <Zap className="h-3 w-3" /> Deal phụ kiện -20%
              </span>
              <h3 className="text-sm font-bold text-white">Apple AirPods 3</h3>
              <p className="text-xs font-semibold text-indigo-300">3.990.000₫</p>
            </div>
            <img
              src="/products/AppleAirPods3.png"
              alt="Apple AirPods 3"
              className="h-24 w-28 shrink-0 object-contain transition duration-300 group-hover:scale-105"
            />
          </Link>
        </div>
      </div>

      {/* Flash Sale Countdown Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-950/50 via-zinc-900 to-amber-950/40 px-5 py-3">
        <div className="flex items-center gap-2.5">
          <Zap className="h-5 w-5 fill-amber-400 text-amber-400" />
          <span className="text-sm font-extrabold uppercase tracking-wide text-white">
            Flash Sale Hôm Nay
          </span>
          <span className="hidden text-xs text-zinc-400 sm:inline">· Số lượng có hạn, giá tốt mỗi ngày</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold">
          <span className="text-zinc-400">Kết thúc sau:</span>
          <span className="rounded-md bg-rose-500 px-2 py-1 font-mono text-white">{hrs}</span>
          <span className="text-zinc-400">:</span>
          <span className="rounded-md bg-rose-500 px-2 py-1 font-mono text-white">{mins}</span>
          <span className="text-zinc-400">:</span>
          <span className="rounded-md bg-rose-500 px-2 py-1 font-mono text-white">{secs}</span>
        </div>
      </div>
    </section>
  );
}
