import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { ChatWidget } from "@/components/ChatWidget";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GINOVA — Hệ thống bán lẻ Điện thoại, Laptop, Phụ kiện chính hãng",
  description: "Mua điện thoại, laptop, phụ kiện chính hãng giá tốt tại GINOVA. Giao nhanh toàn quốc, trả góp 0%, bảo hành 12 tháng.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark">
      <body className={`${beVietnamPro.className} min-h-screen bg-zinc-950 text-zinc-100 antialiased`}>
        <AuthProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-160px)]">{children}</main>
          <footer className="border-t border-zinc-900 bg-zinc-950 py-8 text-center text-xs text-zinc-500">
            <p>© {new Date().getFullYear()} GINOVA Store · Hotline 1800 6868 · Bảo hành chính hãng toàn quốc.</p>
          </footer>
          <ChatWidget />
        </AuthProvider>
      </body>
    </html>
  );
}
