import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { ChatWidget } from "@/components/ChatWidget";

export const metadata: Metadata = {
  title: "GINOVA — Công nghệ chính hãng",
  description: "Hệ thống bán lẻ điện thoại, laptop và phụ kiện chính hãng GINOVA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <AuthProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-140px)]">{children}</main>
          <footer className="border-t border-zinc-900 bg-zinc-950 py-8 text-center text-xs text-zinc-500">
            <p>© {new Date().getFullYear()} GINOVA Store. Bảo mật dữ liệu khách hàng chuẩn AES-256 & JWT.</p>
          </footer>
          <ChatWidget />
        </AuthProvider>
      </body>
    </html>
  );
}
