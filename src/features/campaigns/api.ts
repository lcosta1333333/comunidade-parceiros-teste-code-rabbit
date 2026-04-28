import { supabase } from '@/lib/supabase/client';
import { Campaign } from './types';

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
  }
};
