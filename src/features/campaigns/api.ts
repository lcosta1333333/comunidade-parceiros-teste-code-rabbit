import { supabase } from '@/lib/supabase/client';
import { Campaign, Mission, MissionSubmissionWithDetails } from './types';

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

  // --- GESTÃO DE SUBMISSIONS ---

  // Buscar submissões de uma campanha com detalhes
  async adminGetSubmissionsForCampaign(campaignId: string, statusFilter?: 'pending' | 'approved' | 'rejected') {
    let query = supabase
      .from('user_mission_submissions')
      .select(`
        *,
        user:profiles!user_mission_submissions_user_id_fkey(name, avatar_url),
        mission:campaign_missions(
          *,
          campaign:campaigns(*)
        )
      `)
      .eq('mission.campaign_id', campaignId);

    if (statusFilter) {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query.order('submitted_at', { ascending: false });

    if (error) throw error;
    return (data || []) as MissionSubmissionWithDetails[];
  },

  // Admin aprovar submission
  async adminApproveSubmission(submissionId: string, reviewerId: string) {
    const { error } = await supabase.rpc('approve_mission_submission', {
      p_submission_id: submissionId,
      p_reviewer_id: reviewerId
    });

    if (error) throw error;
  },

  // Admin rejeitar submission
  async adminRejectSubmission(submissionId: string, reviewerId: string, rejectionReason?: string) {
    const { error } = await supabase
      .from('user_mission_submissions')
      .update({
        status: 'rejected',
        rejection_reason: rejectionReason,
        reviewed_at: new Date().toISOString(),
        reviewed_by: reviewerId
      })
      .eq('id', submissionId);

    if (error) throw error;
  },

  // Admin buscar submissões pendentes com paginação
  async adminGetAllPendingSubmissions(page = 1, limit = 20) {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabase
      .from('user_mission_submissions')
      .select(`
        *,
        user:profiles!user_mission_submissions_user_id_fkey(name, avatar_url),
        mission:campaign_missions(
          *,
          campaign:campaigns(*)
        )
      `, { count: 'exact' })
      .eq('status', 'pending')
      .order('submitted_at', { ascending: true })
      .range(from, to);

    if (error) throw error;
    
    const submissions = (data || []) as MissionSubmissionWithDetails[];
    return {
      submissions,
      hasMore: count ? (from + submissions.length) < count : false,
      totalCount: count || 0
    };
  },

  // Upload prova de imagem para submissão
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

  // Submeter prova de missão
  async submitMissionProof(missionId: string, proofData: Record<string, any>) {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error('Não autenticado');

    // Validar status da campanha antes de permitir submissão
    const { data: mission } = await supabase
      .from('campaign_missions')
      .select('campaign:campaigns(status)')
      .eq('id', missionId)
      .single();

    const campaignStatus = (mission as any)?.campaign?.status;
    if (campaignStatus !== 'active') {
      throw new Error('Esta campanha não está aceitando novas submissões.');
    }

    const { error } = await supabase
      .from('user_mission_submissions')
      .insert({
        user_id: user.id,
        mission_id: missionId,
        proof_data: proofData,
        status: 'pending',
        submitted_at: new Date().toISOString()
      });

    if (error) throw error;
  },

  // --- MÉTODOS PÚBLICOS (USUÁRIO FINAL) ---

  /**
   * Busca a campanha ativa atual (ou a última finalizada) e suas missões.
   */
  async getActiveCampaignForUser() {
    // 1. Buscar a campanha (ativa primeiro, depois as finalizadas mais recentes)
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('*')
      .in('status', ['active', 'finished'])
      .order('status', { ascending: true }) // 'active' < 'finished'
      .order('end_date', { ascending: false })
      .limit(1)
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

    // 3. Buscar submissões do usuário para esta campanha
    const { data: { user } } = await supabase.auth.getUser();
    let userSubmissions: any[] = [];
    
    if (user) {
      const { data } = await supabase
        .from('user_mission_submissions')
        .select('*')
        .eq('user_id', user.id);
      userSubmissions = data || [];
    }

    return {
      ...campaign,
      missions: (missions || []).map((m: any) => {
        const relatedSubmissions = userSubmissions
          .filter(s => s.mission_id === m.id)
          .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());

        const latestSubmission = relatedSubmissions[0] || null;

        return {
          ...m,
          completed: relatedSubmissions.some(s => s.status === 'approved'),
          latest_submission: latestSubmission,
          submissions_count: relatedSubmissions.length
        };
      })
    };
  },

  // Buscar ranking de uma campanha
  async getCampaignRanking(campaignId: string) {
    const { data, error } = await supabase
      .rpc('get_campaign_ranking', { campaign_id: campaignId });

    if (error) {
      // Fallback manual se a RPC falhar
      const { data: rankings } = await supabase
        .from('user_campaign_xp')
        .select(`
          user_id,
          xp_total,
          user:profiles(name, avatar_url)
        `)
        .eq('campaign_id', campaignId)
        .order('xp_total', { ascending: false });

      return (rankings || []).map((r: any) => ({
        id: r.user_id,
        name: (r.user as any)?.name || 'Membro',
        avatarUrl: (r.user as any)?.avatar_url,
        points: r.xp_total
      }));
    }

    return data || [];
  }
};
