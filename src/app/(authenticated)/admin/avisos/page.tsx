"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Trash2, 
  Edit, 
  Megaphone, 
  Calendar, 
  Info,
  CheckCircle2,
  Flame,
  Layout,
  ExternalLink,
  ChevronRight
} from "lucide-react";
import { useAdminAnnouncements } from "./hooks/use-admin-announcements";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { AnnouncementFormModal } from "./components/announcement-form-modal";

const TYPE_LABELS: Record<string, string> = {
  info: "📢 Geral",
  success: "🚀 Novidade",
  warning: "🔥 Campanha",
  error: "🛠️ Manutenção",
  campaign: "🎯 Missão",
};

export default function AdminAnnouncementsPage() {
  const { data: announcements, refetch, isLoading } = useAdminAnnouncements();
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null);

  const handleOpenModal = (announcement?: any) => {
    setSelectedAnnouncement(announcement || null);
    setIsModalOpen(true);
  };

  async function handleDelete(id: string) {
    if (!confirm("Tem certeza que deseja excluir este aviso?")) return;
    
    setIsDeleting(id);
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    
    if (error) {
      alert("Erro ao excluir: " + error.message);
    } else {
      refetch();
    }
    setIsDeleting(null);
  }

  return (
    <div className="flex flex-col gap-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
            <Megaphone className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-32 font-bold tracking-tight text-foreground">Gerenciar Avisos</h1>
            <p className="text-16 text-muted-foreground font-medium">Controle as comunicações estratégicas da Dashboard.</p>
          </div>
        </div>
        
        <Button 
          onClick={() => handleOpenModal()}
          className="h-12 px-6 font-bold gap-2 shadow-lg hover:scale-[1.02] transition-all"
        >
          <Plus className="w-5 h-5" />
          Novo Comunicado
        </Button>
      </div>

      {/* LISTA DE AVISOS */}
      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          <div className="p-20 text-center text-muted-foreground animate-pulse font-medium">Carregando avisos ativos...</div>
        ) : announcements?.length === 0 ? (
          <div className="p-20 border-2 border-dashed rounded-3xl text-center flex flex-col items-center gap-4 bg-muted/20">
            <Info className="w-10 h-10 text-muted-foreground/30" />
            <p className="text-18 font-bold text-muted-foreground">Nenhum aviso ativo encontrado.</p>
            <Button variant="ghost" className="font-bold">Começar agora</Button>
          </div>
        ) : (
          announcements?.map((item) => (
            <div 
              key={item.id} 
              className="group relative bg-card border rounded-3xl p-6 transition-all hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 flex flex-col md:flex-row md:items-center gap-6"
            >
              {/* Type Badge & Priority */}
              <div className="shrink-0 flex md:flex-col items-center gap-2">
                <div className={cn(
                  "px-3 py-1.5 rounded-full text-12 font-black uppercase tracking-wider flex items-center gap-2 shadow-sm",
                  item.type === 'campaign' ? "bg-purple-100 text-purple-700" : 
                  item.type === 'error' ? "bg-red-100 text-red-700" :
                  item.type === 'warning' ? "bg-amber-100 text-amber-700" :
                  "bg-blue-100 text-blue-700"
                )}>
                  {TYPE_LABELS[item.type]}
                </div>
                {item.priority >= 4 && (
                  <div className="px-2 py-1 bg-amber-500/10 text-amber-700 text-9 font-bold rounded-md flex items-center gap-1 tracking-tight border border-amber-500/10">
                    <Flame className="w-2.5 h-2.5" /> prioritário
                  </div>
                )}
              </div>

              {/* Content Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-18 font-bold text-foreground truncate group-hover:text-primary transition-colors">{item.title}</h3>
                  {item.start_at && new Date(item.start_at) > new Date() && (
                    <div className="px-2 py-1 bg-gray-200 text-gray-700 text-8 font-bold rounded-md whitespace-nowrap border border-gray-300">
                      Agendado
                    </div>
                  )}
                </div>
                <p className="text-14 text-muted-foreground line-clamp-1 mt-0.5 font-medium">{item.content || "Sem descrição"}</p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4 text-12 font-bold text-muted-foreground/60 uppercase tracking-wide">
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <Layout className="w-3.5 h-3.5" />
                    Estilo: <span className="text-foreground">{item.variant || 'premium'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.start_at && (
                      <>
                        Início: <span className="text-foreground">{new Date(item.start_at).toLocaleDateString('pt-BR')}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.end_at && (
                      <>
                        Fim: <span className="text-foreground">{new Date(item.end_at).toLocaleDateString('pt-BR')}</span>
                      </>
                    )}
                  </div>
                  {item.cta_label && (
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <ExternalLink className="w-3.5 h-3.5" />
                      CTA: <span className="text-foreground">{item.cta_label}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* ACTIONS */}
              <div className="flex items-center justify-end gap-3 shrink-0 border-t md:border-l md:border-t-0 pt-4 md:pt-0 md:pl-6 border-dashed">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => handleOpenModal(item)}
                  className="w-10 h-10 rounded-xl hover:bg-muted font-bold" 
                  title="Editar comunicado"
                >
                  <Edit className="w-5 h-5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => handleDelete(item.id)}
                  disabled={isDeleting === item.id}
                  className="w-10 h-10 rounded-xl hover:bg-red-50 hover:text-red-500 font-bold" 
                  title="Excluir comunicado"
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
                <div className="hidden lg:block h-8 w-px bg-border mx-2" />
                <Button variant="outline" className="hidden lg:flex h-10 rounded-xl font-bold gap-2 group-hover:bg-primary group-hover:text-white transition-all">
                  Analíticos
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* FEEDBACK UX */}
      <footer className="mt-8 p-6 bg-muted/30 border-2 border-dashed rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <p className="text-14 font-medium text-muted-foreground">
            Todos os avisos estão em conformidade com as regras de <span className="text-foreground font-bold">RLS do Supabase</span> e expirações agendadas.
          </p>
        </div>
        <Link href="/home" target="_blank">
          <Button variant="link" className="font-bold underline">Visualizar na Home</Button>
        </Link>
      </footer>

      {/* ADIÇÃO DO MODAL */}
      <AnnouncementFormModal 
        open={isModalOpen} 
        onOpenChange={setIsModalOpen}
        announcement={selectedAnnouncement}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
