import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { HomeJourneyConfig } from "../utils/home-logic";

/**
 * Hook para buscar a configuração da Jornada do Usuário ativa no CMS.
 */
export function useHomeJourney() {
  return useQuery({
    queryKey: ["cms", "home-journey"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cms_home_journey")
        .select("*")
        .eq("is_active", true)
        .maybeSingle();

      if (error) {
        console.error("Erro ao buscar jornada do CMS:", error);
        return null;
      }

      return data as HomeJourneyConfig;
    },
    staleTime: 1000 * 60 * 10, // 10 minutos
  });
}
