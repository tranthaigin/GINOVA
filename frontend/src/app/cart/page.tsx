"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2, ShoppingBag, ArrowRight, ShieldCheck } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { CartView, OrderView } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function CartPage() {
  const { user, loading: authLoading, refreshCart } = useAuth();
  const router = useRouter();
  const [cart, setCart] = useState<CartView | null>(null);
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "BANK_TRANSFER">("COD");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const load = async () => {
    try {
      const data = await apiFetch<CartView>("/api/cart");
      setCart(data);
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

  const updateQty = async (itemId: number, quantity: number, selected?: boolean) => {
    setError("");
    try {
      const updated = await apiFetch<CartView>(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity, selected }),
      });
      setCart(updated);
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
      await apiFetch<OrderView>("/api/orders", {
        method: "POST",
        body: JSON.stringify({ receiverName, receiverPhone, shippingAddress, paymentMethod }),
      });
      await refreshCart();
      router.push("/orders");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Đặt hàng thất bại.");
    } finally {
      setPlacing(false);
    }
  };

  if (authLoading || !cart) {
    return <div className="mx-auto max-w-6xl p-10 text-sm text-zinc-400">Đang tải giỏ hàng...</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-white">Giỏ hàng & Thanh toán</h1>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 py-16 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-zinc-600" />
          <p className="mt-3 text-sm text-zinc-400">Giỏ hàng của bạn đang trống.</p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-sky-500 px-5 py-2 text-xs font-semibold text-zinc-950"
          >
            Mua sắm ngay <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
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
                  <Link href={`/products/${item.slug}`} className="truncate text-sm font-semibold text-white hover:text-sky-400">
                    {item.name}
                  </Link>
                  <p className="text-xs text-zinc-400">{formatVND(item.price)} · Kho: {item.stock}</p>
                </div>

                <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-950">
                  <button
                    onClick={() => item.quantity > 1 && updateQty(item.id, item.quantity - 1)}
                    className="px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
                  >
                    -
                  </button>
                  <span className="min-w-[2rem] text-center text-xs font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    className="px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-zinc-500 transition hover:text-red-400"
                  aria-label="Xóa"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={placeOrder}
            className="h-fit space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6"
          >
            <h2 className="text-base font-semibold text-white">Thông tin giao hàng</h2>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Tên người nhận</label>
              <input
                required
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Số điện thoại</label>
              <input
                required
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                placeholder="09xxxxxxxx"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Địa chỉ nhận hàng</label>
              <textarea
                required
                rows={2}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-zinc-400">Phương thức thanh toán</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`rounded-xl border py-2.5 font-medium transition ${
                    paymentMethod === "COD"
                      ? "border-sky-500 bg-sky-500/15 text-sky-300"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400"
                  }`}
                >
                  Thanh toán COD
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("BANK_TRANSFER")}
                  className={`rounded-xl border py-2.5 font-medium transition ${
                    paymentMethod === "BANK_TRANSFER"
                      ? "border-sky-500 bg-sky-500/15 text-sky-300"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400"
                  }`}
                >
                  Chuyển khoản
                </button>
              </div>
            </div>

            <div className="border-t border-zinc-800 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Tổng thanh toán</span>
                <span className="text-xl font-bold text-sky-400">{formatVND(cart.totalAmount)}</span>
              </div>
              <button
                type="submit"
                disabled={placing || cart.totalAmount <= 0}
                className="mt-4 w-full rounded-2xl bg-sky-500 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-40"
              >
                {placing ? "Đang xử lý..." : "Đặt hàng ngay"}
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                Thông tin SĐT & địa chỉ được mã hóa AES-256
              </p>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
