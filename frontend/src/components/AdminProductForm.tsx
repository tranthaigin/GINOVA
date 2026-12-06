"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, ImageIcon } from "lucide-react";
import { apiFetch, formatVND } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Category, Product } from "@/types";
import { GinovaLogo } from "@/components/GinovaLogo";

interface AdminProductFormProps {
  productId?: number;
}

export function AdminProductForm({ productId }: AdminProductFormProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const isEdit = Boolean(productId);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [sku, setSku] = useState(() => "GNV-" + Math.floor(1000 + Math.random() * 9000));
  const [brand, setBrand] = useState("Apple");
  const [categoryId, setCategoryId] = useState<number>(1);
  const [price, setPrice] = useState("19990000");
  const [costPrice, setCostPrice] = useState("17000000");
  const [stock, setStock] = useState("15");
  const [reorderPoint, setReorderPoint] = useState("5");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [hot, setHot] = useState(false);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== "OWNER" && user.role !== "ADMIN"))) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || (user.role !== "OWNER" && user.role !== "ADMIN")) return;
    let mounted = true;
    const load = async () => {
      setLoadingData(true);
      try {
        const cats = await apiFetch<Category[]>("/api/catalog/categories");
        if (!mounted) return;
        setCategories(cats);
        if (!isEdit && cats.length > 0) {
          setCategoryId(cats[0].id);
        }
        if (productId) {
          const p = await apiFetch<Product>(`/api/admin/products/${productId}`);
          if (!mounted) return;
          setName(p.name);
          setSku(p.sku);
          setBrand(p.brand);
          setCategoryId(p.category?.id || cats[0]?.id || 1);
          setPrice(String(p.price));
          setCostPrice(String(p.costPrice ?? 0));
          setStock(String(p.stock));
          setReorderPoint(String(p.reorderPoint ?? 5));
          setImageUrl(p.imageUrl || "");
          setDescription(p.description || "");
          setHot(Boolean(p.hot));
          setActive(Boolean(p.active));
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Không thể tải dữ liệu sản phẩm.");
      } finally {
        if (mounted) setLoadingData(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [user, productId, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: name.trim(),
        sku: sku.trim(),
        brand: brand.trim(),
        categoryId: Number(categoryId),
        price: Number(price),
        costPrice: Number(costPrice),
        stock: Number(stock),
        reorderPoint: Number(reorderPoint),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        hot,
        active,
      };
      if (isEdit && productId) {
        await apiFetch(`/api/admin/products/${productId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      router.push("/admin?tab=products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lưu sản phẩm thất bại.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user || loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-base text-zinc-200">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-sky-400" />
        Đang tải biểu mẫu sản phẩm...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-[15px] text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-950/90 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <GinovaLogo size={32} />
            <span className="text-zinc-700">|</span>
            <Link
              href="/admin?tab=products"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:border-sky-400 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại Danh sách sản phẩm
            </Link>
          </div>
          <span className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-sm font-semibold text-sky-300">
            {isEdit ? `Chỉnh sửa #${productId}` : "Tạo sản phẩm mới"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            {isEdit ? "Cập nhật thông tin sản phẩm" : "Thêm sản phẩm mới vào kho GINOVA"}
          </h1>
          <p className="mt-1 text-base text-zinc-300">
            Điền đầy đủ thông số, giá bán, tồn kho và hình ảnh rõ nét để hiển thị chuẩn trên cửa hàng.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8 lg:col-span-2"
          >
            <div>
              <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                Tên sản phẩm <span className="text-rose-400">*</span>
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: iPhone 17 Pro Max 256GB Chính hãng"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  Mã SKU <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="VD: GNV-0501"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 font-mono text-base text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  Thương hiệu / Hãng <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="VD: Apple, Samsung, ASUS..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  Ngành hàng <span className="text-rose-400">*</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  URL Hình ảnh sản phẩm
                </label>
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  Giá bán niêm yết (VNĐ) <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  Giá vốn nhập kho (VNĐ) <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  Số lượng tồn kho <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                  Ngưỡng cảnh báo nhập bù
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={reorderPoint}
                  onChange={(e) => setReorderPoint(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[15px] font-semibold text-zinc-100">
                Mô tả sản phẩm
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả điểm nổi bật, bảo hành, phụ kiện đi kèm..."
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-base text-white outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-[15px] font-medium text-zinc-100">
                <input
                  type="checkbox"
                  checked={hot}
                  onChange={(e) => setHot(e.target.checked)}
                  className="h-4 w-4 accent-rose-500"
                />
                Đánh dấu Deal Hot / Flash Sale
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-[15px] font-medium text-zinc-100">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 accent-sky-500"
                />
                Hiển thị đang bán trên cửa hàng
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Link
                href="/admin?tab=products"
                className="rounded-xl border border-zinc-700 px-6 py-3 text-[15px] font-semibold text-zinc-200 transition hover:bg-zinc-900"
              >
                Hủy bỏ
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-7 py-3 text-[15px] font-bold text-zinc-950 transition hover:bg-sky-400 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isEdit ? "Lưu thay đổi sản phẩm" : "Tạo sản phẩm mới"}
              </button>
            </div>
          </form>

          {/* Live Visual Preview */}
          <aside className="h-fit space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6">
            <h2 className="text-base font-bold uppercase tracking-wider text-zinc-300">
              Xem trước thẻ sản phẩm
            </h2>
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
              <div className="flex h-56 items-center justify-center rounded-xl bg-white p-4">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={name || "Preview"}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-zinc-400">
                    <ImageIcon className="h-10 w-10" />
                    <span className="text-sm">Chưa có ảnh sản phẩm</span>
                  </div>
                )}
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm text-zinc-400">
                  <span>{brand || "Thương hiệu"}</span>
                  <span className="font-mono">{sku}</span>
                </div>
                <p className="text-lg font-bold text-white line-clamp-2">
                  {name || "Tên sản phẩm mới"}
                </p>
                <p className="text-xl font-extrabold text-rose-400">
                  {formatVND(Number(price) || 0)}
                </p>
                <div className="flex items-center justify-between pt-2 text-sm text-zinc-300">
                  <span>Tồn kho: {stock || 0}</span>
                  <span className={active ? "text-emerald-400" : "text-zinc-500"}>
                    {active ? "Đang mở bán" : "Đang ẩn"}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
