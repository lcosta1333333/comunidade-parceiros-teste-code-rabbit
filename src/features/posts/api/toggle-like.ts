import { supabase } from "@/lib/supabase/client";

export const toggleLike = async (postId: string, userId: string) => {
  // 1. Check if already liked
  const { data: existingLike } = await supabase
    .from('likes')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .single();

  if (existingLike) {
    // 2. Unlike
    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('id', existingLike.id);
    
    if (error) throw error;
    return { liked: false };
  } else {
    // 3. Like
    const { error } = await supabase
      .from('likes')
      .insert({
        post_id: postId,
        user_id: userId
      });
    
    if (error) throw error;
    return { liked: true };
  }
};
