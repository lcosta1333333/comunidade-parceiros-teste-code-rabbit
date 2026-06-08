import { supabase } from '@/lib/supabase/client';
import { Campaign, Mission, MissionSubmissionWithDetails } from './types';

export const campaignsApi = {
  // Listar todas as campanhas (Admin)
  async adminGetCampaigns() {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminGetCampaigns" })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<Campaign[]>;
  },

  // Criar nova campanha
  async adminCreateCampaign(campaign: Partial<Campaign>) {
    if (campaign.status === 'active') {
      await this.adminDeactivateAllCampaigns();
    }
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminCreateCampaign", args: [campaign] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<Campaign>;
  },

  // Atualizar campanha
  async adminUpdateCampaign(campaignId: string, updates: Partial<Campaign>) {
    if (updates.status === 'active') {
      await this.adminDeactivateAllCampaigns();
    }
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminUpdateCampaign", args: [campaignId, updates] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<Campaign>;
  },

  // Deletar campanha
  async adminDeleteCampaign(campaignId: string) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminDeleteCampaign", args: [campaignId] })
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // Desativar todas as campanhas (regra: apenas 1 ativa)
  async adminDeactivateAllCampaigns() {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminDeactivateAllCampaigns" })
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // --- GESTÃO DE MISSÕES ---

  // Buscar missões de uma campanha
  async adminGetMissions(campaignId: string) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminGetMissions", args: [campaignId] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<Mission[]>;
  },

  // Criar nova missão
  async adminCreateMission(mission: Partial<Mission>) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminCreateMission", args: [mission] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<Mission>;
  },

  // Atualizar missão
  async adminUpdateMission(missionId: string, updates: Partial<Mission>) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminUpdateMission", args: [missionId, updates] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<Mission>;
  },

  // Deletar missão
  async adminDeleteMission(missionId: string) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminDeleteMission", args: [missionId] })
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // --- GESTÃO DE SUBMISSIONS ---

  // Buscar submissões de uma campanha com detalhes
  async adminGetSubmissionsForCampaign(campaignId: string, statusFilter?: 'pending' | 'approved' | 'rejected') {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminGetSubmissionsForCampaign", args: [campaignId, statusFilter] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<MissionSubmissionWithDetails[]>;
  },

  // Admin aprovar submission
  async adminApproveSubmission(submissionId: string, reviewerId: string) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminApproveSubmission", args: [submissionId, reviewerId] })
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // Admin rejeitar submission
  async adminRejectSubmission(submissionId: string, reviewerId: string, rejectionReason?: string) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminRejectSubmission", args: [submissionId, reviewerId, rejectionReason] })
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // Admin buscar submissões pendentes com paginação
  async adminGetAllPendingSubmissions(page = 1, limit = 20) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "adminGetAllPendingSubmissions", args: [page, limit] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<{
      submissions: MissionSubmissionWithDetails[];
      hasMore: boolean;
      totalCount: number;
    }>;
  },

  // Upload prova de imagem para submissão (Usando Supabase Storage como fallback)
  async uploadMissionProofImage(file: File, missionId: string) {
    const bucket = 'mission-proofs';
    const fileName = `${missionId}/${Date.now()}-${file.name}`;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);

    if (error) throw error;

    const { data: publicUrlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    return publicUrlData.publicUrl;
  },

  async submitMissionProof(missionId: string, proofData: Record<string, any>) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "submitMissionProof", args: [missionId, proofData] })
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // --- MÉTODOS PÚBLICOS (USUÁRIO FINAL) ---

  /**
   * Busca a campanha ativa atual (ou a última finalizada) e suas missões.
   */
  async getActiveCampaignForUser() {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "getActiveCampaignForUser" })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  // Buscar ranking de uma campanha
  async getCampaignRanking(campaignId: string) {
    const res = await fetch("/api/db-query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queryName: "getCampaignRanking", args: [campaignId] })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<{
      id: string;
      name: string;
      avatarUrl?: string;
      points: number;
    }[]>;
  }
};
