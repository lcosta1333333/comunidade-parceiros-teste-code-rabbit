"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { campaignsApi } from "@/features/campaigns/api";
import { Campaign } from "@/features/campaigns/types";
import { AdminHeader, AdminActionButton, AdminStateMessage } from "@/components/admin/admin-components";
import { CampaignForm } from "@/features/campaigns/components/campaign-form";
import { campaignQueryKeys } from "@/features/campaigns/query-keys";
import { useAdminAllPendingSubmissions } from "@/features/campaigns/hooks";
import {
  Trophy,
  Plus,
  Edit2,
  Trash2,
  Calendar,
  Eye,
  EyeOff,
  Award,
  Bell
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function AdminCampanhasPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  // Queries
  const { data: campaigns, isLoading, error } = useQuery({
    queryKey: campaignQueryKeys.allAdmin(),
    queryFn: () => campaignsApi.adminGetCampaigns(),
  });

  const { data: pendingData } = useAdminAllPendingSubmissions();
  const pendingCount = pendingData?.pages[0]?.totalCount || 0;

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Partial<Campaign>) => campaignsApi.adminCreateCampaign(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.allAdmin() });
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.active() });
      setIsModalOpen(false);
      alert("Campanha criada com sucesso! 🏆");
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Campaign> }) => 
      campaignsApi.adminUpdateCampaign(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.allAdmin() });
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.active() });
      setIsModalOpen(false);
      setEditingCampaign(null);
      alert("Campanha atualizada com sucesso! 🚀");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.adminDeleteCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.allAdmin() });
      queryClient.invalidateQueries({ queryKey: campaignQueryKeys.active() });
      alert("Campanha excluída!");
    }
  });

  const handleEdit = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingCampaign(null);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir esta campanha? Esta ação não pode ser desfeita.")) {
      deleteMutation.mutate(id);
    }
  };

  const onSubmit = async (values: any) => {
    if (editingCampaign) {
      updateMutation.mutate({ id: editingCampaign.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  if (isLoading) return <AdminStateMessage type="loading" message="Carregando campanhas..." />;
  if (error) return <AdminStateMessage type="error" message="Erro ao carregar campanhas." />;

  return (
    <div className="flex flex-col gap-10 pb-40 animate-in fade-in duration-700">
      <AdminHeader 
        title="Gestão de Campanhas"
        description="Crie e gerencie seasons, ranking competitivos e missões sazonais."
        icon={Trophy}
        category="CMS / Gamificação"
        actions={
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              className="relative h-12 px-5 rounded-2xl gap-2 font-bold bg-white hover:bg-muted border-border/40 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
              onClick={() => router.push('/admin/campanhas/validacao')}
            >
              <Bell className="w-4 h-4 text-muted-foreground" />
              Validar Provas
              {pendingCount > 0 && (
                <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white text-11 font-black border-2 border-white shadow-sm animate-pulse">
                  {pendingCount > 99 ? '99+' : pendingCount}
                </div>
              )}
            </Button>
            <AdminActionButton 
              label="Nova Campanha" 
              icon={Plus} 
              onClick={handleCreate}
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6">
        {!campaigns || campaigns.length === 0 ? (
          <AdminStateMessage type="empty" message="Nenhuma campanha cadastrada ainda." />
        ) : (
          campaigns.map((campaign) => (
            <div 
              key={campaign.id}
              className={cn(
                "group relative bg-card border-2 rounded-[32px] p-8 transition-all hover:shadow-xl hover:shadow-primary/5",
                campaign.status === 'active' 
                  ? "border-primary shadow-lg shadow-primary/5 bg-primary/[0.02]" 
                  : "border-border/40 hover:border-border"
              )}
            >
              {/* Action Buttons */}
              <div className="absolute top-8 right-8 flex items-center gap-3">
                <Button 
                  variant="default" 
                  className="h-12 px-8 rounded-2xl gap-3 font-bold !text-white shadow-xl shadow-primary/25 transition-all hover:translate-y-[-2px] active:scale-[0.98] text-15 uppercase tracking-wider"
                  onClick={() => router.push(`/admin/cms/campanhas/${campaign.id}/missoes`)}
                >
                  <Award className="w-5 h-5" />
                  Missões
                </Button>
                
                <div className="flex items-center gap-1.5 ml-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-11 w-11 rounded-2xl hover:bg-primary/10 hover:text-primary transition-colors border border-transparent hover:border-primary/20"
                    onClick={() => handleEdit(campaign)}
                  >
                    <Edit2 className="w-4.5 h-4.5" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-11 w-11 rounded-2xl hover:bg-red-500/10 hover:text-red-500 transition-colors border border-transparent hover:border-red-500/20"
                    onClick={() => handleDelete(campaign.id)}
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-6 max-w-3xl">
                <div className="flex flex-col gap-3">
                  {/* Status Badge - Now above the title */}
                  <div className={cn(
                    "flex items-center gap-2 w-fit px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all",
                    campaign.status === 'active' ? "bg-primary/10 text-primary border-primary/20" :
                    campaign.status === 'finished' ? "bg-muted text-muted-foreground border-border/40" :
                    "bg-amber-500/10 text-amber-600 border-amber-500/20"
                  )}>
                    <div className={cn(
                      "w-1.5 h-1.5 rounded-full", 
                      campaign.status === 'active' ? "bg-primary animate-pulse" : 
                      campaign.status === 'finished' ? "bg-muted-foreground/40" : "bg-amber-500"
                    )} />
                    {campaign.status === 'active' ? "Campanha em vigência" : 
                     campaign.status === 'finished' ? "Finalizada" : "Rascunho"}
                  </div>

                  <h3 className={cn(
                    "text-28 font-black tracking-tight transition-colors",
                    campaign.status === 'active' ? "text-primary" : "text-foreground group-hover:text-primary"
                  )}>
                    {campaign.name}
                  </h3>
                  <p className="text-16 text-muted-foreground leading-relaxed line-clamp-2 italic font-medium">
                    {campaign.description || "Sem descrição."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-13 font-bold">
                  <div className="flex items-center gap-2 text-muted-foreground bg-muted/20 px-4 py-2 rounded-2xl border border-border/10">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span>
                      {format(new Date(campaign.start_date), "dd 'de' MMM", { locale: ptBR })} 
                      {" — "}
                      {format(new Date(campaign.end_date), "dd 'de' MMM 'de' yyyy", { locale: ptBR })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-muted-foreground bg-muted/20 px-4 py-2 rounded-2xl border border-border/10">
                    {campaign.show_ranking ? (
                      <><Eye className="w-4 h-4 text-primary" /> Ranking Público</>
                    ) : (
                      <><EyeOff className="w-4 h-4 text-red-400" /> Ranking Privado</>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Criar/Editar */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden rounded-[32px] p-0 flex flex-col">
          <DialogHeader className="px-10 pt-10 pb-6 shrink-0">
            <DialogTitle className="text-24 font-black tracking-tight">
              {editingCampaign ? "Editar Campanha" : "Nova Campanha"}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados básicos da season. Missões serão adicionadas posteriormente.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto px-10 pb-10">
            <CampaignForm 
              initialData={editingCampaign}
              onSubmit={onSubmit}
              isLoading={createMutation.isPending || updateMutation.isPending}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
