import { supabase } from "@/lib/supabase/client";

export interface RankingMember {
  id: string;
  name: string;
  avatarUrl?: string;
  points: number;
}

export type RankingPeriod = '7d' | '30d' | 'total';

export const getRanking = async (period: RankingPeriod): Promise<RankingMember[]> => {
  const columnMap = {
    '7d': 'weekly_points',
    '30d': 'monthly_points',
    'total': 'total_points'
  };

  const { data, error } = await supabase
    .from('user_stats')
    .select(`
      user_id,
      ${columnMap[period]},
      profiles:user_id (name, avatar_url)
    `)
    .order(columnMap[period], { ascending: false })
    .limit(10);

  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((row: any) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.user_id,
      name: profile?.name || "Membro",
      avatarUrl: profile?.avatar_url,
      points: row[columnMap[period]] || 0
    };
  });
};
