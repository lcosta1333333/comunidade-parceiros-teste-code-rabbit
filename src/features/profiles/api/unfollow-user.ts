import { supabase } from "@/lib/supabase/client";
import { auth } from "@/auth";

export const unfollowUser = async (followingId: string): Promise<void> => {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  const user = session.user;

  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', user.id)
    .eq('following_id', followingId);

  if (error) throw new Error(error.message);
};
