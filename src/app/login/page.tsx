"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/logo";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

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
      console.log("Attempting login for:", email);

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      clearTimeout(safetyTimeout);

      if (error) {
        console.error("Supabase login error:", error.message, error.status, error);
        setError("Credenciais inválidas. Tente novamente.");
        setLoading(false);
      } else {
        router.replace("/home");
      }
    } catch (_err) {
      clearTimeout(safetyTimeout);
      setError("Erro inesperado ao entrar. Tente novamente.");
      setLoading(false);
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

        <form onSubmit={handleLogin} className="flex flex-col gap-md">
          {error && (
            <div className="p-s text-14 text-destructive font-medium bg-destructive/10 border border-destructive/20 rounded-md text-center">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-xs">
            <label className="text-14 font-semibold text-foreground">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full bg-background border border-border/70 rounded-lg px-md py-s text-14 text-foreground outline-none focus-visible:ring-md ring-ring transition-all placeholder:text-muted-foreground shadow-sm"
              required
            />
          </div>

          <div className="flex flex-col gap-xs">
            <div className="flex items-center justify-between">
              <label className="text-14 font-semibold text-foreground">Senha</label>
              <a href="#" className="text-12 font-medium text-primary hover:underline">Esqueceu a senha?</a>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-background border border-border/70 rounded-lg px-md py-s text-14 text-foreground outline-none focus-visible:ring-md ring-ring transition-all placeholder:text-muted-foreground shadow-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-s px-xl py-md bg-primary text-primary-foreground font-semibold rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-all outline-none focus-visible:ring-md ring-ring shadow-sm flex items-center justify-center data-[state=loading]:cursor-wait"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
