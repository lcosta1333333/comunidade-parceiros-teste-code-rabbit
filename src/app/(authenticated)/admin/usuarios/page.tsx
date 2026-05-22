"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";
import { logAdminAction } from "@/lib/admin/audit-log";
import { toast } from "sonner";
import { 
  Users, Search, Shield, ShieldOff, Trash2,
 Loader2, AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Profile = {
  id: string;
  name: string;
  email?: string;
  avatar_url?: string;
  is_admin: boolean;
  created_at: string;
  xp?: number;
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  useEffect(() => { fetchProfiles(); }, []);

  async function fetchProfiles() {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) setProfiles(data as Profile[]);
    setIsLoading(false);
  }

  async function toggleAdmin(profile: Profile) {
    // Proteção anti auto-demoção
    if (profile.id === currentUser?.id) {
      toast.error("Você não pode alterar suas próprias permissões de admin.");
      return;
    }

    setIsProcessing(profile.id);
    const newValue = !profile.is_admin;

    const { error } = await supabase
      .from("profiles")
      .update({ is_admin: newValue })
      .eq("id", profile.id);

    if (!error) {
      setProfiles(prev => prev.map((p: any) => 
        p.id === profile.id ? { ...p, is_admin: newValue } : p
      ));
      toast.success(
        newValue 
          ? `${profile.name} agora é administrador.` 
          : `${profile.name} não é mais administrador.`
      );
      if (currentUser?.id) {
        logAdminAction({
          action: "toggle_admin",
          target_type: "user",
          target_id: profile.id,
          performed_by: currentUser.id,
          meta: { from: profile.is_admin, to: newValue, name: profile.name },
        });
      }
    } else {
      toast.error("Erro ao alterar permissão. Tente novamente.");
    }
    setIsProcessing(null);
  }

  async function confirmDeleteUser() {
    if (!deleteTarget) return;
    if (deleteTarget.id === currentUser?.id) {
      toast.error("Você não pode excluir sua própria conta pelo admin.");
      setDeleteTarget(null);
      return;
    }

    setIsProcessing(deleteTarget.id);
    const { error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", deleteTarget.id);

    if (!error) {
      setProfiles(prev => prev.filter(p => p.id !== deleteTarget.id));
      toast.success(`Perfil de ${deleteTarget.name} removido com sucesso.`);
      if (currentUser?.id) {
        logAdminAction({
          action: "delete_user",
          target_type: "user",
          target_id: deleteTarget.id,
          performed_by: currentUser.id,
          meta: { name: deleteTarget.name },
        });
      }
    } else {
      toast.error("Erro ao excluir perfil. Verifique os logs.");
    }
    setIsProcessing(null);
    setDeleteTarget(null);
    setDeleteConfirmText("");
  }

  const filteredProfiles = profiles.filter(p => 
    (p.name?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (p.id.toLowerCase()).includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <div className="flex flex-col gap-2xl">
        <header className="flex items-center justify-between gap-md">
          <div className="flex flex-col gap-xs font-bold">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-5 h-5 text-primary" />
              <span className="text-12 font-bold text-primary tracking-tight">Gestão de Membros</span>
            </div>
            <h1 className="text-32 font-bold text-foreground tracking-tight">Usuários da Comunidade</h1>
            <p className="text-16 text-muted-foreground">Gerencie permissões e visualize a base de membros ativos.</p>
          </div>

          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar por nome..." 
              className="pl-9 h-11 bg-card rounded-xl border-border/40 focus:ring-primary/20"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </header>

        <div className="bg-card border border-border/40 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-muted/30 border-b border-border/40 text-12 font-bold text-muted-foreground tracking-tight">
                <tr>
                  <th className="px-xl py-lg">Membro</th>
                  <th className="px-xl py-lg text-center">Status</th>
                  <th className="px-xl py-lg">XP / Nível</th>
                  <th className="px-xl py-lg">Data de Ingresso</th>
                  <th className="px-xl py-lg text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {isLoading ? (
                  [1, 2, 3, 4, 5].map((i: any) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-xl py-xl"><div className="h-10 w-40 bg-muted rounded-lg" /></td>
                      <td className="px-xl py-xl"><div className="h-6 w-16 bg-muted rounded-full mx-auto" /></td>
                      <td className="px-xl py-xl"><div className="h-6 w-20 bg-muted rounded" /></td>
                      <td className="px-xl py-xl"><div className="h-6 w-32 bg-muted rounded" /></td>
                      <td className="px-xl py-xl"><div className="h-8 w-8 bg-muted rounded float-right" /></td>
                    </tr>
                  ))
                ) : filteredProfiles.length > 0 ? (
                  filteredProfiles.map((profile: any) => {
                    const isSelf = profile.id === currentUser?.id;
                    return (
                      <tr key={profile.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="px-xl py-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden shrink-0">
                              {profile.avatar_url ? (
                                <img src={profile.avatar_url} className="w-full h-full object-cover" alt={profile.name || "Avatar do usuário"} />
                              ) : (
                                <span className="text-14 font-bold text-primary">{(profile.name || "?").charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <div className="flex flex-col gap-0.5">
                              <span className="text-16 font-semibold text-foreground inline-flex items-center gap-1.5">
                                {profile.name || "Sem Nome"}
                                {profile.is_admin && <Shield className="w-3.5 h-3.5 text-primary" />}
                                {isSelf && <span className="text-10 font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">Você</span>}
                              </span>
                              <span className="text-12 text-muted-foreground font-medium truncate max-w-[200px]">{profile.id}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-xl py-xl text-center">
                          <span className={cn(
                            "px-3 py-1 rounded-full text-12 font-bold tracking-wide uppercase",
                            profile.is_admin 
                              ? "bg-primary/10 text-primary border border-primary/20" 
                              : "bg-muted text-muted-foreground border border-border/50"
                          )}>
                            {profile.is_admin ? "Administrador" : "Membro"}
                          </span>
                        </td>
                        <td className="px-xl py-xl">
                          <div className="flex flex-col">
                            <span className="text-14 font-bold text-foreground">{profile.xp || 0} XP</span>
                            <span className="text-12 text-muted-foreground uppercase font-bold tracking-tight">Nível {Math.floor((profile.xp || 0) / 100) + 1}</span>
                          </div>
                        </td>
                        <td className="px-xl py-xl text-14 text-muted-foreground font-medium">
                          {new Date(profile.created_at).toLocaleDateString("pt-BR")}
                        </td>
                        <td className="px-xl py-xl text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => toggleAdmin(profile)}
                              disabled={isProcessing === profile.id || isSelf}
                              className={cn(
                                "w-9 h-9 transition-all",
                                isSelf ? "opacity-30 cursor-not-allowed" :
                                profile.is_admin ? "text-primary hover:text-primary hover:bg-primary/10" : "text-muted-foreground hover:text-foreground"
                              )}
                              title={isSelf ? "Você não pode alterar suas próprias permissões" : profile.is_admin ? "Remover Admin" : "Tornar Admin"}
                            >
                              {isProcessing === profile.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                              ) : profile.is_admin ? (
                                <ShieldOff className="w-4 h-4" />
                              ) : (
                                <Shield className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => { setDeleteTarget(profile); setDeleteConfirmText(""); }}
                              disabled={isProcessing === profile.id || isSelf}
                              className={cn(
                                "w-9 h-9 transition-all",
                                isSelf ? "opacity-30 cursor-not-allowed" : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              )}
                              title={isSelf ? "Você não pode excluir sua própria conta" : "Excluir Usuário"}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-xl py-2xl text-center">
                      <div className="flex flex-col items-center gap-3">
                        <AlertCircle className="w-10 h-10 text-muted-foreground/30" />
                        <p className="text-16 text-muted-foreground italic font-medium">Nenhum membro encontrado.</p>
                        <Button variant="link" onClick={() => setSearchTerm("")}>Limpar busca</Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dialog de Confirmação de Exclusão */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) { setDeleteTarget(null); setDeleteConfirmText(""); } }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              Excluir Usuário permanentemente?
            </DialogTitle>
            <DialogDescription>
              Esta ação removerá o perfil de **{deleteTarget?.name}** da plataforma.
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 flex flex-col gap-4">
            <div className="bg-destructive/5 border border-destructive/10 p-4 rounded-lg flex items-start gap-3">
               <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
               <p className="text-14 leading-relaxed text-destructive/80 font-medium">
                 O usuário perderá acesso imediato ao conteúdo e progresso. Esta ação **não pode ser desfeita**.
               </p>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-14 text-foreground font-bold tracking-tight opacity-60">Confirmação de Segurança</p>
              <p className="text-14 text-muted-foreground font-medium mb-1">
                Digite <span className="font-bold text-foreground bg-muted px-1.5 py-0.5 rounded">{deleteTarget?.name}</span> para confirmar:
              </p>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Confirme o nome do usuário..."
                className="h-11 border-destructive/30 focus-visible:ring-destructive/30 rounded-lg"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => { setDeleteTarget(null); setDeleteConfirmText(""); }} className="font-bold text-muted-foreground">
              Cancelar
            </Button>
            <Button 
              variant="destructive"
              disabled={deleteConfirmText !== deleteTarget?.name || isProcessing === deleteTarget?.id}
              onClick={confirmDeleteUser}
              className="font-bold h-11 px-8 rounded-lg shadow-lg active:scale-[0.98] transition-all min-w-[140px]"
            >
              {isProcessing === deleteTarget?.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmar Exclusão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
