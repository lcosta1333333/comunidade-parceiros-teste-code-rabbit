export const toggleLike = async (postId: string, _userId: string) => {
  const res = await fetch(`/api/posts/${postId}/like`, {
    method: "POST",
  });

  if (!res.ok) {
    throw new Error(await res.text() || "Erro ao curtir publicação");
  }

  return res.json();
};
