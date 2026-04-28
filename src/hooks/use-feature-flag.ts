import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  label: string;
  description: string | null;
  updated_at: string;
}

/**
 * useFeatureFlag — hook para verificar se uma feature está ativa.
 * Usa cache de 5 minutos para evitar queries excessivas ao Supabase.
 *
 * Uso: const isEnabled = useFeatureFlag('community_enabled');
 */
export function useFeatureFlag(key: string): boolean {
  const { data } = useQuery({
    queryKey: ["feature_flag", key],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feature_flags")
        .select("enabled")
        .eq("key", key)
        .single();
      if (error) return true; // fail open — se não conseguir buscar, habilita
      return data?.enabled ?? true;
    },
    staleTime: 1000 * 60 * 5, // 5 min cache
    gcTime: 1000 * 60 * 10,
  });

  return data ?? true; // default: habilitado (fail open)
}

/**
 * useFeatureFlags — retorna todas as flags de uma vez.
 * Útil para a página admin de gerenciamento.
 */
export function useFeatureFlags() {
  return useQuery<FeatureFlag[]>({
    queryKey: ["feature_flags"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feature_flags")
        .select("*")
        .order("key");
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    staleTime: 1000 * 60 * 2,
  });
}
