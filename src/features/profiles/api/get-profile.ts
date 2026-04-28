import { supabase } from "@/lib/supabase/client";
import { Profile } from "@/features/profiles/types";

export const getProfile = async (id: string): Promise<Profile | null> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, avatar_url, created_at')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Profile not found
    }
    throw new Error(error.message);
  }

  return {
    id: data.id,
    name: data.name,
    avatarUrl: data.avatar_url,
    createdAt: data.created_at,
  };
};
