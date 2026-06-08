interface CreateCommentInput {
  postId: string;
  body: string;
  authorId?: string;
  parentId?: string;
}

export const createComment = async ({ postId, body, parentId }: CreateCommentInput) => {
  const trimmedBody = body.trim();

  if (trimmedBody.length < 3) {
    throw new Error("O comentário deve ter pelo menos 3 caracteres.");
  }

  const res = await fetch(`/api/posts/${postId}/comments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ body: trimmedBody, parentId }),
  });

  if (!res.ok) {
    throw new Error(await res.text() || "Erro ao criar comentário");
  }

  return res.json();
};
