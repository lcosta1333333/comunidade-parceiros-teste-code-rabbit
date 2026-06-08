export async function deletePost(postId: string, imageUrl?: string): Promise<void> {
  const url = new URL(`/api/posts/${postId}`, typeof window !== "undefined" ? window.location.origin : "http://localhost:3005");
  if (imageUrl) url.searchParams.set("imageUrl", imageUrl);

  const res = await fetch(url.toString(), {
    method: "DELETE",
  });

  if (!res.ok) {
    throw new Error(await res.text() || "Erro ao excluir post");
  }
}
