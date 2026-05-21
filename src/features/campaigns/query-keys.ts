export const campaignQueryKeys = {
  // Campanhas
  allAdmin: () => ['admin', 'campaigns'] as const,
  active: () => ['campaigns', 'active'] as const,
  
  // Missões e Submissões
  adminPendingGlobal: () => ['admin', 'submissions', 'pending', 'global'] as const,
  adminSubmissionsByCampaign: (campaignId: string, status?: string) => 
    ['admin', 'campaign-submissions', campaignId, status] as const,
  
  // Rankings
  rankingByCampaign: (campaignId: string) => ['campaigns', 'ranking', campaignId] as const,
};
