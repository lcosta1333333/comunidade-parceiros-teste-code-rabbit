import { Profile } from "@/features/profiles/types";

export const getProfile = async (id: string): Promise<Profile | null> => {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queryName: "getProfile",
      args: [id],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const data = await res.json();
  if (!data) return null;

  return {
    id: data.id,
    name: data.name,
    avatarUrl: data.avatar_url,
    createdAt: data.created_at,
  };
};
