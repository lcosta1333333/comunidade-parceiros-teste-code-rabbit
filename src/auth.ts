import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { supabase } from "@/lib/supabase/client";

declare module "next-auth" {
  interface User {
    id: string;
    email: string;
    name?: string;
    image?: string;
    isAdmin: boolean;
  }

  interface Session {
    user: User;
  }
}


export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      id: "credentials",
      name: "Supabase Authentication",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
        token: { label: "Token", type: "text" },
        refreshToken: { label: "Refresh Token", type: "text" },
      },
      async authorize(credentials) {
        console.log("🔐 [CREDENTIALS] authorize called. Email:", credentials?.email, "Has Token:", !!credentials?.token);

        if (!credentials?.email) {
          console.error("🚨 [CREDENTIALS] Missing email");
          throw new Error("Email é obrigatório");
        }

        try {
          let userId: string;
          let userEmail: string;
          let userMetadata: any = {};
          let supabaseAccessToken: string | undefined = credentials?.token as string;
          let supabaseRefreshToken: string | undefined = credentials?.refreshToken as string;

          if (credentials?.token) {
            // Validar o token de acesso recebido do Supabase OAuth
            console.log("📝 [CREDENTIALS] Validating Supabase OAuth token...");
            const { data: { user: sbUser }, error: getUserError } = await supabase.auth.getUser(credentials.token as string);

            if (getUserError || !sbUser) {
              console.error("🚨 [CREDENTIALS] Invalid Supabase token:", getUserError?.message);
              throw new Error("Sessão expirada ou inválida");
            }

            userId = sbUser.id;
            userEmail = sbUser.email || (credentials.email as string);
            userMetadata = sbUser.user_metadata || {};
            console.log("✅ [CREDENTIALS] Token validated successfully. User ID:", userId);
          } else {
            if (!credentials?.password) {
              console.error("🚨 [CREDENTIALS] Missing password");
              throw new Error("Senha é obrigatória");
            }

            // Validar contra Supabase Auth usando email e senha
            console.log("📝 [CREDENTIALS] Signing in with Supabase password...");
            const { data, error } = await supabase.auth.signInWithPassword({
              email: credentials.email as string,
              password: credentials.password as string,
            });

            if (error) {
              console.error("🚨 [CREDENTIALS] Supabase auth error:", error.message);
              throw new Error("Email ou senha inválidos");
            }

            if (!data?.user) {
              console.error("🚨 [CREDENTIALS] No user returned from Supabase");
              throw new Error("Email ou senha inválidos");
            }

            userId = data.user.id;
            userEmail = data.user.email || (credentials.email as string);
            userMetadata = data.user.user_metadata || {};
            supabaseAccessToken = data.session?.access_token;
            supabaseRefreshToken = data.session?.refresh_token;
            console.log("✅ [CREDENTIALS] Supabase auth successful, user ID:", userId);
          }

          // Buscar perfil completo (incluindo is_admin)
          console.log("📝 [CREDENTIALS] Fetching profile...");
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("id, name, avatar_url, is_admin")
            .eq("id", userId)
            .single();

          if (profileError && profileError.code !== "PGRST116") {
            console.error("🚨 [CREDENTIALS] Profile error:", profileError.message);
            throw new Error("Perfil não encontrado");
          }

          // Se perfil não existe, criar automaticamente
          if (!profile) {
            console.log("📝 [CREDENTIALS] Profile not found, creating...");
            const { error: insertError } = await supabase
              .from("profiles")
              .insert({
                id: userId,
                name: userMetadata.full_name || userMetadata.name || userEmail.split("@")[0] || "",
                avatar_url: userMetadata.avatar_url || null,
                is_admin: false,
              });

            if (insertError) {
              console.error("🚨 [CREDENTIALS] Error creating profile:", insertError);
              throw new Error("Erro ao criar perfil");
            }

            console.log("✅ [CREDENTIALS] Profile created");

            return {
              id: userId,
              email: userEmail,
              name: userMetadata.full_name || userMetadata.name || userEmail.split("@")[0] || "",
              image: userMetadata.avatar_url || null,
              isAdmin: false,
              supabaseAccessToken,
              supabaseRefreshToken,
            };
          }

          console.log("✅ [CREDENTIALS] authorize successful");
          return {
            id: profile.id,
            email: userEmail,
            name: profile.name,
            image: profile.avatar_url,
            isAdmin: profile.is_admin ?? false,
            supabaseAccessToken,
            supabaseRefreshToken,
          };
        } catch (error) {
          console.error("🚨 [CREDENTIALS] Exception:", error);
          throw error;
        }
      },
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      allowDangerousEmailAccountLinking: true,
    }),
  ],

  callbacks: {
    async signIn({ user, account }) {
      console.log("🔐 [AUTH.JS] SignIn callback - Provider:", account?.provider, "User ID:", user.id);

      if (account?.provider === "google") {
        try {
          console.log("📝 [AUTH.JS] Processing Google login");

          const { data: existingProfile, error: selectError } = await supabase
            .from("profiles")
            .select("id")
            .eq("id", user.id)
            .single();

          if (selectError && selectError.code !== "PGRST116") {
            console.error("🚨 [AUTH.JS] Error checking profile:", selectError);
            return false;
          }

          if (!existingProfile) {
            console.log("📝 [AUTH.JS] Creating new profile for Google user");
            const { error: insertError } = await supabase
              .from("profiles")
              .insert({
                id: user.id,
                name: user.name || "",
                avatar_url: user.image || null,
                is_admin: false,
              });

            if (insertError) {
              console.error("🚨 [AUTH.JS] Error creating profile:", insertError);
              return false;
            }
          }
          console.log("✅ [AUTH.JS] Google signin successful");
        } catch (error) {
          console.error("🚨 [AUTH.JS] Exception in Google signin:", error);
          return false;
        }
      } else if (account?.provider === "credentials") {
        console.log("✅ [AUTH.JS] Credentials signin successful");
      }

      return true;
    },

    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.isAdmin = user.isAdmin;
        token.supabaseAccessToken = (user as any).supabaseAccessToken;
        token.supabaseRefreshToken = (user as any).supabaseRefreshToken;
      }

      if (account?.provider === "google") {
        const { data: profile } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .single();

        token.isAdmin = profile?.is_admin ?? false;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.isAdmin = token.isAdmin as boolean;
        (session as any).supabaseAccessToken = token.supabaseAccessToken;
        (session as any).supabaseRefreshToken = token.supabaseRefreshToken;
      }
      return session;
    },
  },

  pages: {
    signIn: "/login",
  },

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 dias
  },

  debug: process.env.NODE_ENV === "development",
});
