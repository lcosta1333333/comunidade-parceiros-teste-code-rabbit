"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";

export default function LoginPage() {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.replace("/home");
    }
  }, [isAuthenticated, isLoading, router]);

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError(null);

    try {
      console.log("📝 Initiating Supabase Google OAuth login...");
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/login`,
        },
      });

      if (oauthError) {
        throw oauthError;
      }
    } catch (err: any) {
      console.error("❌ Google login error:", err);
      setError(err.message || "Erro ao fazer login com Google. Tente novamente.");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/20 p-md relative selection:bg-primary/20">
      <div className="w-full max-w-md px-900 py-xl md:px-900 md:py-3xl bg-card border border-border/40 rounded-2xl shadow-xl flex flex-col items-stretch">
        
        {/* Logo */}
        <div className="flex justify-center mb-600">
          <Logo variant="symbol" theme="color" className="h-800 w-auto" />
        </div>

        {/* Title */}
        <h1 className="text-24 font-bold text-foreground tracking-tight leading-tight text-center mb-600">
          Boas-vindas à <br />
          Comunidade Parceiros Promo!
        </h1>

        {/* Subtitle (Texto) */}
        <p className="text-16 text-muted-foreground leading-relaxed text-center mb-600 max-w-[320px] mx-auto">
          Entre ou crie sua conta instantaneamente usando sua conta Google.
        </p>

        {/* Error message */}
        {error && (
          <div className="mb-600 p-s text-14 text-destructive font-medium bg-destructive/10 border border-destructive/20 rounded-md text-center">
            {error}
          </div>
        )}

        {/* Google Login Button */}
        <button
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="w-full h-12 px-xl bg-white text-black font-semibold rounded-lg border border-border/40 hover:bg-gray-50 disabled:opacity-50 transition-all outline-none focus-visible:ring-md ring-ring shadow-sm flex items-center justify-center gap-3 transform hover:-translate-y-0.5 active:translate-y-0 mb-xl"
        >
          {googleLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              <span className="text-14 text-muted-foreground">Conectando...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span className="text-14">Continuar com o Google</span>
            </>
          )}
        </button>

        {/* Footer Note */}
        <p className="text-14 text-muted-foreground/60 text-center leading-relaxed max-w-[320px] mx-auto">
          Ao continuar, você concorda com os nossos <br />
          <a href="#" className="hover:text-primary underline text-14">Termos de Uso</a> e <a href="#" className="hover:text-primary underline text-14">Política de Privacidade</a>.
        </p>
      </div>
    </div>
  );
}
