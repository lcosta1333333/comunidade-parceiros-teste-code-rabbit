"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { 
  Users, 
  MessageSquare, 
  FileText, 
  AlertTriangle, 
  Loader2,
  TrendingUp,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  AdminHeader, 
  AdminSection, 
  AdminStateMessage 
} from "@/components/admin/admin-components";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface Stats {
  totalUsers: number;
  totalPosts: number;
  totalComments: number;
  pendingReports: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchStats() {
      setIsLoading(true);
      try {
        // Buscando contagens em paralelo
        const [
          { count: usersCount },
          { count: postsCount },
          { count: commentsCount },
          { count: reportsCount }
        ] = await Promise.all([
          supabase.from("profiles").select("*", { count: "exact", head: true }),
          supabase.from("posts").select("*", { count: "exact", head: true }),
          supabase.from("comments").select("*", { count: "exact", head: true }),
          supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending")
        ]);

        setStats({
          totalUsers: usersCount || 0,
          totalPosts: postsCount || 0,
          totalComments: commentsCount || 0,
          pendingReports: reportsCount || 0
        });
      } catch (error) {
        console.error("Erro ao carregar estatísticas:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (isLoading) {
    return <AdminStateMessage type="loading" message="Consolidando dados da plataforma..." />;
  }

  const statCards = [
    {
      label: "Membros Totais",
      value: stats?.totalUsers || 0,
      icon: Users,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      description: "Usuários registrados."
    },
    {
      label: "Posts Criados",
      value: stats?.totalPosts || 0,
      icon: FileText,
      color: "text-emerald-500",
      bg: "bg-success/10",
      description: "Publicações na comunidade."
    },
    {
      label: "Comentários",
      value: stats?.totalComments || 0,
      icon: MessageSquare,
      color: "text-purple-500",
      bg: "bg-purple-500/10",
      description: "Interações em posts."
    },
    {
      label: "Denúncias Pendentes",
      value: stats?.pendingReports || 0,
      icon: AlertTriangle,
      color: stats?.pendingReports ? "text-amber-500" : "text-slate-400",
      bg: stats?.pendingReports ? "bg-amber-500/10" : "bg-slate-500/10",
      description: "Aguardando moderação."
    }
  ];

  return (
    <div className="flex flex-col gap-12 animate-in fade-in duration-700">
      <AdminHeader 
        title="Visão Geral"
        description="Acompanhe o crescimento e a saúde da sua comunidade em tempo real."
        icon={Activity}
        category="Administração"
        actions={
          <Button 
            onClick={() => router.push("/admin/cms/jornada")}
            className="rounded-xl font-bold gap-2"
          >
            <TrendingUp className="w-4 h-4" />
            Configurar Jornada
          </Button>
        }
      />

      {/* Grid de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div 
              key={idx}
              className="group bg-card border border-border/60 hover:border-primary/20 transition-all p-8 rounded-[32px] shadow-sm hover:shadow-xl hover:shadow-primary/5 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
              
              <div className="flex justify-between items-start mb-6">
                <div className={cn("p-4 rounded-2xl shadow-sm", card.bg)}>
                  <Icon className={cn("w-7 h-7", card.color)} />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-40 font-black text-foreground tracking-tighter leading-none mb-2">
                  {card.value}
                </span>
                <span className="text-14 font-black text-foreground/80 uppercase tracking-tight">{card.label}</span>
                <p className="text-13 text-muted-foreground mt-1 font-medium italic">{card.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Welcome & Info Card */}
      <AdminSection 
        title="Painel Centralizado de Gestão"
        description="Acesse todas as ferramentas de controle a partir da barra lateral."
      >
        <div className="flex flex-col md:flex-row items-center gap-10">
          <div className="flex flex-col gap-6 flex-1">
            <h3 className="text-20 font-black text-foreground">Bem-vindo ao novo CMS</h3>
            <p className="text-15 text-muted-foreground leading-relaxed">
              Você agora tem acesso total às ferramentas de gestão unificadas. 
              As seções de <strong>Jornada do Usuário</strong>, <strong>Editor de Textos</strong> e <strong>Moderação</strong> 
              estão agrupadas para facilitar o seu dia a dia.
            </p>
            <div className="flex items-center gap-4">
              <div className="flex -space-x-3">
                {[1,2,3].map((i: any) => (
                  <div key={i} className="w-10 h-10 rounded-full border-4 border-card bg-muted flex items-center justify-center text-10 font-bold">
                    User
                  </div>
                ))}
              </div>
              <span className="text-13 font-bold text-muted-foreground">+ {stats?.totalUsers || 0} membros ativos</span>
            </div>
          </div>
          <div className="relative w-40 h-40 bg-primary/10 rounded-[40px] flex items-center justify-center animate-bounce-slow shrink-0 border-2 border-primary/20">
            <TrendingUp className="w-16 h-16 text-primary opacity-60" />
          </div>
        </div>
      </AdminSection>
    </div>
  );
}
