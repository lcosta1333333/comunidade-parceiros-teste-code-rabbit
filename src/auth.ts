import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { supabase } from "@/lib/supabase/client";
import { query } from "@/lib/db";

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


const providers: any[] = [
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
        const supabaseAccessToken: string | undefined = credentials?.token as string;
        const supabaseRefreshToken: string | undefined = credentials?.refreshToken as string;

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
          console.error("🚨 [CREDENTIALS] Password login attempts are blocked.");
          throw new Error("Login por e-mail e senha desativado. Por favor, utilize o login com Google.");
        }

        // Buscar perfil completo (incluindo is_admin) no PostgreSQL
        console.log("📝 [CREDENTIALS] Fetching profile from PostgreSQL...");
        const { rows: profiles } = await query(
          "SELECT id, name, avatar_url, is_admin FROM profiles WHERE id = $1",
          [userId]
        );
        const profile = profiles[0];

        // Se perfil não existe, criar automaticamente no PostgreSQL
        if (!profile) {
          console.log("📝 [CREDENTIALS] Profile not found in PostgreSQL, creating...");
          await query(
            "INSERT INTO profiles (id, name, avatar_url, is_admin) VALUES ($1, $2, $3, false)",
            [
              userId,
              userMetadata.full_name || userMetadata.name || userEmail.split("@")[0] || "",
              userMetadata.avatar_url || null
            ]
          );

          console.log("✅ [CREDENTIALS] Profile created in PostgreSQL");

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
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: true,
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,

  callbacks: {
    async signIn({ user, account }) {
      console.log("🔐 [AUTH.JS] SignIn callback - Provider:", account?.provider, "User ID:", user.id);

      if (account?.provider === "google") {
        try {
          console.log("📝 [AUTH.JS] Processing Google login against PostgreSQL");

          const { rows: existingProfiles } = await query(
            "SELECT id FROM profiles WHERE id = $1",
            [user.id]
          );

          if (existingProfiles.length === 0) {
            console.log("📝 [AUTH.JS] Creating new profile for Google user in PostgreSQL");
            await query(
              "INSERT INTO profiles (id, name, avatar_url, is_admin) VALUES ($1, $2, $3, false)",
              [
                user.id,
                user.name || "",
                user.image || null,
              ]
            );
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
        try {
          const { rows: profiles } = await query(
            "SELECT is_admin FROM profiles WHERE id = $1",
            [user?.id || token.id]
          );
          token.isAdmin = profiles[0]?.is_admin ?? false;
        } catch (err) {
          console.error("🚨 [AUTH.JS] Error fetching admin status from PostgreSQL:", err);
          token.isAdmin = false;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.isAdmin = token.isAdmin as boolean;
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
