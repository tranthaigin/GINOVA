"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Sparkles, GripHorizontal } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Suggestion {
  id: number;
  slug: string;
  name: string;
  imageUrl: string;
  priceFormatted: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  suggestions?: Suggestion[];
}

function PetAvatar({ size = 44 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      animate={{ y: [0, -4, 0] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
      className="drop-shadow-[0_6px_16px_rgba(56,189,248,0.45)]"
    >
      {/* Ears */}
      <path d="M14 24L18 8L28 18Z" fill="#0ea5e9" />
      <path d="M50 24L46 8L36 18Z" fill="#6366f1" />
      {/* Head */}
      <rect x="10" y="16" width="44" height="36" rx="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
      {/* Visor */}
      <rect x="17" y="25" width="30" height="16" rx="8" fill="#1e293b" />
      {/* Blinking Eyes */}
      <motion.ellipse
        cx="25"
        cy="33"
        rx="3"
        ry="3.8"
        fill="#38bdf8"
        animate={{ scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.92, 0.96, 1] }}
      />
      <motion.ellipse
        cx="39"
        cy="33"
        rx="3"
        ry="3.8"
        fill="#38bdf8"
        animate={{ scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.92, 0.96, 1] }}
      />
      {/* Smile */}
      <path d="M27 45C29 47.5 35 47.5 37 45" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
    </motion.svg>
  );
}

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoExplainedSlug, setAutoExplainedSlug] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: "Chào bạn! Mình là GinPet — bạn có thể kéo mình đi bất kỳ đâu trên màn hình. Bạn cần mình giải thích máy nào thật dễ hiểu không?",
    },
  ]);

  const productSlug = pathname.startsWith("/products/") ? pathname.replace("/products/", "").split("/")[0] : "";
  const categorySlug =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("category") || "" : "";

  const sendPrompt = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await apiFetch<{ reply: string; suggestions: Suggestion[] }>("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          productSlug: productSlug || null,
          categorySlug: categorySlug || null,
          currentPage: pathname,
        }),
      });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.reply, suggestions: res.suggestions },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "GinPet đang hơi bận một chút, bạn thử hỏi lại sau vài giây nhé!" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // When user opens Pet while viewing a product page, automatically give a friendly non-tech summary
  useEffect(() => {
    if (open && productSlug && autoExplainedSlug !== productSlug) {
      setAutoExplainedSlug(productSlug);
      sendPrompt("Hãy giới thiệu thật ngắn gọn, dễ hiểu cho người không rành công nghệ về sản phẩm mình đang xem.");
    }
  }, [open, productSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const txt = input.trim();
    if (!txt) return;
    setInput("");
    await sendPrompt(txt);
  };

  const quickPrompts = productSlug
    ? ["Máy này hợp với ai?", "Pin và màn hình ổn không?", "Có trả góp 0% không?"]
    : categorySlug === "dien-thoai"
    ? ["Điện thoại pin trâu dễ dùng", "Máy chụp ảnh đẹp tầm 10 triệu"]
    : ["Gợi ý điện thoại dễ dùng", "Laptop văn phòng bền nhẹ"];

  return (
    <motion.div
      drag
      dragMomentum={false}
      className="fixed bottom-6 right-6 z-50 select-none"
    >
      <AnimatePresence mode="wait">
        {open ? (
          <motion.div
            key="chat-box"
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            className="flex h-[510px] w-[360px] flex-col overflow-hidden rounded-3xl border border-zinc-700 bg-zinc-950/95 shadow-2xl backdrop-blur-xl sm:w-[390px]"
          >
            <div className="flex cursor-grab items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-4 py-3 active:cursor-grabbing">
              <div className="flex items-center gap-2.5">
                <PetAvatar size={32} />
                <div>
                  <p className="text-sm font-bold text-white inline-flex items-center gap-1">
                    GinPet AI <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                  </p>
                  <p className="text-[11px] text-emerald-300">
                    {productSlug ? "Đang hỗ trợ sản phẩm bạn xem" : "Sẵn sàng hỗ trợ · Kéo để di chuyển"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <GripHorizontal className="h-4 w-4 text-zinc-500" />
                <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 leading-relaxed ${
                      m.role === "user"
                        ? "bg-sky-500 font-medium text-zinc-950"
                        : "bg-zinc-900 text-zinc-100 ring-1 ring-zinc-700/80"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="mt-2 w-full space-y-1.5">
                      {m.suggestions.map((s) => (
                        <Link
                          key={s.id}
                          href={`/products/${s.slug}`}
                          className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/80 p-2 transition hover:border-sky-400"
                        >
                          <img src={s.imageUrl} alt={s.name} referrerPolicy="no-referrer" className="h-10 w-10 rounded-lg bg-white object-contain p-1" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-white">{s.name}</p>
                            <p className="text-xs font-bold text-rose-400">{s.priceFormatted}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && <p className="text-xs text-sky-300">GinPet đang trả lời...</p>}
            </div>

            {/* Quick context-aware prompts */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-zinc-900 px-3 py-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendPrompt(qp)}
                  className="shrink-0 whitespace-nowrap rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-200 hover:border-sky-400 hover:text-white"
                >
                  {qp}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-zinc-800 p-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Hỏi GinPet bất cứ điều gì..."
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-400 outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500 text-zinc-950 transition hover:bg-sky-400 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="pet-launcher"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-end gap-2"
          >
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-sky-500/40 bg-zinc-900/95 px-3.5 py-2 text-xs font-medium text-zinc-100 shadow-lg backdrop-blur"
            >
              {productSlug ? "Nhấn để GinPet giải thích máy này dễ hiểu!" : "Cần tư vấn? Kéo hoặc nhấn GinPet!"}
            </motion.div>
            <button
              onClick={() => setOpen(true)}
              className="group relative flex h-16 w-16 items-center justify-center rounded-full border border-sky-400/50 bg-zinc-900/95 shadow-xl shadow-sky-500/20 backdrop-blur transition hover:scale-110"
              aria-label="Mở trợ lý GinPet"
            >
              <PetAvatar size={46} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
