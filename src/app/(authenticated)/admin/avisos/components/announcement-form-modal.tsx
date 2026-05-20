"use client";

import { useState, useEffect } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { 
  Megaphone, 
  Save, 
  Loader2, 
  Info, 
  Rocket, 
  AlertTriangle, 
  Target,
  ArrowRight,
  Monitor,
  Smartphone,
  ShieldCheck,
  Zap,
  Tag
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AnnouncementFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  announcement?: any; 
  onSuccess: () => void;
}

export function AnnouncementFormModal({ open, onOpenChange, announcement, onSuccess }: AnnouncementFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    type: "info",
    variant: "premium",
    icon: "bell",
    cta_label: "",
    cta_link: "",
    is_dismissible: true,
    priority: 1,
    target_role: "all",
    start_at: "",
    end_at: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEditing = !!announcement;

  useEffect(() => {
    if (announcement) {
      setFormData({
        title: announcement.title,
        content: announcement.content || "",
        type: announcement.type,
        variant: announcement.variant || "premium",
        icon: announcement.icon || "bell",
        cta_label: announcement.cta_label || "",
        cta_link: announcement.cta_link || "",
        is_dismissible: announcement.is_dismissible,
        priority: announcement.priority,
        target_role: announcement.target_role || "all",
        start_at: announcement.start_at ? announcement.start_at.split('T')[0] : "",
        end_at: announcement.end_at ? announcement.end_at.split('T')[0] : "",
      });
    } else {
      const today = new Date().toISOString().split('T')[0];
      setFormData({
        title: "",
        content: "",
        type: "info",
        variant: "premium",
        icon: "bell",
        cta_label: "",
        cta_link: "",
        is_dismissible: true,
        priority: 1,
        target_role: "all",
        start_at: today,
        end_at: "",
      });
    }
    setErrors({});
  }, [announcement, open]);

  const validateDates = (): boolean => {
    const newErrors: Record<string, string> = {};
    const today = new Date().toISOString().split('T')[0];

    if (!formData.start_at) {
      newErrors.start_at = "Data de início é obrigatória";
    } else if (formData.start_at < today && !isEditing) {
      newErrors.start_at = "Data de início não pode ser no passado";
    }

    if (!formData.end_at) {
      newErrors.end_at = "Data de fim é obrigatória";
    } else if (formData.start_at && formData.end_at < formData.start_at) {
      newErrors.end_at = "Data de fim deve ser após a data de início";
    } else if (formData.start_at && formData.end_at) {
      const startDate = new Date(formData.start_at);
      const endDate = new Date(formData.end_at);
      const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > 30) {
        // Warning only, não bloqueia
        console.warn(`Aviso longo: ${diffDays} dias. Considere dividir em partes.`);
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !validateDates()) return;

    setLoading(true);
    try {
      const dataToSave = {
        ...formData,
        start_at: formData.start_at ? new Date(formData.start_at).toISOString() : new Date().toISOString(),
        end_at: formData.end_at ? new Date(formData.end_at).toISOString() : null,
      };

      if (isEditing) {
        const { error } = await supabase
          .from("announcements")
          .update(dataToSave)
          .eq("id", announcement.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("announcements")
          .insert([dataToSave]);
        if (error) throw error;
      }
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      alert(`Erro ao salvar comunicado: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden bg-background">
        <DialogHeader className="px-6 py-6 border-b space-y-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center text-primary">
              <Megaphone className="w-4.5 h-4.5" />
            </div>
            <DialogTitle className="text-xl font-bold tracking-tight">
              {isEditing ? "Editar comunicado" : "Novo comunicado"}
            </DialogTitle>
          </div>
          <DialogDescription className="text-sm text-muted-foreground">
            Configure as informações e regras de exibição.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="px-6 py-6 flex flex-col gap-8 overflow-y-auto max-h-[65vh] custom-scrollbar bg-white">
            
            {/* 1. CONTEÚDO */}
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold leading-none tracking-tight">Título</label>
                <Input
                  placeholder="Ex: 🚀 Novas aulas disponíveis!"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="h-10 text-sm bg-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold leading-none tracking-tight">Descrição</label>
                <textarea
                  rows={2}
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all resize-none"
                  placeholder="O que os usuários devem saber?"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                />
              </div>
            </div>

            <Separator />

            {/* 2. DATAS */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold leading-none tracking-tight">Data de Início</label>
                  <input
                    type="date"
                    value={formData.start_at}
                    onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    className={cn(
                      "flex h-10 w-full rounded-md border bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all",
                      errors.start_at ? "border-red-500 ring-2 ring-red-500/20" : "border-input"
                    )}
                  />
                  {errors.start_at && <p className="text-xs text-red-500">{errors.start_at}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold leading-none tracking-tight">Data de Fim</label>
                  <input
                    type="date"
                    value={formData.end_at}
                    onChange={(e) => setFormData({ ...formData, end_at: e.target.value })}
                    min={formData.start_at || new Date().toISOString().split('T')[0]}
                    className={cn(
                      "flex h-10 w-full rounded-md border bg-white px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all",
                      errors.end_at ? "border-red-500 ring-2 ring-red-500/20" : "border-input"
                    )}
                  />
                  {errors.end_at && <p className="text-xs text-red-500">{errors.end_at}</p>}
                </div>
              </div>
            </div>

            <Separator />

            {/* 2. CATEGORIA E ESTILO */}
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-semibold leading-none tracking-tight flex items-center gap-2">
                  <Tag className="w-4 h-4 text-muted-foreground" /> Categoria do aviso
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { v: 'info', l: 'Informativo', i: Info },
                    { v: 'success', l: 'Novidade', i: Rocket },
                    { v: 'warning', l: 'Campanha', i: Target },
                    { v: 'error', l: 'Manutenção', i: AlertTriangle },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: opt.v })}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-md border text-sm font-medium transition-all text-left",
                        formData.type === opt.v ? "bg-muted/30 border-primary ring-1 ring-primary/20 text-foreground" : "text-muted-foreground hover:bg-muted/50"
                      )}
                    >
                      <opt.i className="w-4 h-4 shrink-0" />
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-semibold leading-none tracking-tight flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-muted-foreground" /> Variante Visual
                </label>
                <div className="flex bg-muted/20 p-1 rounded-lg border">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, variant: "minimal" })}
                    className={cn(
                      "flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-2",
                      formData.variant === "minimal" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Minimal
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, variant: "premium" })}
                    className={cn(
                      "flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-2",
                      formData.variant === "premium" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Premium
                  </button>
                </div>
              </div>
            </div>

            <Separator />

            {/* 3. AÇÃO & ACESSO */}
            <div className="space-y-6">
              <div className="space-y-4 p-4 rounded-md border bg-white border-dashed">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Botão (CTA)</label>
                  <Input
                    placeholder="Ex: Ver agora"
                    value={formData.cta_label}
                    onChange={(e) => setFormData({ ...formData, cta_label: e.target.value })}
                    className="h-9 bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Link / Rota</label>
                  <Input
                    placeholder="/cursos ou https://..."
                    value={formData.cta_link}
                    onChange={(e) => setFormData({ ...formData, cta_link: e.target.value })}
                    className="h-9 bg-white"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-semibold leading-none tracking-tight flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-muted-foreground" /> Público-alvo
                </label>
                <div className="flex bg-muted/20 p-1 rounded-md border">
                  {['all', 'user', 'admin'].map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setFormData({ ...formData, target_role: role })}
                      className={cn(
                        "flex-1 py-1.5 px-2 rounded-sm text-[11px] font-bold transition-all uppercase tracking-tighter",
                        formData.target_role === role ? "bg-white shadow-sm text-foreground border border-muted" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {role === 'all' ? 'Todos' : role === 'admin' ? 'Admins' : 'Membros'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-lg border bg-white">
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-semibold">Exibir botão de fechar</span>
                    <span className="text-xs text-muted-foreground">Permite que o usuário descarte o aviso</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, is_dismissible: !formData.is_dismissible })}
                    className={cn(
                      "w-10 h-5.5 rounded-full transition-all relative",
                      formData.is_dismissible ? "bg-primary" : "bg-muted-foreground/30"
                    )}
                  >
                    <div className={cn(
                      "absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white transition-all shadow-sm",
                      formData.is_dismissible ? "left-5" : "left-0.5"
                    )} />
                  </button>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-semibold leading-none tracking-tight flex items-center gap-2">
                  <Zap className="w-4 h-4 text-muted-foreground" /> Prioridade (1-5)
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setFormData({ ...formData, priority: p })}
                      className={cn(
                        "flex-1 h-8 rounded-md border text-xs font-bold transition-all",
                        formData.priority === p 
                          ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/10" 
                          : "bg-white hover:bg-muted text-muted-foreground border-border/40"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

          </div>

          <DialogFooter className="px-6 py-5 border-t bg-white">
            <Button 
              variant="link" 
              type="button" 
              onClick={() => onOpenChange(false)} 
              className="text-muted-foreground hover:text-foreground font-semibold no-underline mr-auto"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={loading || !formData.title} 
              className="h-10 px-6 font-bold gap-2 shadow-sm rounded-md"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {isEditing ? "Salvar alterações" : "Criar aviso"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
