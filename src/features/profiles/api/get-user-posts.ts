import { PostSummary } from "@/features/posts/types";

interface GetUserPostsOptions {
  limit?: number;
  cursor?: string;
}

export const getUserPosts = async (
  userId: string,
  options: GetUserPostsOptions = {}
): Promise<PostSummary[]> => {
  const { limit = 20, cursor } = options;

  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queryName: "getUserPosts",
      args: [userId, limit, cursor],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  return res.json();
};
