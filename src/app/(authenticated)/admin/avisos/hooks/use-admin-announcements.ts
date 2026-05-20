import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Announcement } from "../../../home/components/announcement-card";

/**
 * Hook para admins buscarem TODOS os avisos (incluindo agendados).
 * RLS permite admins verem comunicados que não estão dentro do período ativo.
 */
export function useAdminAnnouncements() {
  return useQuery({
    queryKey: ["admin", "announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Announcement[];
    },
    staleTime: 1000 * 60 * 10, // 10 minutos
  });
}
