import { supabase } from "./client";

/**
 * Garante que a sessão do Supabase client-side esteja ativa e corresponda ao usuário autenticado do NextAuth.
 * Se a sessão do Supabase estiver ausente ou pertencer a outro usuário, restaura-a a partir dos tokens do NextAuth.
 * 
 * @param session Objeto de sessão do NextAuth (useAuth() ou useSession())
 * @param userId ID do usuário autenticado no NextAuth
 */
export async function ensureValidSupabaseSession(session: any, userId?: string) {
  if (!userId || !session) {
    console.warn("🛡️ [SUPABASE JIT AUTH] Cannot check session: missing userId or session object.");
    return;
  }
  
  try {
    const { data: { session: sbSession } } = await supabase.auth.getSession();
    const isSameUser = sbSession?.user?.id === userId;
    
    if ((!sbSession || !isSameUser) && session.supabaseAccessToken) {
      console.log("🛡️ [SUPABASE JIT AUTH] Supabase session invalid or missing. Restoring from NextAuth tokens...");
      const { error: restoreError } = await supabase.auth.setSession({
        access_token: session.supabaseAccessToken,
        refresh_token: session.supabaseRefreshToken || "",
      });
      if (restoreError) {
        console.error("🛡️ [SUPABASE JIT AUTH] Failed to restore Supabase session JIT:", restoreError);
      } else {
        console.log("🛡️ [SUPABASE JIT AUTH] Supabase session restored JIT successfully.");
      }
    } else {
      console.log("🛡️ [SUPABASE JIT AUTH] Supabase session is valid for user:", userId);
    }
  } catch (err) {
    console.error("🛡️ [SUPABASE JIT AUTH] Exception during JIT session check:", err);
  }
}
