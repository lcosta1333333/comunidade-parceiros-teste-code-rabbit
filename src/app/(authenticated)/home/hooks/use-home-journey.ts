import { useQuery } from "@tanstack/react-query";
import { campaignsApi } from "@/features/campaigns/api";

/**
 * Hook para buscar a campanha ativa atual e suas missões.
 */
export function useHomeJourney() {
  return useQuery({
    queryKey: ["cms", "active-campaign"],
    queryFn: () => campaignsApi.getActiveCampaignForUser(),
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
}
