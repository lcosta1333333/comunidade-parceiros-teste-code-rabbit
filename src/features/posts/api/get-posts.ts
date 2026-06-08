import { PostSummary } from "@/features/posts/types";

export type FeedMode = "recent" | "hot" | "unanswered";

export const getPosts = async (userId?: string, mode: FeedMode = "recent"): Promise<PostSummary[]> => {
  const url = new URL("/api/posts", typeof window !== "undefined" ? window.location.origin : "http://localhost:3005");
  if (userId) url.searchParams.set("userId", userId);
  url.searchParams.set("mode", mode);

  const res = await fetch(url.toString(), {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(await res.text() || "Erro ao buscar posts");
  }

  return res.json();
};
