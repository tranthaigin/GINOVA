"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { ChatWidget } from "./ChatWidget";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();

  const isAdminRoute = pathname.startsWith("/admin");
  const isStaffRoute = pathname.startsWith("/staff");
  const isProtectedCustomerRoute =
    pathname.startsWith("/cart") ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/payment");
  const isWorkspaceRoute = isAdminRoute || isStaffRoute;

  useEffect(() => {
    if (loading) return;

    if (!user) {
      if (isWorkspaceRoute || isProtectedCustomerRoute) {
        router.replace("/login");
      }
      return;
    }

    if (user.role === "OWNER" || user.role === "ADMIN") {
      if (!isAdminRoute) router.replace("/admin");
    } else if (user.role === "STAFF" && !isStaffRoute) {
      router.replace("/staff");
    } else if (user.role === "CUSTOMER" && isWorkspaceRoute) {
      router.replace("/home");
    }
  }, [user, loading, isAdminRoute, isStaffRoute, isWorkspaceRoute, isProtectedCustomerRoute, router]);

  if (isWorkspaceRoute) {
    const canAdmin = user && (user.role === "OWNER" || user.role === "ADMIN");
    if (loading || !user || (isAdminRoute && !canAdmin) || (isStaffRoute && user.role !== "STAFF")) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-300">
          Đang kiểm tra quyền truy cập...
        </div>
      );
    }
    return <>{children}</>;
  }

  if (user && (user.role === "OWNER" || user.role === "ADMIN" || user.role === "STAFF")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-300">
        Đang chuyển hướng về không gian làm việc...
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-220px)]">{children}</main>
      <Footer />
      <ChatWidget />
    </>
  );
}
