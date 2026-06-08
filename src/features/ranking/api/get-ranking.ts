export interface RankingMember {
  id: string;
  name: string;
  avatarUrl?: string;
  points: number;
}

export type RankingPeriod = '7d' | '30d' | 'total';

export const getRanking = async (period: RankingPeriod): Promise<RankingMember[]> => {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queryName: "getRanking",
      args: [period],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text() || "Erro ao buscar ranking");
  }

  return res.json();
};
