"use client";

import React, { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Lock, Mail, KeyRound, Clock, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { UserSummary } from "@/types";
import { GinovaLogo } from "@/components/GinovaLogo";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: { client_id: string; callback: (res: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export default function LoginPage() {
  const { setSession } = useAuth();
  const router = useRouter();
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  const [mode, setMode] = useState<"login" | "register" | "otp">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(180);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode !== "otp" || countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [mode, countdown]);

  const initGoogle = () => {
    if (!googleClientId || !window.google || !googleBtnRef.current) return;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (res) => {
        setError("");
        try {
          const data = await apiFetch<{ accessToken: string; user: UserSummary }>("/api/auth/google", {
            method: "POST",
            body: JSON.stringify({ idToken: res.credential }),
          });
          setSession(data.accessToken, data.user);
          router.push("/home");
        } catch (e: unknown) {
          setError(e instanceof Error ? e.message : "Đăng nhập Google thất bại.");
        }
      },
    });
    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: "filled_black",
      size: "large",
      width: 340,
      text: "continue_with",
    });
  };

  useEffect(() => {
    initGoogle();
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await apiFetch<{ accessToken: string; user: UserSummary }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSession(data.accessToken, data.user);
      if (data.user.role === "OWNER" || data.user.role === "ADMIN") router.push("/admin");
      else if (data.user.role === "STAFF") router.push("/staff");
      else router.push("/home");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Đăng nhập thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ email: string; expiresInSeconds: number }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      setCountdown(res.expiresInSeconds || 180);
      setInfo("Mã OTP 12 ký tự đã được gửi tới Gmail của bạn.");
      setMode("otp");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Đăng ký thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await apiFetch<{ accessToken: string; user: UserSummary }>("/api/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ email, otp: otp.trim().toUpperCase() }),
      });
      setSession(data.accessToken, data.user);
      router.push("/home");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Xác thực OTP thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfo("");
    try {
      const res = await apiFetch<{ expiresInSeconds: number }>("/api/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setCountdown(res.expiresInSeconds || 180);
      setInfo("Đã gửi lại mã OTP 12 ký tự mới.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Không thể gửi lại mã.");
    }
  };

  const mins = Math.floor(countdown / 60);
  const secs = String(countdown % 60).padStart(2, "0");

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md items-center px-4 py-12">
      {googleClientId && (
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={initGoogle} />
      )}

      <div className="w-full rounded-3xl border border-zinc-800 bg-zinc-900/70 p-7 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <GinovaLogo size={36} />
          <p className="mt-2 text-xs text-zinc-400">
            {mode === "login" && "Đăng nhập an toàn vào hệ thống GINOVA"}
            {mode === "register" && "Đăng ký tài khoản với xác thực OTP Gmail"}
            {mode === "otp" && "Nhập mã OTP 12 ký tự đã gửi đến email"}
          </p>
        </div>

        {mode !== "otp" && (
          <div className="mb-5 grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs font-medium">
            <button
              onClick={() => { setMode("login"); setError(""); }}
              className={`rounded-lg py-2 transition ${mode === "login" ? "bg-zinc-800 text-white" : "text-zinc-400"}`}
            >
              Đăng nhập
            </button>
            <button
              onClick={() => { setMode("register"); setError(""); }}
              className={`rounded-lg py-2 transition ${mode === "register" ? "bg-zinc-800 text-white" : "text-zinc-400"}`}
            >
              Đăng ký
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-300">
            {info}
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-sky-500"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Mật khẩu</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-white outline-none focus:border-sky-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-50"
            >
              {submitting ? "Đang xác thực..." : "Đăng nhập"}
            </button>
          </form>
        )}

        {mode === "register" && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Họ và tên</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Gmail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Số điện thoại (tùy chọn)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09xxxxxxxx"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Mật khẩu (ít nhất 8 ký tự, gồm Hoa + thường + số)</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-50"
            >
              {submitting ? "Đang gửi OTP..." : "Nhận mã OTP 12 ký tự"}
            </button>
          </form>
        )}

        {mode === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs">
              <span className="text-zinc-400">{email}</span>
              <span className={`inline-flex items-center gap-1 font-semibold ${countdown > 30 ? "text-sky-400" : "text-amber-400"}`}>
                <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
              </span>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Mã OTP (12 ký tự chữ & số)</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  maxLength={12}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.toUpperCase())}
                  placeholder="VD: A7K9M2X4P8Q1"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-3 font-mono text-sm tracking-widest text-white uppercase outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || countdown === 0 || otp.trim().length !== 12}
              className="w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-40"
            >
              {submitting ? "Đang kiểm tra..." : "Xác thực & Kích hoạt"}
            </button>

            <div className="flex items-center justify-between text-xs">
              <button type="button" onClick={() => setMode("register")} className="text-zinc-400 hover:text-white">
                Đổi email
              </button>
              <button
                type="button"
                onClick={handleResend}
                className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
              >
                <RefreshCw className="h-3 w-3" /> Gửi lại OTP
              </button>
            </div>
          </form>
        )}

        {mode !== "otp" && (
          <div className="mt-5">
            <div className="relative my-4 flex items-center justify-center">
              <span className="h-px w-full bg-zinc-800" />
              <span className="bg-zinc-900 px-3 text-[11px] uppercase text-zinc-500">hoặc</span>
              <span className="h-px w-full bg-zinc-800" />
            </div>
            {googleClientId ? (
              <div ref={googleBtnRef} className="flex justify-center" />
            ) : (
              <button
                type="button"
                onClick={() =>
                  setError("Đăng nhập Google cần điền GOOGLE_CLIENT_ID & NEXT_PUBLIC_GOOGLE_CLIENT_ID trong file .env.")
                }
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-700 bg-white py-2.5 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-100"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                Tiếp tục với Google
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
