"use client";

import { createContext, useContext, useEffect, ReactNode, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";

export interface CMSContent {
  id: string;
  content: string;
  category: string;
}

interface CMSContextType {
  data: Record<string, string> | undefined;
  isLoading: boolean;
  getLabel: (id: string, fallback: string) => string;
}

const CMSContext = createContext<CMSContextType | undefined>(undefined);

export function CMSProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isSafetyUnblocked, setIsSafetyUnblocked] = useState(false);

  const query = useQuery({
    queryKey: ["cms-content"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cms_content")
        .select("*");
      
      if (error) throw error;
      
      return (data as CMSContent[]).reduce((acc, curr) => {
        acc[curr.id] = curr.content;
        return acc;
      }, {} as Record<string, string>);
    },
    staleTime: 1000 * 60 * 30, // 30 minutos de cache agressivo
    gcTime: 1000 * 60 * 60, // 1 hora de retenção
    retry: 1, // Tenta apenas uma vez antes de falhar
  });

  // SAFETY TIMEOUT: Garante que o app nunca trave esperando o CMS
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.isLoading) {
        console.warn("CMSProvider: Safety unblock triggered after 2s. Using fallbacks.");
        setIsSafetyUnblocked(true);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [query.isLoading]);

  // SINGLETON REALTIME: Apenas uma conexão para toda a aplicação
  useEffect(() => {
    const channel = supabase
      .channel("cms-global-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cms_content" },
        () => {
          console.log("CMSProvider: Syncing changes from Realtime...");
          queryClient.invalidateQueries({ queryKey: ["cms-content"] });
        }
      )
      .subscribe();

    return () => {
      console.log("CMSProvider: Cleaning up global channel...");
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const getLabel = (id: string, fallback: string) => {
    return query.data?.[id] || fallback;
  };

  return (
    <CMSContext.Provider value={{ 
      data: query.data, 
      isLoading: query.isLoading && !isSafetyUnblocked, 
      getLabel 
    }}>
      {children}
    </CMSContext.Provider>
  );
}

export function useCMSContext() {
  const context = useContext(CMSContext);
  // Fail-safe global: Nunca derruba a aplicação se o contexto não estiver pronto
  if (!context) {
    return { 
      data: {}, 
      isLoading: false, 
      getLabel: (_id: string, fallback: string) => fallback 
    };
  }
  return context;
}
