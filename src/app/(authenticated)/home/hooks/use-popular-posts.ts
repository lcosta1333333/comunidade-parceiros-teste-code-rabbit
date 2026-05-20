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
  isLatestFallback?: boolean;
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

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      // Buscar posts dos últimos 7 dias (posts elegíveis para destaque)
      const { data: sevenDaysPosts, error: sevenDaysError } = await supabase
        .from("posts")
        .select(`
          id, title, author_id, author_name, created_at,
          is_published, deleted_at, archived_at,
          profiles:author_id (name, avatar_url),
          comments:comments(count),
          likesCount:likes(count),
          shares:shares(count)
        `)
        .eq("is_published", true)
        .is("deleted_at", null)
        .is("archived_at", null)
        .gte("created_at", sevenDaysAgo.toISOString())
        .order("created_at", { ascending: false })
        .limit(20);

      if (sevenDaysError) {
        console.error("❌ usePopularPosts error:", sevenDaysError);
        throw sevenDaysError;
      }

      const mapped = (sevenDaysPosts || []).map((post: any) => {
        const profile = Array.isArray(post.profiles) ? post.profiles[0] : post.profiles;
        const commentCount = post.comments?.[0]?.count || 0;
        const likesCount = post.likesCount?.[0]?.count || 0;
        const sharesCount = post.shares?.[0]?.count || 0;

        const engagementScore = likesCount + (commentCount * 1.5) + (sharesCount * 2);

        const postDate = new Date(post.created_at);
        const now = new Date();
        const hoursSinceCreation = (now.getTime() - postDate.getTime()) / (1000 * 60 * 60);
        const isRecent = hoursSinceCreation <= 24;

        const adjustedScore = isRecent ? engagementScore * 1.1 : engagementScore;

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
          isLiked: false,
          shares: sharesCount,
          _engagement: adjustedScore,
        };
      });

      // Se houver posts elegíveis, retornar ordenados por engagement
      const sorted = mapped.sort((a: any, b: any) => b._engagement - a._engagement);

      if (sorted.length > 0) {
        console.log("✅ usePopularPosts: returning", Math.min(sorted.length, limit), "highlight posts");
        return sorted
          .slice(0, limit)
          .map(({ _engagement, ...post }: any) => post);
      }

      // Se nenhum post elegível, buscar os 3 últimos posts publicados
      console.log("⚠️ usePopularPosts: No highlights available, fetching latest posts instead");
      const { data: latestPosts, error: latestError } = await supabase
        .from("posts")
        .select(`
          id, title, author_id, author_name, created_at,
          is_published, deleted_at, archived_at,
          profiles:author_id (name, avatar_url),
          comments:comments(count),
          likesCount:likes(count),
          shares:shares(count)
        `)
        .eq("is_published", true)
        .is("deleted_at", null)
        .is("archived_at", null)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (latestError) {
        console.error("❌ usePopularPosts latest posts error:", latestError);
        throw latestError;
      }

      const mappedLatest = (latestPosts || []).map((post: any) => {
        const profile = Array.isArray(post.profiles) ? post.profiles[0] : post.profiles;
        const commentCount = post.comments?.[0]?.count || 0;
        const likesCount = post.likesCount?.[0]?.count || 0;
        const sharesCount = post.shares?.[0]?.count || 0;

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
          isLiked: false,
          shares: sharesCount,
          isLatestFallback: true,
        };
      });

      console.log("✅ usePopularPosts: returning", mappedLatest.length, "latest posts (fallback)");
      return mappedLatest;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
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
