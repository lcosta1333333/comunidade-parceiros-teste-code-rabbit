import { supabase } from "@/lib/supabase/client";

export const followUser = async (followingId: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado");

  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: user.id, following_id: followingId });

  // Ignore duplicate follow (idempotent)
  if (error && error.code !== '23505') {
    throw new Error(error.message);
  }
};
