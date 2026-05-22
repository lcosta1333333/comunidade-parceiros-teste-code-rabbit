"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.replace("/home");
    }
  }, [isAuthenticated, isLoading, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      setError("Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);
    setError(null);

    const safetyTimeout = setTimeout(() => {
      if (loading) {
        setLoading(false);
        setError("O servidor demorou muito para responder. Verifique sua internet ou tente recarregar a página.");
      }
    }, 10000);

    try {
      console.log("🔐 Attempting login for:", email);

      const result = await signIn("credentials", {
        email: email.trim(),
        password: password,
        redirect: false,
      });

      clearTimeout(safetyTimeout);

      console.log("📋 SignIn result:", result);

      if (result?.error) {
        console.error("❌ Auth.js login error:", result.error);
        setError("Credenciais inválidas. Tente novamente.");
        setLoading(false);
      } else if (result?.ok) {
        console.log("✅ Login successful, redirecting...");
        router.replace("/home");
      } else {
        console.error("⚠️ Unexpected signIn result:", result);
        setError("Erro ao fazer login. Tente novamente.");
        setLoading(false);
      }
    } catch (err) {
      clearTimeout(safetyTimeout);
      console.error("🚨 Catch error:", err);
      setError("Erro inesperado ao entrar. Tente novamente.");
      setLoading(false);
    }
  };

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
      <div className="w-full max-w-md p-xl md:p-3xl bg-card border border-border/40 rounded-2xl shadow-xl flex flex-col gap-xl">
        <div className="flex flex-col items-center justify-center gap-s">
          <Logo variant="symbol" theme="color" className="h-800 w-auto mb-xs" />
          <h1 className="text-24 font-bold text-foreground tracking-tight">Acesso à Comunidade</h1>
          <p className="text-14 text-muted-foreground text-center">
            Entre com suas credenciais de afiliado Parceiros Promo.
          </p>
        </div>

        {error && (
          <div className="p-s text-14 text-destructive font-medium bg-destructive/10 border border-destructive/20 rounded-md text-center">
            {error}
          </div>
        )}

        {/* Google Login Button */}
        <button
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="w-full px-xl py-md bg-white text-black font-semibold rounded-lg border border-border/40 hover:bg-gray-50 disabled:opacity-50 transition-all outline-none focus-visible:ring-md ring-ring shadow-sm flex items-center justify-center gap-2"
        >
          {googleLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Entrando...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Login com Google
            </>
          )}
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border/40" />
          <span className="text-12 text-muted-foreground font-medium">OU</span>
          <div className="flex-1 h-px bg-border/40" />
        </div>

        {/* Email/Password Form */}
        <form onSubmit={handleLogin} className="flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="email" className="text-14 font-semibold text-foreground">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              autoComplete="email"
              className="w-full bg-background border border-border/70 rounded-lg px-md py-s text-14 text-foreground outline-none focus-visible:ring-md ring-ring transition-all placeholder:text-muted-foreground shadow-sm"
              required
            />
          </div>

          <div className="flex flex-col gap-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-14 font-semibold text-foreground">Senha</label>
              <a href="#" className="text-12 font-medium text-primary hover:underline">Esqueceu a senha?</a>
            </div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="w-full bg-background border border-border/70 rounded-lg px-md py-s text-14 text-foreground outline-none focus-visible:ring-md ring-ring transition-all placeholder:text-muted-foreground shadow-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-s px-xl py-md bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-all outline-none focus-visible:ring-md ring-ring shadow-sm flex items-center justify-center data-[state=loading]:cursor-wait"
          >
            {loading ? "Entrando..." : "Entrar com Email"}
          </button>
        </form>
      </div>
    </div>
  );
}
