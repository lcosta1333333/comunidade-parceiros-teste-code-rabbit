import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";

export interface HighlightPost {
  id: string;
  author: string;
  title: string;
  avatar: string | undefined;
  time: string;
  comments: number;
  likes: number;
  shares: number;
}

/**
 * Busca os posts mais populares (com mais likes + comentários) dos últimos 7 dias.
 * Retorna no formato esperado pelo CommunityHighlightsSection.
 */
export function usePopularPosts(limit = 3) {
  return useQuery({
    queryKey: ["home", "popular-posts", limit],
    queryFn: async (): Promise<HighlightPost[]> => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from("posts")
        .select(`
          id, title, author_id, author_name, created_at,
          profiles:author_id (name, avatar_url),
          comments:comments(count),
          likesCount:likes(count),
          userLike:likes!left(id)
        `)
        .eq("userLike.user_id", user?.id)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;

      // Mapear e ordenar por engajamento (likes + comments)
      const mapped = (data || []).map((post: any) => {
        const profile = Array.isArray(post.profiles) ? post.profiles[0] : post.profiles;
        const commentCount = post.comments?.[0]?.count || 0;
        const likesCount = post.likesCount?.[0]?.count || 0;
        const isLiked = !!post.userLike?.[0];

        return {
          id: post.id,
          author: profile?.name || post.author_name || "Anônimo",
          author_id: post.author_id,
          title: post.title,
          avatar: profile?.avatar_url || undefined,
          time: formatRelativeTime(post.created_at),
          comments: commentCount,
          likes: likesCount,
          likesCount: likesCount,
          isLiked: isLiked,
          shares: 0,
          _engagement: commentCount + likesCount,
        };
      });

      // Ordenar por engajamento e retornar top N
      return mapped
        .sort((a, b) => b._engagement - a._engagement)
        .slice(0, limit)
        .map(({ _engagement, ...post }) => post);
    },
    staleTime: 1000 * 60 * 2,
  });
}

function formatRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMin < 1) return "Agora";
  if (diffMin < 60) return `Há ${diffMin}min`;
  if (diffHours < 24) return `Há ${diffHours}h`;
  if (diffDays === 1) return "Ontem";
  if (diffDays < 7) return `Há ${diffDays}d`;
  return date.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}
