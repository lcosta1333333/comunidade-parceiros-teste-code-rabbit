import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Announcement } from "../components/announcement-card";

/**
 * Hook para buscar avisos ativos do Mini CMS.
 */
export function useAnnouncements() {
  return useQuery({
    queryKey: ["home", "announcements"],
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
