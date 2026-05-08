"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { PostCard } from "@/features/posts/components/post-card";
import { PostDetailPanel } from "@/features/posts/components/post-detail-panel";
import { PostComposer } from "@/features/posts/components/post-composer";
import { usePosts } from "@/features/posts/hooks/use-posts";
import { ProfileModalProvider } from "@/providers/profile-modal-provider";
import { AppContainer } from "@/components/shared/app-container";
import { 
  MessageSquarePlus, Plus, Flame, Clock, HelpCircle, Lightbulb, Trophy, Wrench 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogDescription, DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { FeedMode } from "@/features/posts/api/get-posts";

// ——————————————————————
// Post Templates
// ——————————————————————
const POST_TEMPLATES = [
  {
    id: "duvida",
    icon: HelpCircle,
    label: "Fazer uma dúvida",
    color: "text-blue-500 bg-blue-50 border-blue-200",
    title: "",
    subtitle: "",
    body: "",
    titlePlaceholder: "Qual é sua dúvida principal?",
  },
  {
    id: "case",
    icon: Trophy,
    label: "Compartilhar um case",
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
    title: "Case de sucesso: ",
    subtitle: "Veja como eu consegui resultado aplicando essa estratégia",
    body: "**Contexto:**\n\n**O que eu fiz:**\n\n**Resultado:**\n\n**Dica principal:**\n",
    titlePlaceholder: "Case de sucesso: minha estratégia com...",
  },
  {
    id: "dica",
    icon: Lightbulb,
    label: "Compartilhar uma dica",
    color: "text-amber-600 bg-amber-50 border-amber-200",
    title: "Dica: ",
    subtitle: "",
    body: "**A dica:**\n\n**Por que funciona:**\n\n**Como aplicar:**\n",
    titlePlaceholder: "Dica: como melhorar sua...",
  },
  {
    id: "ferramenta",
    icon: Wrench,
    label: "Indicar uma ferramenta",
    color: "text-purple-600 bg-purple-50 border-purple-200",
    title: "Ferramenta: ",
    subtitle: "Por que eu uso e recomendo essa ferramenta",
    body: "**O que é:**\n\n**Para que serve:**\n\n**O que eu amei nela:**\n\n**Link:**\n",
    titlePlaceholder: "Ferramenta: nome da ferramenta que recomendo",
  },
];

// ——————————————————————
// Tabs config
// ——————————————————————
const FEED_TABS: { mode: FeedMode; label: string; icon: React.ElementType; description: string }[] = [
  { mode: "recent", label: "Recente", icon: Clock, description: "Últimas publicações" },
  { mode: "hot", label: "Em Alta", icon: Flame, description: "Mais curtidas e comentários" },
  { mode: "unanswered", label: "Sem Resposta", icon: HelpCircle, description: "Precisam de ajuda" },
];

// ——————————————————————
// Template Picker Modal
// ——————————————————————
function TemplatePicker({ onSelect, onDismiss }: {
  onSelect: (t: typeof POST_TEMPLATES[0]) => void;
  onDismiss: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onDismiss()}>
      <DialogContent className="w-[calc(100vw-24px)] sm:w-full sm:max-w-md">
        <DialogHeader>
          <DialogTitle>O que você quer publicar?</DialogTitle>
          <DialogDescription>
            Escolha um template para começar ou comece em branco.
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 flex flex-col gap-3">
          {POST_TEMPLATES.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => onSelect(t)}
                className={cn(
                  "flex items-center gap-4 px-5 py-4 rounded-lg border text-left transition-all hover:border-primary/50 hover:bg-primary/5 active:scale-[0.98] shadow-sm",
                  t.color
                )}
              >
                <div className="w-10 h-10 rounded-full bg-white/50 flex items-center justify-center shadow-inner">
                  <Icon className="w-5 h-5 shrink-0" />
                </div>
                <span className="text-14 font-bold tracking-tight">{t.label}</span>
              </button>
            );
          })}
          
          <button
            onClick={() => onSelect({ id: "blank", icon: Plus, label: "Em branco", color: "", title: "", subtitle: "", body: "", titlePlaceholder: "" })}
            className="flex items-center gap-4 px-5 py-4 rounded-lg border border-border/60 text-left transition-all hover:bg-muted text-muted-foreground font-bold tracking-tight shadow-sm"
          >
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
              <Plus className="w-5 h-5 shrink-0" />
            </div>
            <span className="text-16">Começar do zero</span>
          </button>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onDismiss} className="font-bold text-muted-foreground">
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


// ——————————————————————
// Top Contributors Widget (Dados Reais)
// ——————————————————————
function TopContributorsWidget() {
  const router = useRouter();
  const { data: topUsers, isLoading } = useQuery({
    queryKey: ['top-contributors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_stats')
        .select('user_id, total_points, profiles!inner(name, avatar_url)')
        .order('total_points', { ascending: false })
        .limit(3);
      
      if (error) throw error;
      return (data || []).map((row: any) => {
        const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return {
          userId: row.user_id,
          name: profile?.name || "Membro",
          avatarUrl: profile?.avatar_url,
          points: row.total_points || 0,
        };
      });
    },
    staleTime: 1000 * 60, // 1 minuto
  });

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="bg-card border border-border/40 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-12 font-bold tracking-tight text-muted-foreground/60">Top Afiliados</h3>
        <Trophy className="w-4 h-4 text-amber-500" />
      </div>
      <div className="flex flex-col gap-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-2 animate-pulse">
              <div className="w-12 h-12 bg-muted rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-muted rounded w-2/3" />
                <div className="h-2 bg-muted rounded w-1/3" />
              </div>
            </div>
          ))
        ) : (topUsers || []).length > 0 ? (
          (topUsers || []).map((user: any, i: number) => (
            <div key={user.userId} className="flex items-center gap-4 group cursor-pointer hover:bg-muted/30 p-2 rounded-xl transition-all border border-transparent hover:border-border/40">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center font-bold text-primary border border-primary/20 shadow-inner group-hover:scale-105 transition-transform overflow-hidden">
                {user.avatarUrl ? (
                  <img 
                    src={user.avatarUrl} 
                    alt={user.name} 
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      if (target.parentElement) {
                        const span = document.createElement('span');
                        span.textContent = medals[i] || `#${i + 1}`;
                        target.parentElement.appendChild(span);
                      }
                    }}
                  />
                ) : (
                  <span>{medals[i] || `#${i + 1}`}</span>
                )}
              </div>
              <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                <span className="text-14 font-bold group-hover:text-primary transition-colors leading-none tracking-tight truncate">{user.name}</span>
                <span className="text-11 text-muted-foreground font-bold tracking-tight opacity-60">{user.points} XP</span>
              </div>
            </div>
          ))
        ) : (
          <p className="text-12 text-muted-foreground/50 text-center py-4">Nenhum ranking disponível ainda.</p>
        )}
      </div>
      <Button 
        variant="ghost" 
        onClick={() => router.push('/ranking')}
        className="w-full mt-6 text-11 font-bold tracking-tight text-primary hover:bg-primary/5 h-10 border border-primary/10"
      >
        Ver Ranking Completo
      </Button>
    </div>
  );
}

// ——————————————————————
// Main page content
// ——————————————————————
function ComunidadeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [feedMode, setFeedMode] = useState<FeedMode>("recent");
  const { data: posts, isLoading, error } = usePosts(feedMode);

  // openPostId: abrir painel direto quando vindo da busca global
  const [selectedPostId, setSelectedPostId] = useState<string | null>(
    searchParams.get("openPostId") || null
  );

  const [isComposerOpen, setIsComposerOpen] = useState(
    searchParams.get("openComposer") === "true"
  );
  const [isTemplatePicker, setIsTemplatePicker] = useState(false);

  // Template state para pré-preencher o Composer
  const [composerDefaults, setComposerDefaults] = useState({
    title: searchParams.get("title") || "",
    subtitle: "",
    body: searchParams.get("body") || "",
    courseId: searchParams.get("courseId") || "",
    lessonId: searchParams.get("lessonId") || "",
    courseTitle: searchParams.get("courseTitle") || "",
    lessonTitle: searchParams.get("lessonTitle") || "",
    videoUrl: searchParams.get("videoUrl") || "",
  });

  // Sincroniza composer com parâmetros da URL se mudarem dinamicamente
  useEffect(() => {
    const title = searchParams.get("title");
    const body = searchParams.get("body");
    const courseId = searchParams.get("courseId");
    const lessonId = searchParams.get("lessonId");
    const courseTitle = searchParams.get("courseTitle");
    const lessonTitle = searchParams.get("lessonTitle");
    const videoUrl = searchParams.get("videoUrl");
    const openComposer = searchParams.get("openComposer") === "true";
    const openPostId = searchParams.get("openPostId");
    
    if (openPostId) {
      setSelectedPostId(openPostId);
    }

    if (title || body || openComposer || lessonId) {
      setComposerDefaults(prev => ({
        ...prev,
        title: title || prev.title,
        body: body || prev.body,
        courseId: courseId || prev.courseId,
        lessonId: lessonId || prev.lessonId,
        courseTitle: courseTitle || prev.courseTitle,
        lessonTitle: lessonTitle || prev.lessonTitle,
        videoUrl: videoUrl || prev.videoUrl,
      }));
      if (openComposer) setIsComposerOpen(true);
    }
  }, [searchParams]);

  const handleNewPost = () => setIsTemplatePicker(true);

  const handleTemplateSelect = (t: typeof POST_TEMPLATES[0]) => {
    setComposerDefaults({ 
      title: t.title, 
      subtitle: t.subtitle, 
      body: t.body,
      courseId: "",
      lessonId: "",
      courseTitle: "",
      lessonTitle: "",
      videoUrl: ""
    });
    setIsTemplatePicker(false);
    setIsComposerOpen(true);
  };

  const currentTab = FEED_TABS.find(t => t.mode === feedMode)!;

  return (
    <ProfileModalProvider onOpenPost={setSelectedPostId}>
      <AppContainer className="h-full py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* COLUNA PRINCIPAL (FEED) */}
          <main className="lg:col-span-8 flex flex-col gap-6 min-w-0">
            
            {/* TOP COMPOSER (Input Rápido) */}
            <div 
              role="button"
              tabIndex={0}
              className="bg-card border border-border/40 rounded-2xl p-4 shadow-sm flex items-center gap-4 group cursor-pointer hover:border-primary/30 transition-all focus-visible:ring-2 focus-visible:ring-primary outline-none active:scale-[0.99]" 
              onClick={handleNewPost}
              onKeyDown={(e) => e.key === 'Enter' && handleNewPost()}
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0 bg-muted/30 rounded-lg px-4 sm:px-5 py-2.5 text-13 sm:text-14 font-medium text-muted-foreground group-hover:bg-muted/50 transition-colors truncate">
                No que você está pensando agora?
              </div>
              <Button size="sm" className="hidden sm:inline-flex rounded-lg px-6 font-bold tracking-tight text-13 h-10 shadow-lg shadow-primary/10 text-primary-foreground shrink-0">Publicar</Button>
            </div>

            {/* Top Contributors (Mobile Only) */}
            <div className="lg:hidden">
              <TopContributorsWidget />
            </div>

            {/* Feed Tabs & Filtros */}
            <div className="flex items-center justify-between gap-4 mt-2 w-full max-w-full">
              <div className="flex items-center gap-1.5 p-1.5 bg-muted/20 border border-border/30 rounded-xl w-full sm:w-auto overflow-x-auto custom-scrollbar">
                {FEED_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = feedMode === tab.mode;
                  return (
                    <button
                      key={tab.mode}
                      onClick={() => setFeedMode(tab.mode)}
                      className={cn(
                        "flex-none shrink-0 flex items-center justify-center gap-2 px-4 sm:px-5 py-2 rounded-lg text-12 font-bold tracking-tight transition-all whitespace-nowrap",
                        isActive
                          ? "bg-white text-foreground shadow-sm ring-1 ring-black/5"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                      )}
                    >
                      <Icon className={cn("w-3.5 h-3.5", tab.mode === "hot" && "text-orange-500", tab.mode === "unanswered" && "text-amber-500")} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feed description */}
            {feedMode !== "recent" && (
              <p className="text-11 font-bold tracking-tight text-muted-foreground/60 ml-1">
                {feedMode === "hot" && "🔥 Em Alta (Últimas 48h)"}
                {feedMode === "unanswered" && "🙋 Aguardando sua ajuda"}
              </p>
            )}

            {/* Feed Area */}
            <div className="flex flex-col gap-4 w-full pb-20">
              {error ? (
                <div className="flex flex-col items-center justify-center p-12 bg-destructive/5 border border-destructive/10 rounded-2xl text-center">
                  <h3 className="text-18 font-bold text-destructive mb-1">Erro de conexão</h3>
                  <p className="text-14 text-destructive/70">Não conseguimos sintonizar o feed.</p>
                </div>
              ) : isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-4 p-6 bg-card border border-border/20 rounded-2xl shadow-sm animate-pulse">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-muted rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-muted rounded w-1/4" />
                        <div className="h-2 bg-muted rounded w-1/6" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-full" />
                    </div>
                  </div>
                ))
              ) : (posts || []).length > 0 ? (
                (posts || []).map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onClick={() => setSelectedPostId(post.id)}
                  />
                ))
              ) : (
                <div className="flex flex-col items-center justify-center p-16 bg-card border border-border/40 rounded-2xl text-center shadow-sm">
                  <div className="w-20 h-20 bg-primary/5 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                    <MessageSquarePlus className="w-10 h-10 text-primary/40" />
                  </div>
                  <h3 className="text-20 font-bold tracking-tight text-foreground mb-1">Silêncio no Feed...</h3>
                  <p className="text-14 font-medium text-muted-foreground max-w-xs mx-auto mb-8">
                    Seja a primeira voz! Compartilhe um insight ou tire uma dúvida agora.
                  </p>
                  <Button onClick={handleNewPost} className="font-bold tracking-tight px-8 rounded-lg h-12 shadow-lg shadow-primary/10 text-primary-foreground">Iniciar conversa</Button>
                </div>
              )}
            </div>
          </main>

          {/* COLUNA LATERAL (WIDGETS) */}
          <aside className="lg:col-span-4 hidden lg:flex flex-col gap-6 sticky top-8">
            
            {/* Widget: Top Contribuidores (dados reais) */}
            <TopContributorsWidget />

            {/* Widget: Links Rápidos */}
            <div className="bg-card border border-border/40 rounded-2xl p-6 shadow-sm">
              <h3 className="text-12 font-bold tracking-tight text-muted-foreground/60 mb-5">Links Úteis</h3>
              <div className="flex flex-col gap-2">
                <button onClick={() => router.push('/cursos')} className="flex items-center gap-3 p-3 rounded-xl text-left hover:bg-muted/30 transition-all border border-transparent hover:border-border/40">
                  <span className="text-14 font-bold tracking-tight text-foreground/80">📚 Ver Cursos</span>
                </button>
                <button onClick={() => router.push('/ranking')} className="flex items-center gap-3 p-3 rounded-xl text-left hover:bg-muted/30 transition-all border border-transparent hover:border-border/40">
                  <span className="text-14 font-bold tracking-tight text-foreground/80">🏆 Ver Ranking</span>
                </button>
                <button onClick={() => router.push('/configuracoes')} className="flex items-center gap-3 p-3 rounded-xl text-left hover:bg-muted/30 transition-all border border-transparent hover:border-border/40">
                  <span className="text-14 font-bold tracking-tight text-foreground/80">⚙️ Configurações</span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* Mobile FAB */}
        <button
          onClick={handleNewPost}
          className="md:hidden fixed bottom-6 right-6 z-30 flex items-center gap-3 px-6 py-4 bg-primary text-primary-foreground font-bold tracking-tight text-12 rounded-xl shadow-2xl hover:bg-primary/90 active:scale-95 transition-all shadow-primary/20"
          aria-label="Nova publicação"
        >
          <Plus className="w-5 h-5" />
          <span>Publicar</span>
        </button>
        {/* Template Picker */}
        {isTemplatePicker && (
          <TemplatePicker
            onSelect={handleTemplateSelect}
            onDismiss={() => setIsTemplatePicker(false)}
          />
        )}

        <PostComposer
          isOpen={isComposerOpen}
          onClose={() => setIsComposerOpen(false)}
          onBack={() => {
            setIsComposerOpen(false);
            setIsTemplatePicker(true);
          }}
          defaultTitle={composerDefaults.title}
          defaultSubtitle={composerDefaults.subtitle}
          defaultBody={composerDefaults.body}
          courseId={composerDefaults.courseId}
          lessonId={composerDefaults.lessonId}
          courseTitle={composerDefaults.courseTitle}
          lessonTitle={composerDefaults.lessonTitle}
          videoUrl={composerDefaults.videoUrl}
        />

        <PostDetailPanel
          postId={selectedPostId}
          onClose={() => {
            setSelectedPostId(null);
            // Limpa o parâmetro da URL ao fechar para permitir reabrir via notificação
            const params = new URLSearchParams(searchParams.toString());
            params.delete("openPostId");
            router.replace(`/comunidade${params.toString() ? `?${params.toString()}` : ""}`, { scroll: false });
          }}
        />
      </AppContainer>
    </ProfileModalProvider>
  );
}

export default function ComunidadePage() {
  return (
    <Suspense fallback={<div className="p-2xl text-muted-foreground">Carregando comunidade...</div>}>
      <ComunidadeContent />
    </Suspense>
  );
}
