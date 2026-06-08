import { useQuery } from "@tanstack/react-query";

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  label: string;
  description: string | null;
  updated_at: string;
}

/**
 * useFeatureFlag — hook para verificar se uma feature está ativa.
 */
export function useFeatureFlag(key: string): boolean {
  const { data } = useQuery({
    queryKey: ["feature_flag", key],
    queryFn: async () => {
      const res = await fetch("/api/db-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryName: "getFeatureFlag", args: [key] })
      });
      if (!res.ok) return true; // fail open
      return res.json() as Promise<boolean>;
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
      const res = await fetch("/api/db-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryName: "getFeatureFlags" })
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json() as Promise<FeatureFlag[]>;
    },
    staleTime: 1000 * 60 * 2,
  });
}
