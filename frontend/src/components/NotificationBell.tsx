"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, ExternalLink, Sparkles } from "lucide-react";
import { apiFetch, getAccessToken } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { NotificationItem } from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const CAT_BADGE: Record<string, { label: string; cls: string }> = {
  ORDER: { label: "Đơn hàng", cls: "bg-sky-500/20 text-sky-300" },
  PAYMENT: { label: "Thanh toán", cls: "bg-emerald-500/20 text-emerald-300" },
  FEEDBACK: { label: "Góp ý", cls: "bg-amber-500/20 text-amber-300" },
  CHAT: { label: "Chat nội bộ", cls: "bg-indigo-500/20 text-indigo-300" },
  PAYROLL: { label: "Công & Lương", cls: "bg-violet-500/20 text-violet-300" },
  VOUCHER: { label: "Voucher", cls: "bg-rose-500/20 text-rose-300" },
  SYSTEM: { label: "Hệ thống", cls: "bg-zinc-800 text-zinc-300" },
};

export function NotificationBell({ onNavigate }: { onNavigate?: (linkUrl: string) => void }) {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [liveToast, setLiveToast] = useState<NotificationItem | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const loadFeed = async () => {
    try {
      const data = await apiFetch<{ unreadCount: number; items: NotificationItem[] }>("/api/notifications");
      setUnread(data.unreadCount || 0);
      setItems(data.items || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!user) return;
    loadFeed();
    const poll = setInterval(loadFeed, 25000);

    const token = getAccessToken();
    let es: EventSource | null = null;
    if (token && typeof EventSource !== "undefined") {
      es = new EventSource(`${API_BASE}/api/realtime/stream?token=${encodeURIComponent(token)}`);
      es.addEventListener("notification", (ev) => {
        try {
          const parsed: NotificationItem = JSON.parse((ev as MessageEvent).data);
          setItems((prev) => [parsed, ...prev.filter((x) => x.id !== parsed.id)].slice(0, 25));
          setUnread((u) => u + 1);
          setLiveToast(parsed);
          setTimeout(() => setLiveToast((curr) => (curr?.id === parsed.id ? null : curr)), 5000);
        } catch {
          // ignore
        }
      });
    }

    return () => {
      clearInterval(poll);
      es?.close();
    };
  }, [user?.id]);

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

  const markAll = async () => {
    await apiFetch("/api/notifications/read-all", { method: "PATCH" }).catch(() => {});
    setUnread(0);
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
  };

  const handleItemClick = async (n: NotificationItem) => {
    if (!n.read) {
      apiFetch(`/api/notifications/${n.id}/read`, { method: "PATCH" }).catch(() => {});
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    setOpen(false);
    if (n.linkUrl) {
      if (onNavigate) onNavigate(n.linkUrl);
      else router.push(n.linkUrl);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) loadFeed();
        }}
        className="relative inline-flex items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-2.5 text-zinc-100 transition hover:border-sky-400 hover:text-white"
        aria-label="Thông báo"
      >
        <Bell className="h-5 w-5 text-amber-300" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-extrabold text-white shadow">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {liveToast && !open && (
        <div
          onClick={() => handleItemClick(liveToast)}
          className="fixed right-6 top-20 z-50 w-80 cursor-pointer rounded-2xl border border-sky-400/50 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-xl transition hover:border-sky-300"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" /> Thông báo mới (Realtime)
          </div>
          <p className="mt-1 text-sm font-bold text-white">{liveToast.title}</p>
          <p className="mt-0.5 line-clamp-2 text-xs text-zinc-300">{liveToast.body}</p>
        </div>
      )}

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[360px] max-w-[92vw] overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950/95 shadow-2xl backdrop-blur-xl sm:w-[400px]">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
            <span className="text-sm font-bold text-white">Thông báo ({unread} chưa đọc)</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-[420px] divide-y divide-zinc-800/70 overflow-y-auto">
            {items.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-400">Chưa có thông báo nào.</div>
            ) : (
              items.map((n) => {
                const badge = CAT_BADGE[n.category] || CAT_BADGE.SYSTEM;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleItemClick(n)}
                    className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition hover:bg-zinc-900 ${
                      !n.read ? "bg-sky-500/5" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {new Date(n.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-sm font-semibold ${!n.read ? "text-white" : "text-zinc-300"}`}>{n.title}</p>
                      {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-sky-400" />}
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-300">{n.body}</p>
                    {n.linkUrl && (
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-sky-400">
                        Xem chi tiết <ExternalLink className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
