import { useQuery } from "@tanstack/react-query";
import { getRanking, RankingPeriod } from "../api/get-ranking";

export const useRanking = (period: RankingPeriod) => {
  return useQuery({
    queryKey: ['ranking', period],
    queryFn: () => getRanking(period),
    staleTime: 1000 * 15, // 15 segundos stale time
    refetchInterval: 30000, // Revalida a cada 30 segundos
  });
};
