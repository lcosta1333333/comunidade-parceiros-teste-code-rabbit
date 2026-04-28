"use client";

import { AdminReportList } from "@/features/moderation/components/admin-report-list";
import { ShieldCheck } from "lucide-react";

import { ShieldAlert } from "lucide-react";

export default function ModerationPage() {
  return (
    <div className="flex flex-col gap-2xl">
      <header className="flex flex-col gap-xs font-bold">
        <div className="flex items-center gap-2 mb-1">
          <ShieldAlert className="w-5 h-5 text-primary" />
          <span className="text-12 font-bold text-primary tracking-tight">Gestão de Risco</span>
        </div>
        <h1 className="text-32 font-bold text-foreground tracking-tight">Moderação de Conteúdo</h1>
        <p className="text-16 text-muted-foreground max-w-2xl">
          Analise denúncias enviadas pelos membros da comunidade. Decida se o conteúdo deve ser removido ou se a denúncia deve ser ignorada.
        </p>
      </header>

      <section className="flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <h2 className="text-20 font-bold text-foreground flex items-center gap-2">
            Denúncias Pendentes
          </h2>
          <div className="text-12 font-bold text-muted-foreground bg-muted px-2 py-1 rounded">
            Fila Prioritária
          </div>
        </div>
        <AdminReportList />
      </section>
    </div>
  );
}
