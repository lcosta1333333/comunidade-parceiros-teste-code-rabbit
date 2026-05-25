"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { supabase } from "@/lib/supabase/client";
import { ensureValidSupabaseSession } from "@/lib/supabase/auth-helper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Save, User, Mail, Calendar, CheckCircle2, AlertCircle, Lock, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppContainer } from "@/components/shared/app-container";

type FeedbackState = {
  type: "success" | "error";
  message: string;
} | null;

export default function ConfiguracoesPage() {
  const { user, session } = useAuth();
  const _router = useRouter();

  // Profile data
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [originalAvatarUrl, setOriginalAvatarUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [createdAt, setCreatedAt] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [originalName, setOriginalName] = useState("");

  // Load profile on mount
  useEffect(() => {
    if (!user) return;

    async function loadProfile() {
      const { data, error } = await supabase
        .from("profiles")
        .select("name, avatar_url, created_at")
        .eq("id", user!.id)
        .single();

      if (!error && data) {
        setName(data.name || "");
        setOriginalName(data.name || "");
        setAvatarUrl(data.avatar_url || "");
        setOriginalAvatarUrl(data.avatar_url || "");
        setCreatedAt(data.created_at);
      }
      setIsLoadingProfile(false);
    }

    loadProfile();
  }, [user]);

  const hasChanges = name.trim() !== originalName || avatarUrl !== originalAvatarUrl;

  // Save profile
  async function handleSave() {
    if (!user || !name.trim()) return;
    setIsSaving(true);
    setFeedback(null);

    // Verificação de existência para salvar com segurança
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .single();

    let error;

    if (!existingProfile) {
      // Se não existe, cria (insert)
      const { error: insertError } = await supabase
        .from("profiles")
        .insert({ id: user.id, name: name.trim(), avatar_url: avatarUrl });
      error = insertError;
    } else {
      // Se existe, atualiza (update)
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ name: name.trim(), avatar_url: avatarUrl })
        .eq("id", user.id);
      error = updateError;
    }

    if (error) {
      setFeedback({ type: "error", message: "Erro ao salvar. Tente novamente." });
    } else {
      setOriginalName(name.trim());
      setOriginalAvatarUrl(avatarUrl);
      setFeedback({ type: "success", message: "Perfil atualizado com sucesso!" });
    }
    setIsSaving(false);

    // Auto-dismiss feedback after 4s
    setTimeout(() => setFeedback(null), 4000);
  }

  // Avatar Upload handler
  async function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    try {
      if (!event.target.files || event.target.files.length === 0) return;
      
      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const filePath = `${user?.id}/${Date.now()}.${fileExt}`;

      setIsUploading(true);
      setFeedback(null);

      // Verificação de segurança da sessão do Supabase antes do upload
      await ensureValidSupabaseSession(session, user?.id);

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setAvatarUrl(publicUrl);
    } catch (_error) {
      setFeedback({ type: "error", message: "Erro ao fazer upload do avatar. Verifique se o bucket 'avatars' existe." });
    } finally {
      setIsUploading(false);
    }
  }

  // Format date
  function formatDate(iso: string) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  if (isLoadingProfile) {
    return (
      <AppContainer className="py-2xl gap-2xl">
        <header className="mb-xl flex flex-col gap-s">
          <h1 className="text-32 font-bold text-foreground tracking-tight">Editar perfil</h1>
          <p className="text-16 text-muted-foreground">
            Gerencie seu perfil e credenciais.
          </p>
        </header>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </AppContainer>
    );
  }

  return (
    <AppContainer className="py-2xl gap-2xl">
      <header className="flex flex-col gap-s">
        <h1 className="text-32 font-bold text-foreground tracking-tight">Editar perfil</h1>
        <p className="text-16 text-muted-foreground">
          Gerencie suas informações de perfil e conta.
        </p>
      </header>

      <div className="w-full max-w-xl flex flex-col gap-8">

        {/* === PERFIL === */}
        <section className="flex flex-col gap-5">
          <h2 className="text-20 font-bold text-foreground flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Perfil
          </h2>
          <div className="rounded-2xl border bg-card p-6 flex flex-col gap-5 shadow-sm">
            {/* Avatar preview */}
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0 overflow-hidden relative group cursor-pointer">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-24 font-bold text-primary">
                    {name.charAt(0).toUpperCase() || "?"}
                  </span>
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 rounded-full transition-opacity" />
                <div className="absolute inset-0 hidden group-hover:flex items-center justify-center flex-col gap-0.5 z-10">
                  {isUploading ? (
                    <Loader2 className="w-5 h-5 text-primary animate-spin drop-shadow" />
                  ) : (
                    <>
                      <Camera className="w-5 h-5 text-primary drop-shadow-md" />
                      <span className="text-[9px] font-bold text-primary drop-shadow">Trocar</span>
                    </>
                  )}
                </div>
                <input 
                  type="file" 
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-20"
                  onChange={handleAvatarUpload}
                  disabled={isUploading}
                  title="Trocar avatar"
                />
              </div>
              <div className="flex flex-col gap-0.5">
                <p className="text-16 font-bold text-foreground">{name || "Sem nome"}</p>
                <p className="text-14 text-muted-foreground">{user?.email}</p>
              </div>
            </div>

            <div className="h-px bg-border" />

            {/* Name field */}
            <div className="flex flex-col gap-2">
              <label htmlFor="settings-name" className="text-14 font-semibold text-foreground">
                Nome
              </label>
              <Input
                id="settings-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                className="h-11"
              />
            </div>

            {/* Email (read-only) */}
            <div className="flex flex-col gap-2">
              <span className="text-14 font-semibold text-foreground flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                Email
              </span>
              <div className="h-11 px-3 rounded-lg bg-muted/50 border border-border flex items-center">
                <span className="text-14 text-muted-foreground">{user?.email}</span>
              </div>
              <p className="text-12 text-muted-foreground/70">O email não pode ser alterado.</p>
            </div>

            {/* Created at */}
            <div className="flex flex-col gap-2">
              <span className="text-14 font-semibold text-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                Membro desde
              </span>
              <div className="h-11 px-3 rounded-lg bg-muted/50 border border-border flex items-center">
                <span className="text-14 text-muted-foreground">{formatDate(createdAt)}</span>
              </div>
            </div>

            {/* Feedback */}
            {feedback && (
              <div className={cn(
                "flex items-center gap-2 px-4 py-3 rounded-xl text-14 font-medium animate-in fade-in duration-300",
                feedback.type === "success" && "bg-success/10 text-success border border-success/10",
                feedback.type === "error" && "bg-destructive/10 text-destructive border border-destructive/10"
              )}>
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                {feedback.message}
              </div>
            )}

            {/* Save button */}
            <Button
              onClick={handleSave}
              disabled={isSaving || !hasChanges || !name.trim()}
              className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-11 shadow-sm transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Salvar alterações
            </Button>
          </div>
        </section>

        {/* ─── Seção: Alterar Senha ─── */}
        <section>
          <h2 className="text-20 font-bold text-foreground flex items-center gap-2 mb-4">
            <Lock className="w-5 h-5 text-muted-foreground" />
            Alterar Senha
          </h2>
          <PasswordChangeSection />
        </section>
      </div>
    </AppContainer>
  );
}

function PasswordChangeSection() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const isValid = newPassword.length >= 6 && newPassword === confirmPassword;

  async function handlePasswordChange() {
    if (!isValid) return;
    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });

      if (!res.ok) {
        const data = await res.json();
        setFeedback({ type: "error", message: data.error || "Erro ao atualizar senha." });
      } else {
        setFeedback({ type: "success", message: "Senha atualizada com sucesso!" });
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (_error) {
      setFeedback({ type: "error", message: "Erro ao atualizar senha." });
    }
    setIsSaving(false);
    setTimeout(() => setFeedback(null), 4000);
  }

  return (
    <div className="rounded-2xl border bg-card p-6 flex flex-col gap-5 shadow-sm">
      <div className="flex flex-col gap-2">
        <label htmlFor="new-password" className="text-14 font-semibold text-foreground">Nova Senha</label>
        <Input
          id="new-password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Mínimo 6 caracteres"
          className="h-11"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="confirm-password" className="text-14 font-semibold text-foreground">Confirmar Nova Senha</label>
        <Input
          id="confirm-password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Repita a nova senha"
          className="h-11"
        />
        {confirmPassword && newPassword !== confirmPassword && (
          <p className="text-12 text-red-500 font-medium">As senhas não coincidem.</p>
        )}
      </div>

      {feedback && (
        <div className={cn(
          "flex items-center gap-2 px-4 py-3 rounded-xl text-14 font-medium animate-in fade-in duration-300",
          feedback.type === "success" && "bg-success/10 text-success border border-success/10",
          feedback.type === "error" && "bg-destructive/10 text-destructive border border-destructive/10"
        )}>
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          {feedback.message}
        </div>
      )}

      <Button
        onClick={handlePasswordChange}
        disabled={!isValid || isSaving}
        className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-11 shadow-sm transition-all active:scale-[0.98] disabled:opacity-50"
      >
        {isSaving ? (
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
        ) : (
          <Lock className="w-4 h-4 mr-2" />
        )}
        Atualizar Senha
      </Button>
    </div>
  );
}
