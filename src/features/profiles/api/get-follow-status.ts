import { supabase } from "@/lib/supabase/client";

export const getFollowStatus = async (
  currentUserId: string,
  targetUserId: string
): Promise<boolean> => {
  const { data, error } = await supabase
    .from('follows')
    .select('id')
    .eq('follower_id', currentUserId)
    .eq('following_id', targetUserId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return !!data;
};
