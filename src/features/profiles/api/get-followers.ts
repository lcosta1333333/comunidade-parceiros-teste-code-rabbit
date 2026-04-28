import { supabase } from "@/lib/supabase/client";
import { Profile } from "@/features/profiles/types";

export const getFollowers = async (userId: string): Promise<Profile[]> => {
  const { data, error } = await supabase
    .from('follows')
    .select('profiles:follower_id (id, name, avatar_url, created_at)')
    .eq('following_id', userId);

  if (error) throw new Error(error.message);

  return (data || []).map((row: any) => {
    const p = row.profiles;
    return { id: p.id, name: p.name, avatarUrl: p.avatar_url, createdAt: p.created_at };
  });
};
