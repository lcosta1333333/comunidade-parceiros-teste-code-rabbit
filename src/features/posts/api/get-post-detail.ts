import { PostDetail } from "@/features/posts/types";

export const getPostDetail = async (postId: string, userId?: string): Promise<PostDetail> => {
  const url = new URL(`/api/posts/${postId}`, typeof window !== "undefined" ? window.location.origin : "http://localhost:3005");
  if (userId) url.searchParams.set("userId", userId);

  const res = await fetch(url.toString(), {
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    if (text === "POST_NOT_FOUND") {
      throw new Error("POST_NOT_FOUND");
    }
    throw new Error(text || "Erro ao buscar detalhes do post");
  }

  return res.json();
};
