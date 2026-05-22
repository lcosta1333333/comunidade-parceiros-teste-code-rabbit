import { supabase } from "@/lib/supabase/client";
import { auth } from "@/auth";

export const followUser = async (followingId: string): Promise<void> => {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  const user = session.user;

  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: user.id, following_id: followingId });

  // Ignore duplicate follow (idempotent)
  if (error && error.code !== '23505') {
    throw new Error(error.message);
  }
};
