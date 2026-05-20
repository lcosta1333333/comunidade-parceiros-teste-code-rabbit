import { supabase } from "@/lib/supabase/client";
import { PostSummary } from "@/features/posts/types";

export type FeedMode = "recent" | "hot" | "unanswered";

export const getPosts = async (userId?: string, mode: FeedMode = "recent"): Promise<PostSummary[]> => {
  let query = supabase
    .from('posts')
    .select(`
      id, title, subtitle, author_id, author_name, created_at, image_url,
      course_id, lesson_id, course_title, lesson_title, video_url,
      profiles:author_id (name, avatar_url),
      comments:comments(count),
      likes:likes(count)
    `);

  if (mode === "unanswered") {
    // Posts sem comentários, recentes primeiro
    query = query
      .order('created_at', { ascending: false })
      .limit(20);
  } else {
    // recent e hot ambos ordenam por data — hot vai ser re-ordenado no client por score
    query = query
      .order('created_at', { ascending: false })
      .limit(mode === "hot" ? 50 : 20); // hot precisa de mais dados para ranquear
  }

  // Timeout de 10s para não travar o feed em skeleton infinito
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error("Timeout ao buscar posts")), 10000)
  );

  const { data, error } = await Promise.race([
    query,
    timeoutPromise
  ]) as any;

  if (error) {
    throw new Error(error.message);
  }

  // Buscar os likes do usuário atual para marcar isLiked corretamente
  let userLikedPostIds = new Set<string>();
  if (userId) {
    const { data: userLikes } = await supabase
      .from('likes')
      .select('post_id')
      .eq('user_id', userId);
    
    userLikedPostIds = new Set((userLikes || []).map((l: any) => l.post_id));
  }

  const mapped = (data || []).map((post: any) => {
    const profile = Array.isArray(post.profiles) ? post.profiles[0] : post.profiles;
    const commentCount = post.comments?.[0]?.count || 0;
    const likesCount = post.likes?.[0]?.count || 0;

    return {
      id: post.id,
      title: post.title,
      subtitle: post.subtitle,
      imageUrl: post.image_url,
      author: {
        id: post.author_id,
        name: profile?.name || post.author_name || "Anônimo",
        avatarUrl: profile?.avatar_url,
      },
      createdAt: post.created_at,
      commentCount,
      likesCount,
      isLiked: userLikedPostIds.has(post.id),
      courseId: post.course_id,
      lessonId: post.lesson_id,
      courseTitle: post.course_title,
      lessonTitle: post.lesson_title,
      videoUrl: post.video_url,
    };
  });

  if (mode === "unanswered") {
    return mapped.filter((p: typeof mapped[0]) => p.commentCount === 0);
  }

  if (mode === "hot") {
    // Score: likes * 2 + comentários * 3, com decaimento por idade
    const now = Date.now();
    type Post = typeof mapped[0];
    return mapped
      .map((p: Post) => {
        const ageHours = (now - new Date(p.createdAt).getTime()) / 3600000;
        const score = (p.likesCount * 2 + p.commentCount * 3) / Math.pow(ageHours + 2, 1.2);
        return { ...p, _score: score };
      })
      .sort((a: any, b: any) => b._score - a._score)
      .slice(0, 20)
      .map(({ _score, ...p }: any) => p);
  }

  return mapped;
};
