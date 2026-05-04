"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { campaignsApi } from "@/features/campaigns/api";
import { Mission } from "@/features/campaigns/types";
import { AdminHeader, AdminActionButton, AdminStateMessage } from "@/components/admin/admin-components";
import { MissionForm } from "@/features/campaigns/components/mission-form";
import { 
  Award,
  Plus, 
  Edit2, 
  Trash2, 
  ChevronLeft,
  Trophy,
  ShieldAlert,
} from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function CampaignMissionsPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState<Mission | null>(null);

  // Queries
  const { data: campaigns } = useQuery({
    queryKey: ["admin", "campaigns"],
    queryFn: () => campaignsApi.adminGetCampaigns(),
  });

  const campaign = campaigns?.find(c => c.id === campaignId);

  const { data: missions, isLoading, error } = useQuery({
    queryKey: ["admin", "campaign-missions", campaignId],
    queryFn: () => campaignsApi.adminGetMissions(campaignId),
    enabled: !!campaignId,
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Partial<Mission>) => campaignsApi.adminCreateMission(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaign-missions", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["cms", "active-campaign"] });
      setIsModalOpen(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<Mission>) => 
      campaignsApi.adminUpdateMission(editingMission!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaign-missions", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["cms", "active-campaign"] });
      setIsModalOpen(false);
      setEditingMission(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.adminDeleteMission(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "campaign-missions", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["cms", "active-campaign"] });
    }
  });

  const handleEdit = (mission: Mission) => {
    setEditingMission(mission);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingMission(null);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Deseja excluir esta missão?")) {
      deleteMutation.mutate(id);
    }
  };

  const onSubmit = async (values: any) => {
    if (editingMission) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  };

  if (isLoading) return <AdminStateMessage type="loading" message="Carregando missões..." />;
  if (error) return <AdminStateMessage type="error" message="Erro ao carregar missões." />;

  return (
    <div className="flex flex-col gap-10 pb-40 animate-in fade-in duration-700">
      <AdminHeader 
        title={campaign?.name || "Missões da Campanha"}
        description="Gerencie as missões manuais desta season e configure os critérios de recompensa."
        icon={Award}
        category="CMS / Campanhas"
        actions={
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => router.back()} className="rounded-xl gap-2 font-bold">
              <ChevronLeft className="w-4 h-4" /> Voltar
            </Button>
            <AdminActionButton 
              label="Nova Missão" 
              icon={Plus} 
              onClick={handleCreate}
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4">
        {!missions || missions.length === 0 ? (
          <div className="p-20 rounded-[40px] border-2 border-dashed border-border/40 flex flex-col items-center justify-center gap-6 text-center bg-card/30">
             <div className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center">
                <Trophy className="w-10 h-10 text-primary/30" />
             </div>
             <div className="space-y-2">
                <h3 className="text-20 font-black tracking-tight text-foreground/70">Nenhuma missão criada ainda</h3>
                <p className="text-15 text-muted-foreground max-w-xs">Comece a gamificar sua campanha criando a primeira missão manual.</p>
             </div>
             <Button onClick={handleCreate} className="h-12 px-8 rounded-2xl font-bold gap-2">
                <Plus className="w-4 h-4" /> Criar primeira missão
             </Button>
          </div>
        ) : (
          missions.map((mission) => (
            <div 
              key={mission.id}
              className={cn(
                "group relative bg-card border border-border/60 rounded-[24px] p-6 transition-all hover:shadow-lg hover:border-primary/20 flex items-center gap-6",
                mission.status === 'inactive' && "opacity-60 grayscale-[0.5]"
              )}
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-20 font-black text-primary leading-none">{mission.order}</span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-18 font-bold tracking-tight text-foreground truncate">
                    {mission.title}
                  </h3>
                  <div className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider",
                    mission.status === 'active' ? "bg-green-500/10 text-green-600" : "bg-neutral-500/10 text-neutral-500"
                  )}>
                    {mission.status === 'active' ? "Ativa" : "Inativa"}
                  </div>
                  {mission.proof_required && (
                    <div className="flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-md">
                      <ShieldAlert className="w-3 h-3" /> EXIGE PROVA
                    </div>
                  )}
                </div>
                <p className="text-14 text-muted-foreground line-clamp-1 italic">
                  {mission.description || "Sem descrição."}
                </p>
              </div>

              <div className="flex items-center gap-6 shrink-0">
                <div className="flex flex-col items-end gap-1">
                   <span className="text-11 font-black text-muted-foreground uppercase tracking-widest">Recompensa</span>
                   <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground font-black text-14">
                      <Trophy className="w-3.5 h-3.5" /> {mission.xp_reward} XP
                   </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="rounded-xl hover:bg-primary/10 hover:text-primary transition-colors"
                    onClick={() => handleEdit(mission)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="rounded-xl hover:bg-red-500/10 hover:text-red-500 transition-colors"
                    onClick={() => handleDelete(mission.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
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
              {editingMission ? "Editar Missão" : "Nova Missão"}
            </DialogTitle>
            <DialogDescription>
              Configure os requisitos e a recompensa desta missão.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto px-10 pb-10">
            <MissionForm 
              initialData={editingMission}
              campaignId={campaignId}
              onSubmit={onSubmit}
              isLoading={createMutation.isPending || updateMutation.isPending}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
