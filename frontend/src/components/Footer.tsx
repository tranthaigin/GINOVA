import React from "react";
import Link from "next/link";
import { ShieldCheck, PhoneCall, Mail, MapPin, CreditCard } from "lucide-react";
import { GinovaLogo } from "./GinovaLogo";

export function Footer() {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 text-sm text-zinc-300">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <GinovaLogo size={32} />
          <p className="leading-relaxed text-zinc-300">
            Hệ thống bán lẻ Điện thoại, Laptop, Máy tính bảng & Phụ kiện chính hãng với trải nghiệm mua sắm thông minh và bảo mật.
          </p>
          <div className="space-y-1.5 pt-1 text-sm">
            <p className="flex items-center gap-2 text-white">
              <PhoneCall className="h-4 w-4 text-sky-400" /> Hotline: <strong>1800 6868</strong> (Miễn phí)
            </p>
            <p className="flex items-center gap-2 text-zinc-300">
              <Mail className="h-4 w-4 text-sky-400" /> support@ginova.vn
            </p>
            <p className="flex items-center gap-2 text-zinc-300">
              <MapPin className="h-4 w-4 text-sky-400" /> TP. Hồ Chí Minh · Hà Nội · Đà Nẵng
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-white">Ngành hàng chính</h3>
          <ul className="space-y-2">
            <li><Link href="/home?category=dien-thoai" className="hover:text-sky-300">Điện thoại chính hãng</Link></li>
            <li><Link href="/home?category=laptop" className="hover:text-sky-300">Laptop Gaming & Văn phòng</Link></li>
            <li><Link href="/home?category=may-tinh-bang" className="hover:text-sky-300">Máy tính bảng (iPad / Tab)</Link></li>
            <li><Link href="/home?category=dong-ho-thong-minh" className="hover:text-sky-300">Đồng hồ thông minh</Link></li>
            <li><Link href="/home?category=am-thanh" className="hover:text-sky-300">Âm thanh & Tai nghe</Link></li>
            <li><Link href="/home?category=man-hinh" className="hover:text-sky-300">Màn hình & Phụ kiện</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-white">Hỗ trợ khách hàng</h3>
          <ul className="space-y-2">
            <li><Link href="/vouchers" className="hover:text-rose-300">Sự kiện Săn Voucher</Link></li>
            <li><Link href="/orders" className="hover:text-sky-300">Tra cứu đơn hàng</Link></li>
            <li><Link href="/profile" className="hover:text-sky-300">Sổ địa chỉ & Kho Voucher</Link></li>
            <li><Link href="/orders#support" className="hover:text-sky-300">Chính sách bảo hành 12–24 tháng</Link></li>
            <li><Link href="/orders#support" className="hover:text-sky-300">Đổi mới trong 30 ngày</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-white">Thanh toán & Bảo mật</h3>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white">
              <CreditCard className="h-4 w-4 text-sky-400" /> COD / Chuyển khoản
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white">
              Trả góp 0%
            </span>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-200">
            <p className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-4 w-4" /> Bảo mật dữ liệu khách hàng
            </p>
            <p className="mt-1">SĐT & địa chỉ giao hàng được mã hóa AES-256-GCM và xác thực đa lớp.</p>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-900 py-5 text-center text-xs text-zinc-400">
        © {new Date().getFullYear()} GINOVA Store. All rights reserved.
      </div>
    </footer>
  );
}
