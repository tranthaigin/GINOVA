"use client";

import React, { useEffect, useRef, useState } from "react";
import { Send, Radio, Zap } from "lucide-react";
import { apiFetch, getAccessToken } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { InternalChatMessage } from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const QUICK_REPLIES = [
  "Đã vào ca trực, sẵn sàng nhận Ticket",
  "Có đơn VIP cần duyệt khẩn",
  "Khách yêu cầu kiểm tra thanh toán Sandbox",
  "Đã xử lý xong đợt tồn kho/hoàn tiền",
];

export function OpsChatPanel() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<InternalChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const loadMessages = async () => {
    try {
      const data = await apiFetch<InternalChatMessage[]>("/api/ops-chat/messages");
      setMessages(data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!user) return;
    loadMessages();

    const token = getAccessToken();
    let es: EventSource | null = null;
    if (token && typeof EventSource !== "undefined") {
      es = new EventSource(`${API_BASE}/api/realtime/stream?token=${encodeURIComponent(token)}`);
      es.addEventListener("chat", (ev) => {
        try {
          const msg: InternalChatMessage = JSON.parse((ev as MessageEvent).data);
          setMessages((prev) => (prev.some((x) => x.id === msg.id) ? prev : [...prev, msg]));
        } catch {
          // ignore
        }
      });
    }

    const fallback = setInterval(loadMessages, 15000);
    return () => {
      es?.close();
      clearInterval(fallback);
    };
  }, [user?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      const sent = await apiFetch<InternalChatMessage>("/api/ops-chat/messages", {
        method: "POST",
        body: JSON.stringify({ content: clean }),
      });
      setMessages((prev) => (prev.some((x) => x.id === sent.id) ? prev : [...prev, sent]));
      setInput("");
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  const roleStyle = (role: string) => {
    if (role === "OWNER") return "bg-amber-500/20 text-amber-300";
    if (role === "ADMIN") return "bg-sky-500/20 text-sky-300";
    return "bg-indigo-500/20 text-indigo-300";
  };

  return (
    <div className="flex h-[620px] flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/50">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/90 px-6 py-4">
        <div>
          <h2 className="text-lg font-bold text-white">Kênh Điều phối Real-time: Staff ↔ Admin / Owner</h2>
          <p className="text-sm text-zinc-300">Trao đổi trực tiếp ca trực, xử lý đơn khẩn, hoàn tiền và ticket theo thời gian thực.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
          <Radio className="h-3.5 w-3.5 animate-pulse" /> SSE Live Connected
        </span>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {messages.map((m) => {
          const mine = user?.id === m.senderId;
          return (
            <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <div className="mb-1 flex items-center gap-2 text-xs text-zinc-400">
                <span className="font-semibold text-zinc-200">{m.senderName}</span>
                <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${roleStyle(m.senderRole)}`}>
                  {m.senderRole}
                </span>
                <span>{new Date(m.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
                  mine
                    ? "bg-sky-500 font-medium text-zinc-950"
                    : "border border-zinc-700 bg-zinc-950 text-zinc-100"
                }`}
              >
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="border-t border-zinc-800 bg-zinc-950/70 px-5 pt-3 pb-2">
        <div className="flex flex-wrap gap-2">
          {QUICK_REPLIES.map((qr) => (
            <button
              key={qr}
              type="button"
              onClick={() => sendMessage(qr)}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-sky-400 hover:text-white"
            >
              <Zap className="h-3 w-3 text-amber-400" /> {qr}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-3 border-t border-zinc-800 bg-zinc-950 p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập tin nhắn điều phối..."
          className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-[15px] text-white placeholder-zinc-400 outline-none focus:border-sky-400"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-[15px] font-bold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> Gửi
        </button>
      </form>
    </div>
  );
}
