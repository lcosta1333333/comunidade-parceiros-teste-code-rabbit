"use client";

import { AppLayout } from "@/layouts/app-layout";
import { useAuth } from "@/providers/auth-provider";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ProfileModalProvider } from "@/providers/profile-modal-provider";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isLoading && !isAuthenticated && pathname !== '/login') {
      console.log("AuthenticatedLayout: No session found, redirecting...");
      router.replace("/login");
    }
  }, [mounted, isLoading, isAuthenticated, router, pathname]);

  if (!mounted) return null;

  return (
    <ProfileModalProvider>
      <AppLayout>{children}</AppLayout>
    </ProfileModalProvider>
  );
}
