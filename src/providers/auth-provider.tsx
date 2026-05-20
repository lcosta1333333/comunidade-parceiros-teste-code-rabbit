"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isAdmin: false,
  isAuthenticated: false,
  isLoading: true,
  isInitialized: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  // Busca admin status de forma resiliente
  async function fetchAdminStatus(user: User) {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'ssr';
    const userEmail = user.email?.toLowerCase();
    
    console.group(`🔍 AuthProvider: fetchAdminStatus para ${userEmail}`);
    console.log("Contexto:", { hostname, userId: user.id, env: process.env.NODE_ENV });

    // 🛡️ BYPASS PARA DESENVOLVIMENTO (Local/Staging/PRD-Preview)
    const isDev = 
      hostname === 'localhost' || 
      hostname.includes('amopromo.com') ||
      hostname.includes('amo-promo.com') ||
      hostname.includes('parceirospromo.com.br') ||
      hostname.includes('parceirospromo.com') ||
      hostname.includes('vercel.app');
    
    const adminEmails = ['lorenzodiascosta9@gmail.com', 'lorenzo@amopromo.com', 'lorenzo.costa@amopromo.com'];

    if (isDev && userEmail && adminEmails.includes(userEmail)) {
      console.log("✅ BYPASS ATIVADO: Usuário reconhecido como admin via whitelist/hostname.");
      console.groupEnd();
      return true;
    }

    try {
      console.log("📡 Consultando banco de dados (tabela profiles)...");
      const { data, error } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single();
      
      if (error) {
        console.error("❌ ERRO NA QUERY:", error.message, error.details);
        console.groupEnd();
        return false;
      }

      console.log("📊 RESULTADO DB:", data);
      console.groupEnd();
      return !!data?.is_admin;
    } catch (err) {
      console.error("💥 EXCEÇÃO CRÍTICA:", err);
      console.groupEnd();
      return false;
    }
  }

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      if (typeof window === 'undefined') return;

      console.log("🚀 AuthProvider: Iniciando initializeAuth...");
      const safetyTimeout = setTimeout(() => {
        if (mounted && isLoading) {
          console.warn("⏳ AuthProvider: SAFETY TIMEOUT atingido!");
          setIsLoading(false);
        }
      }, 10000);
    
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        
        if (!mounted) return;

        if (initialSession) {
          console.log("🔑 AuthProvider: Sessão inicial encontrada para", initialSession.user.email);
          setSession(initialSession);
          setUser(initialSession.user);
          const adminStatus = await fetchAdminStatus(initialSession.user);
          if (mounted) {
            console.log("💾 AuthProvider: Salvando estado inicial - isAdmin:", adminStatus);
            setIsAdmin(adminStatus);
            setIsLoading(false);
            clearTimeout(safetyTimeout);
          }
        } else {
          console.log("Empty AuthProvider: Nenhuma sessão inicial.");
          setIsAdmin(false);
          setIsLoading(false);
          clearTimeout(safetyTimeout);
        }
      } finally {
        if (mounted) {
          setIsInitialized(true);
        }
      }
    }

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: any, currentSession: any) => {
        if (!mounted) return;
        
        const currentUser = currentSession?.user || null;
        console.group(`🔔 AuthProvider: Evento AUTH [${event}]`);
        console.log("Usuário:", currentUser?.email || 'Nenhum');
        
        setSession(currentSession);
        setUser(currentUser);
        
        if (currentUser) {
          const adminStatus = await fetchAdminStatus(currentUser);
          if (mounted) {
            console.log("💾 AuthProvider: Atualizando estado via evento - isAdmin:", adminStatus);
            setIsAdmin(adminStatus);
            setIsLoading(false);
            setIsInitialized(true);
          }
        } else {
          console.log("💾 AuthProvider: Resetando para não-admin.");
          if (mounted) {
            setIsAdmin(false);
            setIsLoading(false);
            setIsInitialized(true);
          }
        }
        console.groupEnd();
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      isAdmin,
      isAuthenticated: !!user, 
      isLoading,
      isInitialized
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
