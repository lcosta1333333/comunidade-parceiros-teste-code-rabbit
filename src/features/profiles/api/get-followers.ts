import { Profile } from "@/features/profiles/types";

export const getFollowers = async (userId: string): Promise<Profile[]> => {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queryName: "getFollowers",
      args: [userId],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const data = await res.json();
  return (data || []).map((r: any) => ({
    id: r.id,
    name: r.name,
    avatarUrl: r.avatarUrl,
    createdAt: r.createdAt,
  }));
};
