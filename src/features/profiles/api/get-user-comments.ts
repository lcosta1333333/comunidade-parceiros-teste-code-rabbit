import { supabase } from "@/lib/supabase/client";

export interface UserComment {
  id: string;
  body: string;
  createdAt: string;
  postId: string;
  postTitle: string;
}

export const getUserComments = async (userId: string): Promise<UserComment[]> => {
  const { data, error } = await supabase
    .from('comments')
    .select(`
      id, body, created_at, post_id,
      posts:post_id (title)
    `)
    .eq('author_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) throw new Error(error.message);

  return (data || []).map((c: any) => ({
    id: c.id,
    body: c.body,
    createdAt: c.created_at,
    postId: c.post_id,
    postTitle: c.posts?.title || 'Post sem título',
  }));
};
