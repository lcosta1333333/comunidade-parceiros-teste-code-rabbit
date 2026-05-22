"use client";

import { SessionProvider, useSession, signIn } from "next-auth/react";
import { createContext, useContext, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";

// Tipos compatíveis com a interface anterior
interface AuthContextType {
  user: {
    id: string;
    email: string;
    name?: string;
    image?: string;
  } | null;
  session: {
    user: {
      id: string;
      email: string;
      name?: string;
      image?: string;
      isAdmin: boolean;
    };
  } | null;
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
  isInitialized: true,
});

// Hook customizado que usa useSession do next-auth internamente
function AuthHook() {
  const { data: session, status } = useSession();

  const isLoading = status === "loading";
  const isAuthenticated = status === "authenticated";

  return {
    user: session?.user
      ? {
          id: session.user.id,
          email: session.user.email || "",
          name: session.user.name,
          image: session.user.image,
        }
      : null,
    session: session ? ({ user: session.user } as any) : null,
    isAdmin: session?.user?.isAdmin ?? false,
    isAuthenticated,
    isLoading,
    isInitialized: status !== "loading",
  };
}

// Provider que wrappa SessionProvider
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthProviderContent>{children}</AuthProviderContent>
    </SessionProvider>
  );
}

// Content que fornece o contexto e sincroniza estados entre NextAuth e Supabase
function AuthProviderContent({ children }: { children: React.ReactNode }) {
  const authState = AuthHook();
  const { data: session, status } = useSession();

  // 1. Sincronizar Supabase -> NextAuth (quando logar via Supabase OAuth / Google)
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: string, sbSession: any) => {
      console.log("🔄 [SUPABASE AUTH STATE CHANGE]:", event);

      if ((event === "SIGNED_IN" || event === "USER_UPDATED") && sbSession) {
        if (status === "unauthenticated") {
          console.log("📝 [AUTH STATE SYNC] Logging into NextAuth using Supabase credentials...");
          await signIn("credentials", {
            email: sbSession.user.email,
            token: sbSession.access_token,
            refreshToken: sbSession.refresh_token,
            redirect: false,
          });
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [status]);

  // 2. Sincronizar NextAuth -> Supabase (quando logar via Credentials do NextAuth)
  useEffect(() => {
    if (session?.user && (session as any).supabaseAccessToken) {
      supabase.auth.getSession().then(({ data: { session: sbSession } }: any) => {
        if (!sbSession || sbSession.access_token !== (session as any).supabaseAccessToken) {
          console.log("📝 [AUTH STATE SYNC] Restoring Supabase session from NextAuth tokens...");
          supabase.auth.setSession({
            access_token: (session as any).supabaseAccessToken,
            refresh_token: (session as any).supabaseRefreshToken || "",
          });
        }
      });
    }
  }, [session]);

  return (
    <AuthContext.Provider value={authState}>{children}</AuthContext.Provider>
  );
}

// Hook que retorna a mesma interface anterior
export const useAuth = () => useContext(AuthContext);
