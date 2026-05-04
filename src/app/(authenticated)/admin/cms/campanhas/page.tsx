"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { campaignsApi } from "@/features/campaigns/api";
import { Campaign } from "@/features/campaigns/types";
import { AdminHeader, AdminActionButton, AdminStateMessage } from "@/components/admin/admin-components";
import { CampaignForm } from "@/features/campaigns/components/campaign-form";
import { 
  Trophy, 
  Plus, 
  Edit2, 
  Trash2, 
  Calendar, 
  Eye, 
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  Award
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
    queryKey: ["admin", "campaigns"],
    queryFn: () => campaignsApi.adminGetCampaigns(),
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Partial<Campaign>) => campaignsApi.adminCreateCampaign(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["cms", "active-campaign"] });
      setIsModalOpen(false);
      alert("Campanha criada com sucesso! 🏆");
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Campaign> }) => 
      campaignsApi.adminUpdateCampaign(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["cms", "active-campaign"] });
      setIsModalOpen(false);
      setEditingCampaign(null);
      alert("Campanha atualizada com sucesso! 🚀");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.adminDeleteCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["cms", "active-campaign"] });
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
          <AdminActionButton 
            label="Nova Campanha" 
            icon={Plus} 
            onClick={handleCreate}
          />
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
              {/* Status Badge */}
              <div className="absolute top-8 right-8 flex items-center gap-3">
                <div className={cn(
                  "flex items-center gap-2 px-4 py-1.5 rounded-full text-12 font-bold uppercase tracking-wider",
                  campaign.status === 'active' ? "bg-primary text-primary-foreground" :
                  campaign.status === 'finished' ? "bg-muted text-muted-foreground" :
                  "bg-amber-500/10 text-amber-600"
                )}>
                  {campaign.status === 'active' ? <CheckCircle2 className="w-3.5 h-3.5" /> : 
                   campaign.status === 'finished' ? <Clock className="w-3.5 h-3.5" /> : 
                   <AlertCircle className="w-3.5 h-3.5" />}
                  {campaign.status === 'active' ? "Ativa" : 
                   campaign.status === 'finished' ? "Finalizada" : "Rascunho"}
                </div>
                
                  <div className="flex items-center gap-1">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="rounded-xl gap-2 hover:bg-primary/10 hover:text-primary transition-colors font-bold"
                      onClick={() => router.push(`/admin/cms/campanhas/${campaign.id}/missoes`)}
                    >
                      <Award className="w-4 h-4" />
                      Missões
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="rounded-xl hover:bg-primary/10 hover:text-primary transition-colors"
                      onClick={() => handleEdit(campaign)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="rounded-xl hover:bg-red-500/10 hover:text-red-500 transition-colors"
                    onClick={() => handleDelete(campaign.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-6 max-w-3xl">
                <div className="flex flex-col gap-2">
                  <h3 className="text-24 font-black tracking-tight group-hover:text-primary transition-colors">
                    {campaign.name}
                  </h3>
                  <p className="text-15 text-muted-foreground leading-relaxed line-clamp-2 italic">
                    {campaign.description || "Sem descrição."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-13 font-bold">
                  <div className="flex items-center gap-2 text-muted-foreground bg-muted/20 px-4 py-2 rounded-2xl">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span>
                      {format(new Date(campaign.start_date), "dd 'de' MMM", { locale: ptBR })} 
                      {" — "}
                      {format(new Date(campaign.end_date), "dd 'de' MMM 'de' yyyy", { locale: ptBR })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-muted-foreground bg-muted/20 px-4 py-2 rounded-2xl">
                    {campaign.show_ranking ? (
                      <><Eye className="w-4 h-4 text-primary" /> Ranking Público</>
                    ) : (
                      <><EyeOff className="w-4 h-4 text-red-400" /> Ranking Privado</>
                    )}
                  </div>

                  {campaign.status === 'active' && (
                    <div className="text-primary animate-pulse flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      Campanha em vigência
                    </div>
                  )}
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
