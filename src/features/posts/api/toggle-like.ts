import { supabase } from "@/lib/supabase/client";

export const toggleLike = async (postId: string, userId: string) => {
  if (typeof window !== 'undefined') alert("🚀 DEBUG CURTIDA ATIVADO! Versão 2.0");
  console.log("🚀 [DEBUG CURTIDA] Iniciando toggleLike para post:", postId);
  
  // 1. Get post author to notify
  const { data: post } = await supabase
    .from('posts')
    .select('author_id')
    .eq('id', postId)
    .maybeSingle();

  // 2. Check if already liked
  const { data: existingLike } = await supabase
    .from('likes')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();

  console.log("📊 [DEBUG CURTIDA] Resultado da busca:", { existingLike });

  if (existingLike) {
    // 3. Unlike
    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('id', existingLike.id);
    
    if (error) throw error;
    
    // Delete corresponding notification
    await supabase
      .from('notifications')
      .delete()
      .eq('type', 'like')
      .eq('user_id', post?.author_id)
      .eq('actor_id', userId)
      .eq('link', `/feed?post=${postId}`);

    return { liked: false };
  } else {
    // 4. Like
    const { error } = await supabase
      .from('likes')
      .insert({
        post_id: postId,
        user_id: userId
      });
    
    if (error) throw error;

    // 5. Create notification (only if not liking own post)
    if (post?.author_id && post.author_id !== userId) {
      await supabase
        .from('notifications')
        .insert({
          user_id: post.author_id,
          actor_id: userId,
          type: 'like',
          link: `/feed?post=${postId}`,
          content: { post_id: postId }
        });
    }

    return { liked: true };
  }
};
