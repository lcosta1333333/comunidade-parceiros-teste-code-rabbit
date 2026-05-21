import { useEffect } from 'react';
import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { campaignsApi } from './api';
import { MissionSubmissionWithDetails } from './types';
import { toast } from 'sonner';
import { campaignQueryKeys } from './query-keys';

// Hook global — busca todas as submissions pendentes (cross-campaign)
export function useAdminAllPendingSubmissions() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('admin-submissions-global')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_mission_submissions' },
        () => {
          queryClient.invalidateQueries({ queryKey: campaignQueryKeys.adminPendingGlobal() });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useInfiniteQuery({
    queryKey: campaignQueryKeys.adminPendingGlobal(),
    queryFn: ({ pageParam = 1 }) => campaignsApi.adminGetAllPendingSubmissions(pageParam as number, 20),
    getNextPageParam: (lastPage, allPages) => lastPage.hasMore ? allPages.length + 1 : undefined,
    initialPageParam: 1,
  });
}

// Hook global de revisão — sem contexto de campaign específica
export function useAdminReviewSubmissionGlobal() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: campaignQueryKeys.adminPendingGlobal() });
  };

  const approveMutation = useMutation({
    mutationFn: ({ submissionId, reviewerId }: { submissionId: string; reviewerId: string }) =>
      campaignsApi.adminApproveSubmission(submissionId, reviewerId),
    onSuccess: () => {
      invalidate();
      toast.success('Submissão aprovada! XP concedido.');
    },
    onError: (error: Error) => {
      if (error.message.includes('already_approved')) {
        toast.error('Esta submissão já foi aprovada.');
      } else if (error.message.includes('mission_already_completed')) {
        toast.error('O usuário já recebeu XP por esta missão via outro envio.');
      } else {
        toast.error('Erro ao aprovar submissão.');
      }
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ submissionId, reviewerId, reason }: { submissionId: string; reviewerId: string; reason: string }) =>
      campaignsApi.adminRejectSubmission(submissionId, reviewerId, reason),
    onSuccess: () => {
      invalidate();
      toast.success('Submissão rejeitada.');
    },
    onError: () => {
      toast.error('Erro ao rejeitar submissão.');
    },
  });

  return {
    approve: approveMutation.mutateAsync,
    reject: rejectMutation.mutateAsync,
    isProcessing: approveMutation.isPending || rejectMutation.isPending,
  };
}

export function useAdminSubmissionsForCampaign(
  campaignId: string,
  status?: 'pending' | 'approved' | 'rejected'
) {
  return useQuery<MissionSubmissionWithDetails[]>({
    queryKey: campaignQueryKeys.adminSubmissionsByCampaign(campaignId, status),
    queryFn: () => campaignsApi.adminGetSubmissionsForCampaign(campaignId, status),
    enabled: !!campaignId,
  });
}

export function useAdminReviewSubmission(campaignId: string) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: campaignQueryKeys.adminSubmissionsByCampaign(campaignId) });
  };

  const approveMutation = useMutation({
    mutationFn: ({ submissionId, reviewerId }: { submissionId: string; reviewerId: string }) =>
      campaignsApi.adminApproveSubmission(submissionId, reviewerId),
    onSuccess: () => {
      invalidate();
      toast.success('Submissão aprovada! XP concedido.');
    },
    onError: (error: Error) => {
      if (error.message.includes('already_approved')) {
        toast.error('Esta submissão já foi aprovada.');
      } else if (error.message.includes('mission_already_completed')) {
        toast.error('O usuário já recebeu XP por esta missão via outro envio.');
      } else {
        toast.error('Erro ao aprovar submissão.');
      }
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ submissionId, reviewerId, reason }: { submissionId: string; reviewerId: string; reason: string }) =>
      campaignsApi.adminRejectSubmission(submissionId, reviewerId, reason),
    onSuccess: () => {
      invalidate();
      toast.success('Submissão rejeitada.');
    },
    onError: () => {
      toast.error('Erro ao rejeitar submissão.');
    },
  });

  return {
    approve: approveMutation.mutateAsync,
    reject: rejectMutation.mutateAsync,
    isProcessing: approveMutation.isPending || rejectMutation.isPending,
  };
}

export function useActiveCampaign() {
  return useQuery({
    queryKey: campaignQueryKeys.active(),
    queryFn: () => campaignsApi.getActiveCampaignForUser(),
  });
}

export function useCampaignRanking(campaignId?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!campaignId) return;

    const channel = supabase
      .channel(`campaign-ranking-${campaignId}`)
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'user_campaign_xp',
          filter: `campaign_id=eq.${campaignId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: campaignQueryKeys.rankingByCampaign(campaignId) });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [campaignId, queryClient]);

  return useQuery({
    queryKey: campaignQueryKeys.rankingByCampaign(campaignId!),
    queryFn: () => campaignsApi.getCampaignRanking(campaignId!),
    enabled: !!campaignId,
  });
}
