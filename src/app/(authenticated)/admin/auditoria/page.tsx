"use client";
export const dynamic = 'force-dynamic';

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { History, User, FileText, Flag, Shield, ToggleRight, Loader2, AlertCircle } from "lucide-react";
import { formatTimeAgo } from "@/lib/utils/format-time-ago";
import { cn } from "@/lib/utils";

interface AuditEntry {
  id: string;
  action: string;
  target_type: string;
  target_id: string;
  performed_by: string;
  meta: Record<string, unknown>;
  created_at: string;
  performer?: { name: string; avatar_url?: string };
}

const ACTION_LABELS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  toggle_admin:        { label: "Alterou permissão de admin", icon: Shield, color: "text-primary bg-primary/10" },
  toggle_feature_flag: { label: "Alterou feature flag",       icon: ToggleRight, color: "text-amber-600 bg-amber-100" },
  delete_post:         { label: "Deletou post",               icon: FileText, color: "text-red-500 bg-red-100" },
  delete_user:         { label: "Removeu usuário",            icon: User, color: "text-red-600 bg-red-100" },
  resolve_report:      { label: "Resolveu denúncia",          icon: Flag, color: "text-emerald-600 bg-emerald-100" },
};

export default function AdminAuditLogPage() {
  const { data: entries, isLoading, error } = useQuery<AuditEntry[]>({
    queryKey: ["admin_audit_log"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_audit_log")
        .select(`
          id, action, target_type, target_id, performed_by, meta, created_at,
          performer:profiles!performed_by (name, avatar_url)
        `)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw new Error(error.message);
      return (data || []).map((e: any) => ({
        ...e,
        performer: Array.isArray(e.performer) ? e.performer[0] : e.performer,
      }));
    },
    staleTime: 1000 * 30, // refresh a cada 30s
  });

  return (
    <div className="flex flex-col gap-2xl">
      <header className="flex flex-col gap-xs">
        <div className="flex items-center gap-2 mb-1">
          <History className="w-5 h-5 text-primary" />
          <span className="text-12 font-bold text-primary tracking-tight">Governança</span>
        </div>
        <h1 className="text-32 font-bold text-foreground tracking-tight">Histórico de Ações</h1>
        <p className="text-16 text-muted-foreground max-w-2xl">
          Trilha de auditoria completa de todas as ações administrativas realizadas na plataforma.
        </p>
      </header>

      <div className="bg-card border border-border/40 rounded-2xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center p-2xl gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-14 font-medium">Carregando histórico...</span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center p-2xl gap-3 text-destructive">
            <AlertCircle className="w-5 h-5" />
            <span className="text-14 font-medium">Erro ao carregar histórico. Execute a migration 15 no Supabase.</span>
          </div>
        ) : (entries || []).length === 0 ? (
          <div className="flex flex-col items-center justify-center p-2xl gap-3 text-muted-foreground">
            <History className="w-10 h-10 opacity-20" />
            <p className="text-14 font-medium">Nenhuma ação registrada ainda.</p>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {entries!.map((entry) => {
              const meta = ACTION_LABELS[entry.action] || {
                label: entry.action,
                icon: History,
                color: "text-muted-foreground bg-muted",
              };
              const Icon = meta.icon;
              const names = (entry.performer?.name || "Admin").trim().split(" ");
              const initials = names.length > 1
                ? (names[0][0] + names[names.length - 1][0]).toUpperCase()
                : names[0].substring(0, 2).toUpperCase();

              return (
                <div key={entry.id} className="flex items-start gap-4 px-5 py-4 hover:bg-muted/20 transition-colors">
                  {/* Actor Avatar */}
                  <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden shrink-0 mt-0.5">
                    {entry.performer?.avatar_url ? (
                      <img src={entry.performer.avatar_url} className="w-full h-full object-cover" alt="" />
                    ) : (
                      <span className="text-12 font-bold text-primary">{initials}</span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex flex-col gap-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-14 font-bold text-foreground">{entry.performer?.name || "Admin"}</span>
                      <div className={cn("flex items-center gap-1 px-2 py-0.5 rounded-full text-12 font-bold", meta.color)}>
                        <Icon className="w-3 h-3" />
                        {meta.label}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-12 text-muted-foreground flex-wrap">
                      <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-12">{entry.target_type}/{entry.target_id.substring(0, 8)}…</span>
                      {Object.keys(entry.meta || {}).length > 0 && (
                        <span className="text-muted-foreground/70">
                          {JSON.stringify(entry.meta)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Time */}
                  <span className="text-12 text-muted-foreground shrink-0">{formatTimeAgo(entry.created_at)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
