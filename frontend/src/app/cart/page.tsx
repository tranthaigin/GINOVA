"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, ShoppingBag, ArrowRight, ShieldCheck, Ticket, MapPin } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { CartView, OrderView } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { VoucherItem } from "@/app/vouchers/page";

interface AddressItem {
  id: number;
  label: string;
  receiverName: string;
  receiverPhone: string;
  address: string;
  defaultAddress: boolean;
}

export default function CartPage() {
  const { user, loading: authLoading, refreshCart } = useAuth();
  const router = useRouter();
  const [cart, setCart] = useState<CartView | null>(null);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [myVouchers, setMyVouchers] = useState<VoucherItem[]>([]);

  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "VIETQR" | "MOMO_SANDBOX" | "VNPAY_SANDBOX">("VIETQR");

  const [voucherCode, setVoucherCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [voucherMsg, setVoucherMsg] = useState("");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const load = async () => {
    try {
      const [c, a, v] = await Promise.all([
        apiFetch<CartView>("/api/cart"),
        apiFetch<AddressItem[]>("/api/users/me/addresses").catch(() => []),
        apiFetch<VoucherItem[]>("/api/vouchers/my").catch(() => []),
      ]);
      setCart(c);
      setAddresses(a);
      setMyVouchers(v.filter((x) => !x.usedByMe));
      const def = a.find((x) => x.defaultAddress) || a[0];
      if (def) {
        setReceiverName((n) => n || def.receiverName);
        setReceiverPhone((p) => p || def.receiverPhone);
        setShippingAddress((ad) => ad || def.address);
      }
    } catch {
      setCart({ items: [], totalAmount: 0, totalItems: 0 });
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      setReceiverName((n) => n || user.fullName);
      load();
    }
  }, [user, authLoading, router]);

  const applyVoucher = async (code: string) => {
    if (!cart) return;
    setVoucherCode(code);
    setVoucherMsg("");
    setError("");
    if (!code.trim()) {
      setDiscountAmount(0);
      return;
    }
    try {
      const res = await apiFetch<{ code: string; title: string; discountAmount: number }>(
        `/api/vouchers/preview?code=${encodeURIComponent(code.trim())}&subtotal=${cart.totalAmount}`
      );
      setDiscountAmount(res.discountAmount);
      setVoucherMsg(`Áp dụng ${res.code}: -${formatVND(res.discountAmount)}`);
    } catch (e: unknown) {
      setDiscountAmount(0);
      setVoucherMsg("");
      setError(e instanceof Error ? e.message : "Voucher không hợp lệ.");
    }
  };

  const updateQty = async (itemId: number, quantity: number, selected?: boolean) => {
    setError("");
    try {
      const updated = await apiFetch<CartView>(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity, selected }),
      });
      setCart(updated);
      setDiscountAmount(0);
      setVoucherMsg("");
      await refreshCart();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Không thể cập nhật số lượng.");
    }
  };

  const removeItem = async (itemId: number) => {
    const updated = await apiFetch<CartView>(`/api/cart/items/${itemId}`, { method: "DELETE" });
    setCart(updated);
    await refreshCart();
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPlacing(true);
    try {
      const created = await apiFetch<OrderView>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          receiverName,
          receiverPhone,
          shippingAddress,
          paymentMethod,
          voucherCode: voucherCode.trim() || null,
        }),
      });
      await refreshCart();
      if (paymentMethod === "COD") {
        router.push(`/orders/${created.orderCode}`);
      } else {
        router.push(`/payment/sandbox?code=${encodeURIComponent(created.orderCode)}`);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Đặt hàng thất bại.");
    } finally {
      setPlacing(false);
    }
  };

  if (authLoading || !cart) {
    return <div className="mx-auto max-w-6xl p-10 text-sm text-zinc-300">Đang tải giỏ hàng...</div>;
  }

  const finalTotal = Math.max(0, cart.totalAmount - discountAmount);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-white">Giỏ hàng & Thanh toán</h1>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 py-16 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-zinc-500" />
          <p className="mt-3 text-sm text-zinc-300">Giỏ hàng của bạn đang trống.</p>
          <Link
            href="/home"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-semibold text-zinc-950"
          >
            Mua sắm ngay <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 rounded-2xl border border-zinc-700/80 bg-zinc-900/80 p-4"
              >
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={(e) => updateQty(item.id, item.quantity, e.target.checked)}
                  className="h-4 w-4 accent-sky-500"
                />
                <img
                  src={item.imageUrl || "https://cdn.tgdd.vn/Products/Images/42/370982/iphone-18-pro-max-do-thumb.jpg"}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-xl bg-white object-contain p-1.5"
                />
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${item.slug}`} className="truncate text-sm font-semibold text-white hover:text-sky-300">
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-zinc-300">{formatVND(item.price)} · Kho: {item.stock}</p>
                </div>

                <div className="flex items-center rounded-xl border border-zinc-700 bg-zinc-950">
                  <button
                    onClick={() => item.quantity > 1 && updateQty(item.id, item.quantity - 1)}
                    className="px-3 py-1.5 text-sm text-zinc-200 hover:text-white"
                  >
                    -
                  </button>
                  <span className="min-w-[2rem] text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="px-3 py-1.5 text-sm text-zinc-200 hover:text-white"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-zinc-400 transition hover:text-red-400"
                  aria-label="Xóa"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={placeOrder}
            className="h-fit space-y-4 rounded-3xl border border-zinc-700/80 bg-zinc-900/90 p-6"
          >
            <h2 className="text-base font-bold text-white">Thông tin giao hàng</h2>

            {addresses.length > 0 && (
              <div className="space-y-1.5">
                <span className="whitespace-nowrap inline-flex items-center gap-1 text-xs text-sky-300">
                  <MapPin className="h-3.5 w-3.5" /> Chọn nhanh từ Sổ địa chỉ:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {addresses.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setReceiverName(a.receiverName);
                        setReceiverPhone(a.receiverPhone);
                        setShippingAddress(a.address);
                      }}
                      className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-200 hover:border-sky-400"
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Tên người nhận</label>
              <input
                required
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Số điện thoại</label>
              <input
                required
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                placeholder="09xxxxxxxx"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Địa chỉ nhận hàng</label>
              <textarea
                required
                rows={2}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>

            {/* Voucher Section */}
            <div className="space-y-2 border-t border-zinc-800 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="whitespace-nowrap inline-flex items-center gap-1 font-semibold text-rose-300">
                  <Ticket className="h-3.5 w-3.5" /> Mã giảm giá GINOVA
                </span>
                <Link href="/vouchers" className="text-sky-300 hover:underline">Săn mã</Link>
              </div>

              {myVouchers.length > 0 && (
                <select
                  value={voucherCode}
                  onChange={(e) => applyVoucher(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Chọn voucher từ kho của bạn --</option>
                  {myVouchers.map((v) => (
                    <option key={v.id} value={v.code}>
                      {v.code} · {v.title}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex gap-2">
                <input
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="Nhập mã voucher..."
                  className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs uppercase text-white outline-none focus:border-rose-400"
                />
                <button
                  type="button"
                  onClick={() => applyVoucher(voucherCode)}
                  className="rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
                >
                  Áp dụng
                </button>
              </div>
              {voucherMsg && <p className="text-xs font-medium text-emerald-300">{voucherMsg}</p>}
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-zinc-200">Phương thức thanh toán</label>
              <div className="grid grid-cols-2 gap-2.5 text-sm">
                {[
                  { id: "VIETQR" as const, label: "VietQR 24/7", sub: "Quét QR ngân hàng" },
                  { id: "MOMO_SANDBOX" as const, label: "Ví MoMo", sub: "Sandbox tức thì" },
                  { id: "VNPAY_SANDBOX" as const, label: "VNPay QR", sub: "Cổng Sandbox" },
                  { id: "COD" as const, label: "Tiền mặt COD", sub: "Trả khi nhận hàng" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      paymentMethod === m.id
                        ? "border-sky-400 bg-sky-500/20 text-white"
                        : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500"
                    }`}
                  >
                    <p className="font-bold">{m.label}</p>
                    <p className="text-xs text-zinc-400">{m.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-800 pt-4 text-sm">
              <div className="flex justify-between text-zinc-300">
                <span>Tạm tính</span>
                <span className="tabular-nums">{formatVND(cart.totalAmount)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Giảm giá Voucher</span>
                  <span className="tabular-nums">-{formatVND(discountAmount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1">
                <span className="font-semibold text-white">Tổng thanh toán</span>
                <span className="text-xl font-bold tabular-nums text-rose-400">{formatVND(finalTotal)}</span>
              </div>
              <button
                type="submit"
                disabled={placing || cart.totalAmount <= 0}
                className="mt-3 w-full rounded-2xl bg-rose-600 py-3.5 text-sm font-bold text-white transition hover:bg-rose-500 disabled:opacity-40"
              >
                {placing ? "Đang xử lý..." : "Đặt hàng ngay"}
              </button>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-zinc-300">
                <ShieldCheck className="h-4 w-4 text-sky-400" />
                SĐT & địa chỉ được mã hóa AES-256
              </p>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
