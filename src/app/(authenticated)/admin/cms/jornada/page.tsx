"use client";

import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { AppContainer } from "@/components/shared/app-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { HomeJourneyConfig } from "../../../home/utils/home-logic";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { 
  Info, 
  Loader2, 
  Save, 
  Plus, 
  Trash2, 
  Sparkles, 
  Map as MapIcon,
  CheckCircle2,
  Rocket
} from "lucide-react";
import { JourneyCard } from "../../../home/components/dashboard-sections";
import { 
  AdminHeader, 
  AdminSection, 
  AdminActionButton, 
  AdminStateMessage 
} from "@/components/admin/admin-components";

// --- COMPONENTES AUXILIARES ---

function LabelWithHelper({ 
  label, 
  helper, 
  tooltip 
}: { 
  label: string; 
  helper?: string; 
  tooltip?: string;
}) {
  return (
    <div className="space-y-1 mb-1.5">
      <div className="flex items-center gap-2">
        <label className="text-12 font-black uppercase tracking-wider text-foreground/70">{label}</label>
        {tooltip && (
          <TooltipProvider delay={300}>
            <Tooltip>
              <TooltipTrigger>
                <Info className="w-3.5 h-3.5 text-muted-foreground/50 cursor-help" />
              </TooltipTrigger>
              <TooltipContent className="max-w-[200px] text-11 font-medium bg-foreground text-background">
                {tooltip}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      {helper && <p className="text-11 text-muted-foreground font-medium leading-tight">{helper}</p>}
    </div>
  );
}

function CharacterCounter({ current, limit }: { current: number; limit: number }) {
  const isNearLimit = current > limit * 0.8;
  const isOverLimit = current > limit;
  
  return (
    <span className={cn(
      "text-[10px] font-bold px-1.5 py-0.5 rounded-md",
      isOverLimit ? "bg-red-500/10 text-red-600" : 
      isNearLimit ? "bg-amber-500/10 text-amber-600" : 
      "bg-muted text-muted-foreground/60"
    )}>
      {current}/{limit}
    </span>
  );
}

export default function AdminJornadaPage() {
  const queryClient = useQueryClient();
  const [editingJourney, setEditingJourney] = useState<HomeJourneyConfig | null>(null);
  const initialLoadedRef = React.useRef(false);

  // 1. Busca jornada ativa (ou a primeira disponível)
  const { data: journey, isLoading } = useQuery({
    queryKey: ["admin", "home-journey-edit"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cms_home_journey")
        .select("*")
        .eq("is_active", true)
        .maybeSingle();
      
      if (error) throw error;
      
      // Se não houver ativa, busca a mais recente
      if (!data) {
        const { data: recent } = await supabase
          .from("cms_home_journey")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
      }

      return data as HomeJourneyConfig;
    },
    retry: false,
    staleTime: 1000 * 60
  });

  const [hasInitialized, setHasInitialized] = useState(false);
  const [isSafetyUnblocked, setIsSafetyUnblocked] = useState(false);

  // Sincroniza estado local APENAS UMA VEZ ao carregar
  useEffect(() => {
    // Se já carregou inicialmente, não faz mais nada para evitar loops ou overwrites de edição
    if (initialLoadedRef.current) return;

    // Caso de sucesso: Query retornou dados
    if (journey) {
      console.log("AdminJornadaPage: Initial Sync Success.");
      setEditingJourney(journey);
      setHasInitialized(true);
      initialLoadedRef.current = true;
    } 
    // Caso de erro ou vazio: Query terminou mas não trouxe nada
    else if (!isLoading && !journey) {
      console.warn("AdminJornadaPage: Initial Sync Fallback/Sandbox.");
      setEditingJourney({
        id: '',
        title: "Nova Jornada",
        badge_label: "Guia de Início",
        description: "",
        cta_label: "Começar",
        cta_link: "#",
        cta_enabled: true,
        total_steps: 3,
        steps: [],
        is_active: false
      });
      setHasInitialized(true);
      setIsSafetyUnblocked(true);
      initialLoadedRef.current = true;
    }
  }, [journey, isLoading]);

  // SAFETY TIMEOUT: Força o desbloqueio final se nada acontecer em 5 segundos
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!initialLoadedRef.current) {
        console.warn("AdminJornadaPage: Critical Timeout - Forcing Sandbox.");
        setHasInitialized(true); 
        setIsSafetyUnblocked(true);
        initialLoadedRef.current = true;
        setEditingJourney({
          id: 'timeout-sandbox',
          title: "Nova Jornada (Timeout)",
          badge_label: "Recuperação",
          description: "Sistema carregou em modo de segurança após tempo de espera excedido.",
          cta_label: "Começar",
          cta_link: "#",
          cta_enabled: true,
          total_steps: 3,
          steps: [],
          is_active: false
        });
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  // 2. Mutação para Salvar
  const saveMutation = useMutation({
    mutationFn: async (updated: Partial<HomeJourneyConfig>) => {
      if (!updated.id) {
        // Create new
        const { error } = await supabase
          .from("cms_home_journey")
          .insert([updated]);
        if (error) throw error;
      } else {
        // Update
        const { error } = await supabase
          .from("cms_home_journey")
          .update(updated)
          .eq("id", updated.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "home-journey-edit"] });
      queryClient.invalidateQueries({ queryKey: ["cms", "home-journey"] });
      alert("Jornada salva e publicada com sucesso! 🚀");
    }
  });

  const handleAddField = (field: keyof HomeJourneyConfig, value: any) => {
    setEditingJourney(prev => {
      if (!prev) return null;
      return { ...prev, [field]: value };
    });
  };

  const handleStepChange = (index: number, label: string) => {
    if (!editingJourney?.steps) return;
    const newSteps = [...editingJourney.steps];
    newSteps[index] = { ...newSteps[index], label };
    setEditingJourney(prev => {
      if (!prev) return null;
      return { ...prev, steps: newSteps };
    });
  };

  const handleStepIdChange = (index: number, milestone_id: string) => {
    if (!editingJourney?.steps) return;
    const newSteps = [...editingJourney.steps];
    newSteps[index] = { ...newSteps[index], milestone_id };
    setEditingJourney(prev => {
      if (!prev) return null;
      return { ...prev, steps: newSteps };
    });
  };

  const addStep = () => {
    setEditingJourney(prev => {
      if (!prev) return null;
      const currentSteps = prev.steps || [];
      return { 
        ...prev, 
        steps: [...currentSteps, { label: "Nova Missão", milestone_id: "course" }] 
      };
    });
  };

  const removeStep = (index: number) => {
    const newSteps = (editingJourney?.steps || []).filter((_, i) => i !== index);
    setEditingJourney(prev => {
      if (!prev) return null;
      return { ...prev, steps: newSteps };
    });
  };

  const isLoadingUI = (isLoading && !isSafetyUnblocked && !editingJourney);

  if (isLoadingUI) {
    return <AdminStateMessage type="loading" message="Carregando ferramentas de gestão da jornada..." />;
  }

  // Ação contextual baseada no estado
  const hasChanges = JSON.stringify(journey) !== JSON.stringify(editingJourney);

  return (
    <div className="flex flex-col gap-12 pb-40 animate-in fade-in duration-700">
      {/* Marcadores de Debug para Auditoria (Invisíveis para o usuário mas legíveis para o robô) */}
      <div id="journey-debug-info" className="sr-only" data-initialized={hasInitialized} data-steps={editingJourney?.steps?.length || 0}>
        Debug: {hasInitialized ? 'Init' : 'Wait'} | Count: {editingJourney?.steps?.length || 0}
      </div>

      <AdminHeader 
        title="Jornada do Usuário"
        description="Configure o guia de início, missões e recompensas que aparecem na Home dos membros."
        icon={MapIcon}
        category="CMS / Jornada do Usuário"
        actions={
          <>
            {hasChanges && (
              <span className="text-12 font-bold text-amber-500 animate-pulse bg-amber-500/10 px-4 py-1.5 rounded-full mr-2">
                Alterações não salvas
              </span>
            )}
            <AdminActionButton 
              label={saveMutation.isPending ? "Salvando..." : (!journey?.id ? "Salvar e Ativar" : "Salvar Alterações")}
              onClick={() => editingJourney && saveMutation.mutate(editingJourney)}
              isLoading={saveMutation.isPending}
              icon={Save}
              variant={hasChanges ? "default" : "outline"}
            />
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start text-foreground">
        {/* COLUNA ESQUERDA: CONFIGURAÇÕES (Lg: 7/12) */}
        <div className="lg:col-span-7 flex flex-col gap-10 text-foreground">
          
          <AdminSection 
            title="Sua Jornada: Conteúdo"
            description="Defina os textos principais que o usuário verá no card de destaque da Home."
          >
            <div className="grid grid-cols-1 gap-8">
              <div className="group flex flex-col gap-3">
                <LabelWithHelper 
                  label="Badge de Status" 
                  helper="O pequeno selo de categoria (ex: 'Guia de Início')."
                  tooltip="Use textos curtos e diretos para captar a atenção."
                />
                <Input 
                  value={editingJourney?.badge_label || ''}
                  onChange={(e) => handleAddField('badge_label', e.target.value)}
                  placeholder="Ex: Guia de Início"
                  className="h-12 bg-muted/20 border-border/40 font-semibold focus:bg-background transition-colors rounded-xl"
                />
              </div>

              <div className="group flex flex-col gap-3">
                <LabelWithHelper 
                  label="Título Principal" 
                  helper="A manchete que resume o objetivo da jornada."
                />
                <Input 
                  value={editingJourney?.title || ''}
                  onChange={(e) => handleAddField('title', e.target.value)}
                  placeholder="Ex: Pronto para sua primeira conquista?"
                  className="h-12 bg-muted/20 border-border/40 font-black text-18 focus:bg-background transition-colors rounded-xl"
                />
              </div>

              <div className="group flex flex-col gap-3">
                <LabelWithHelper 
                  label="Descrição de Apoio" 
                  helper="Explique o que o usuário ganha ao completar essa jornada."
                />
                <Textarea 
                  value={editingJourney?.description || ''}
                  onChange={(e) => handleAddField('description', e.target.value)}
                  placeholder="Descreva o propósito desta jornada..."
                  className="min-h-[120px] bg-muted/20 border-border/40 font-medium leading-relaxed focus:bg-background transition-all p-4 rounded-2xl"
                />
              </div>
            </div>
          </AdminSection>

          <AdminSection 
            title="Botão de Ação (CTA)"
            description="Configure o link principal para onde o usuário deve ir."
          >
            <div className="flex flex-col gap-8">
              <div className="flex items-center justify-between bg-muted/10 p-4 rounded-2xl border border-border/20">
                 <div className="flex flex-col">
                   <span className="text-14 font-bold">Habilitar Botão</span>
                   <span className="text-12 text-muted-foreground">O botão só aparecerá se esta opção estiver ativa.</span>
                 </div>
                 <input 
                   type="checkbox" 
                   checked={editingJourney?.cta_enabled || false}
                   onChange={(e) => handleAddField('cta_enabled', e.target.checked)}
                   className="w-5 h-5 accent-primary rounded-lg cursor-pointer"
                 />
              </div>

              <div className={cn(
                "grid grid-cols-1 md:grid-cols-2 gap-8 transition-all duration-500",
                !editingJourney?.cta_enabled && "opacity-30 grayscale pointer-events-none scale-95"
              )}>
                <div className="flex flex-col gap-3">
                  <LabelWithHelper label="Texto do Botão" helper="Ex: 'Começar Agora'." />
                  <Input 
                    value={editingJourney?.cta_label || ''}
                    onChange={(e) => handleAddField('cta_label', e.target.value)}
                    placeholder="Ex: Começar Agora"
                    className="h-12 bg-muted/20 border-border/40 font-black focus:bg-background transition-colors rounded-xl"
                  />
                </div>
                <div className="flex flex-col gap-3">
                  <LabelWithHelper label="Página de Destino" helper="Link interno ou externo." />
                  <Input 
                    value={editingJourney?.cta_link || ''}
                    onChange={(e) => handleAddField('cta_link', e.target.value)}
                    placeholder="Ex: /comunidade"
                    className="h-12 bg-muted/20 border-border/40 font-medium focus:bg-background transition-colors rounded-xl"
                  />
                </div>
              </div>
            </div>
          </AdminSection>
        </div>

        {/* COLUNA DIREITA: MISSÕES E PREVIEW (Lg: 5/12) */}
        <div className="lg:col-span-5 flex flex-col gap-10">
           
           {/* PREVIEW EM TEMPO REAL */}
           <div className="bg-muted/10 border-2 border-dashed border-border/40 rounded-[40px] p-2 flex flex-col gap-4 sticky top-8">
              <div className="px-6 pt-4 flex items-center justify-between">
                 <span className="text-11 font-black uppercase tracking-widest text-muted-foreground/60 flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-amber-500" /> Preview em Tempo Real
                 </span>
                 <div className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">LIVE</div>
              </div>
              <div className="bg-background rounded-[24px] p-6 shadow-2xl shadow-primary/5 transform transition-all hover:scale-[1.01] origin-top">
                 {editingJourney && (
                   <JourneyCard
                     progress={40}
                     milestones={(editingJourney.steps || []).map((s, i) => ({
                       id: s.milestone_id || `milestone-${i}`,
                       label: s.label,
                       completed: i === 0,
                       isCurrent: i === 1,
                       milestone_id: s.milestone_id
                     }))}
                     buttonText={editingJourney.cta_label || 'Ir para missão'}
                     config={editingJourney}
                   />
                 )}
              </div>

              <AdminSection 
                title="Passos e Requisitos"
                description="Determine quais missões os usuários devem cumprir."
                badge={`${editingJourney?.steps?.length || 0} missões`}
                className="bg-transparent border-none p-0 shadow-none mt-4 px-4"
              >
                <div className="flex flex-col gap-4">
                  {editingJourney?.steps?.map((step, index) => (
                    <div key={index} className="flex flex-col gap-3 p-5 bg-background border border-border/40 rounded-3xl group/step hover:border-primary/30 transition-all hover:shadow-xl hover:shadow-primary/5 relative">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-primary text-white text-11 flex items-center justify-center font-black">
                            {index + 1}
                          </span>
                          <CharacterCounter current={step.label.length} limit={60} />
                        </div>
                        <button 
                          onClick={() => removeStep(index)}
                          className="w-8 h-8 flex items-center justify-center rounded-xl text-muted-foreground/30 hover:bg-red-500/10 hover:text-red-500 transition-all opacity-0 group-hover/step:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="space-y-3">
                        <Input 
                          value={step.label}
                          onChange={(e) => handleStepChange(index, e.target.value.slice(0, 60))}
                          placeholder="Nome da missão que o usuário vê"
                          className="h-11 text-14 font-black bg-muted/10 border-border/40 focus:bg-background transition-all rounded-xl"
                        />
                        
                        <div className="flex items-center justify-between gap-3 bg-muted/5 p-3 rounded-2xl border border-border/20">
                          <div className="flex flex-col">
                            <span className="text-10 font-black text-muted-foreground/60 uppercase">Ação Ativadora</span>
                            <span className="text-[9px] text-muted-foreground/40 italic">O que gatilha a conclusão no sistema.</span>
                          </div>
                          <select 
                            value={step.milestone_id}
                            onChange={(e) => handleStepIdChange(index, e.target.value)}
                            className="text-12 font-black bg-white/50 border border-border/40 rounded-lg px-3 py-1.5 focus:ring-0 cursor-pointer text-primary transition-colors"
                          >
                            <option value="course">🚀 Iniciar Curso</option>
                            <option value="post">✍️ Criar Publicação</option>
                            <option value="comment">💬 Comentar</option>
                            <option value="manual">🎯 Manual / Custom</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <Button 
                    type="button"
                    variant="outline" 
                    onClick={addStep}
                    className="w-full h-16 border-dashed border-2 hover:border-primary/50 hover:bg-primary/5 gap-2 font-black text-primary rounded-3xl transition-all active:scale-95"
                  >
                    <Plus className="w-5 h-5" />
                    Adicionar Missão
                  </Button>

                  <div className="pt-6 border-t border-border/40 mt-4 flex items-center justify-between px-2">
                    <div className="flex flex-col">
                      <span className="text-14 font-bold">Fator de Cálculo</span>
                      <span className="text-12 text-muted-foreground">Total de passos para 100%.</span>
                    </div>
                    <input 
                      type="number"
                      value={editingJourney?.total_steps || 0}
                      onChange={(e) => handleAddField('total_steps', parseInt(e.target.value))}
                      className="w-20 h-10 rounded-xl bg-white border border-border/40 text-center font-black text-primary focus:ring-2 focus:ring-primary/20 outline-none shadow-sm"
                    />
                  </div>
                </div>
              </AdminSection>

              <div className="mt-8 p-8 bg-primary/5 border border-primary/20 rounded-[40px] flex items-center justify-between group">
                 <div className="flex items-center gap-5">
                    <div className={cn(
                      "w-4 h-4 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.4)] transition-all",
                      editingJourney?.is_active ? "bg-green-500 scale-110" : "bg-neutral-300"
                    )} />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black tracking-widest uppercase text-primary/60">Status de Visibilidade</span>
                      <span className="text-18 font-black">
                        {editingJourney?.is_active ? "Publicada e Ativa" : "Rascunho Oculto"}
                      </span>
                    </div>
                 </div>
                 
                 <AdminActionButton 
                   label={editingJourney?.is_active ? "Desativar" : "Ativar agora!"}
                   variant={editingJourney?.is_active ? "outline" : "default"}
                   onClick={() => handleAddField('is_active', !editingJourney?.is_active)}
                   className="h-12 px-10 rounded-[20px]"
                 />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
