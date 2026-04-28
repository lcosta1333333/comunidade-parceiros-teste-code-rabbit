import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { getRanking, RankingPeriod } from "../api/get-ranking";

export const useRanking = (period: RankingPeriod) => {
  const queryClient = useQueryClient();

  // Escuta mudanças em tempo real para revalidar o ranking
  useEffect(() => {
    const channel = supabase
      .channel('ranking-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_stats' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['ranking', period] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [period, queryClient]);

  return useQuery({
    queryKey: ['ranking', period],
    queryFn: () => getRanking(period),
    staleTime: 0, // Garante que revalide sempre que houver foco ou invalidacao
  });
};
