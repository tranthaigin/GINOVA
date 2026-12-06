"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageSquare, X, Send, Sparkles } from "lucide-react";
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

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: "Xin chào! Mình là trợ lý AI của GINOVA. Bạn cần tư vấn điện thoại, laptop hay phụ kiện nào?",
    },
  ]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await apiFetch<{ reply: string; suggestions: Suggestion[] }>("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.reply, suggestions: res.suggestions },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Hiện tại trợ lý đang bận, bạn vui lòng thử lại sau nhé." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-[480px] w-[350px] flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/95 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-400" />
              <span className="text-sm font-semibold text-white">Trợ lý GINOVA</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-zinc-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === "user"
                      ? "bg-sky-500 font-medium text-zinc-950"
                      : "bg-zinc-900 text-zinc-200 ring-1 ring-zinc-800"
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
                        className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-2 transition hover:border-sky-500/50"
                      >
                        <img src={s.imageUrl} alt={s.name} className="h-9 w-9 rounded-lg bg-zinc-950 object-contain p-1" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-zinc-100">{s.name}</p>
                          <p className="text-[11px] font-semibold text-sky-400">{s.priceFormatted}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <p className="text-xs text-zinc-500">Đang suy nghĩ...</p>}
          </div>

          <form onSubmit={send} className="flex items-center gap-2 border-t border-zinc-800 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về sản phẩm, giá, bảo hành..."
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500 text-zinc-950 transition hover:bg-sky-400 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:scale-105"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Tư vấn AI</span>
        </button>
      )}
    </div>
  );
}
