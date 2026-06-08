"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useFeatureFlags, FeatureFlag } from "@/hooks/use-feature-flag";
import { useAuth } from "@/providers/auth-provider";
import { logAdminAction } from "@/lib/admin/audit-log";
import { toast } from "sonner";
import { ToggleLeft, ToggleRight, Zap, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminFeatureFlagsPage() {
  const { data: flags, isLoading } = useFeatureFlags();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  async function handleToggle(flag: FeatureFlag) {
    if (togglingKey) return;
    setTogglingKey(flag.key);

    const newValue = !flag.enabled;

    try {
      const res = await fetch("/api/db-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryName: "adminUpdateFeatureFlag", args: [flag.key, newValue, user?.id] })
      });

      if (!res.ok) throw new Error(await res.text());

      // Invalida o cache das flags
      await queryClient.invalidateQueries({ queryKey: ["feature_flags"] });
      await queryClient.invalidateQueries({ queryKey: ["feature_flag", flag.key] });

      // Registra na auditoria
      if (user?.id) {
        logAdminAction({
          action: "toggle_feature_flag",
          target_type: "feature_flag",
          target_id: flag.key,
          performed_by: user.id,
          meta: { from: flag.enabled, to: newValue },
        });
      }

      toast.success(`${flag.label} ${newValue ? "habilitada" : "desabilitada"}.`);
    } catch (err: any) {
      toast.error(`Erro ao atualizar flag: ${err.message}`);
    } finally {
      setTogglingKey(null);
    }
  }

  return (
    <div className="flex flex-col gap-2xl">
      <header className="flex flex-col gap-xs">
        <div className="flex items-center gap-2 mb-1">
          <Zap className="w-5 h-5 text-primary" />
          <span className="text-12 font-bold text-primary uppercase tracking-wider">CMS</span>
        </div>
        <h1 className="text-32 font-bold text-foreground tracking-tight">Feature Flags</h1>
        <p className="text-16 text-muted-foreground max-w-2xl">
          Habilite ou desabilite funcionalidades da plataforma em tempo real, sem necessidade de deploy.
        </p>
      </header>

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 flex items-center gap-3 text-amber-700 text-14 font-medium">
        <span className="text-xl">⚡</span>
        Mudanças entram em vigor em até 5 minutos (cache do cliente). Use com cuidado em produção.
      </div>

      <div className="flex flex-col gap-sm">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-card border border-border/40 rounded-2xl p-5 flex items-center gap-4 animate-pulse">
              <div className="w-12 h-6 bg-muted rounded-full" />
              <div className="flex flex-col gap-2 flex-1">
                <div className="w-40 h-4 bg-muted/70 rounded" />
                <div className="w-64 h-3 bg-muted/40 rounded" />
              </div>
            </div>
          ))
        ) : (flags || []).map((flag) => {
          const isToggling = togglingKey === flag.key;
          return (
            <div
              key={flag.key}
              className={cn(
                "bg-card border rounded-2xl p-5 flex items-center gap-4 transition-all",
                flag.enabled
                  ? "border-primary/20 shadow-sm"
                  : "border-border/40 opacity-70"
              )}
            >
              {/* Toggle */}
              <button
                onClick={() => handleToggle(flag)}
                disabled={isToggling}
                className="shrink-0 transition-transform active:scale-90"
                aria-label={`Toggle ${flag.label}`}
              >
                {isToggling ? (
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                ) : flag.enabled ? (
                  <ToggleRight className="w-9 h-9 text-primary" />
                ) : (
                  <ToggleLeft className="w-9 h-9 text-muted-foreground" />
                )}
              </button>

              {/* Info */}
              <div className="flex flex-col gap-0.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-15 font-bold text-foreground">{flag.label}</span>
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-11 font-bold uppercase tracking-wide",
                    flag.enabled
                      ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                      : "bg-muted text-muted-foreground border border-border/50"
                  )}>
                    {flag.enabled ? "Ativo" : "Inativo"}
                  </span>
                </div>
                {flag.description && (
                  <p className="text-13 text-muted-foreground">{flag.description}</p>
                )}
                <p className="text-11 text-muted-foreground/60 font-mono mt-0.5">{flag.key}</p>
              </div>

              {/* Updated at */}
              <span className="text-12 text-muted-foreground shrink-0 hidden md:block">
                {new Date(flag.updated_at).toLocaleDateString("pt-BR")}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
