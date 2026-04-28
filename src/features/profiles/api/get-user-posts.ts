import { supabase } from "@/lib/supabase/client";
import { PostSummary } from "@/features/posts/types";

interface GetUserPostsOptions {
  limit?: number;
  cursor?: string; // ISO timestamp cursor for future keyset pagination
}

export const getUserPosts = async (
  userId: string,
  options: GetUserPostsOptions = {}
): Promise<PostSummary[]> => {
  const { limit = 20, cursor } = options;

  let query = supabase
    .from('posts')
    .select(`
      id, title, subtitle, author_name, author_id, created_at,
      profiles:author_id (name, avatar_url),
      comments:comments(count)
    `)
    .eq('author_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  // Cursor-based pagination: fetch posts older than the cursor
  if (cursor) {
    query = query.lt('created_at', cursor);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((post: any) => {
    const profile = Array.isArray(post.profiles) ? post.profiles[0] : post.profiles;
    
    return {
      id: post.id,
      title: post.title,
      subtitle: post.subtitle,
      author: {
        id: post.author_id,
        name: profile?.name || post.author_name || "Anônimo",
        avatarUrl: profile?.avatar_url,
      },
      createdAt: post.created_at,
      commentCount: post.comments?.[0]?.count || 0,
      likesCount: 0,
      isLiked: false,
    };
  });
};
