"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function RootRedirectPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user?.role === "OWNER" || user?.role === "ADMIN") router.replace("/admin");
    else if (user?.role === "STAFF") router.replace("/staff");
    else router.replace("/home");
  }, [user, loading, router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center text-sm text-zinc-300">
      Đang tải GINOVA...
    </div>
  );
}
