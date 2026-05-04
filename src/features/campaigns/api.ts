import { supabase } from '@/lib/supabase/client';
import { Campaign, Mission } from './types';

export const campaignsApi = {
  // Listar todas as campanhas (Admin)
  async adminGetCampaigns() {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as Campaign[];
  },

  // Criar nova campanha
  async adminCreateCampaign(campaign: Partial<Campaign>) {
    // Se estiver tentando ativar uma campanha, precisamos garantir que não existam outras ativas
    if (campaign.status === 'active') {
      await this.adminDeactivateAllCampaigns();
    }

    const { data, error } = await supabase
      .from('campaigns')
      .insert(campaign)
      .select()
      .single();

    if (error) throw error;
    return data as Campaign;
  },

  // Atualizar campanha
  async adminUpdateCampaign(campaignId: string, updates: Partial<Campaign>) {
    // Se estiver tentando ativar uma campanha, precisamos garantir que não existam outras ativas
    if (updates.status === 'active') {
      await this.adminDeactivateAllCampaigns();
    }

    const { data, error } = await supabase
      .from('campaigns')
      .update(updates)
      .eq('id', campaignId)
      .select()
      .single();

    if (error) throw error;
    return data as Campaign;
  },

  // Deletar campanha
  async adminDeleteCampaign(campaignId: string) {
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', campaignId);

    if (error) throw error;
  },

  // Desativar todas as campanhas (regra: apenas 1 ativa)
  async adminDeactivateAllCampaigns() {
    const { error } = await supabase
      .from('campaigns')
      .update({ status: 'finished' })
      .eq('status', 'active');

    // Nota: Ignoramos erro se não houver nenhuma ativa para atualizar
    if (error && error.code !== 'PGRST116') throw error;
  },

  // --- GESTÃO DE MISSÕES ---

  // Buscar missões de uma campanha
  async adminGetMissions(campaignId: string) {
    const { data, error } = await supabase
      .from('campaign_missions')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('order', { ascending: true });

    if (error) throw error;
    return data as Mission[];
  },

  // Criar nova missão
  async adminCreateMission(mission: Partial<Mission>) {
    const { data, error } = await supabase
      .from('campaign_missions')
      .insert(mission)
      .select()
      .single();

    if (error) throw error;
    return data as Mission;
  },

  // Atualizar missão
  async adminUpdateMission(missionId: string, updates: Partial<Mission>) {
    const { data, error } = await supabase
      .from('campaign_missions')
      .update(updates)
      .eq('id', missionId)
      .select()
      .single();

    if (error) throw error;
    return data as Mission;
  },

  // Deletar missão
  async adminDeleteMission(missionId: string) {
    const { error } = await supabase
      .from('campaign_missions')
      .delete()
      .eq('id', missionId);

    if (error) throw error;
  },

  // --- MÉTODOS PÚBLICOS (USUÁRIO FINAL) ---

  /**
   * Busca a campanha ativa atual e suas missões para exibição no dashboard do usuário.
   */
  async getActiveCampaignForUser() {
    // 1. Buscar a campanha ativa
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('*')
      .eq('status', 'active')
      .maybeSingle();

    if (campaignError) throw campaignError;
    if (!campaign) return null;

    // 2. Buscar as missões ativas desta campanha
    const { data: missions, error: missionsError } = await supabase
      .from('campaign_missions')
      .select('*')
      .eq('campaign_id', campaign.id)
      .eq('status', 'active')
      .order('order', { ascending: true });

    if (missionsError) throw missionsError;

    return {
      ...campaign,
      missions: missions as Mission[]
    };
  }
};
