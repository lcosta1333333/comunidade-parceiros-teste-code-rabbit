"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminStateMessage } from "@/components/admin/admin-components";
import { useAuth } from "@/providers/auth-provider";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAdmin, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    console.log("AdminLayout: Auth State check:", { isAuthenticated, isAdmin, isLoading });
    if (!isLoading && isAuthenticated && !isAdmin) {
      console.warn("Acesso negado: Usuário não é administrador.");
      router.replace("/home");
    }
  }, [isLoading, isAdmin, isAuthenticated, router]);

  if (isLoading || !isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-20 bg-background">
        <AdminStateMessage type="loading" message="Verificando permissões de acesso..." />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 h-full overflow-hidden bg-muted/5">
      <main className="flex-1 overflow-y-auto custom-scrollbar animate-in fade-in duration-700">
        <div className="max-w-[1400px] mx-auto p-6 md:p-10 lg:p-12">
          {children}
        </div>
      </main>
    </div>
  );
}
