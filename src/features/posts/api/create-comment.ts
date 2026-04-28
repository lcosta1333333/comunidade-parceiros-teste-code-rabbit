import { supabase } from "@/lib/supabase/client";

interface CreateCommentInput {
  postId: string;
  body: string;
  authorId?: string;
  parentId?: string;
}

export const createComment = async ({ postId, body, authorId, parentId }: CreateCommentInput) => {
  const trimmedBody = body.trim();

  if (trimmedBody.length < 3) { // Reduzi para 3 para respostas rápidas de engajamento
    throw new Error("O comentário deve ter pelo menos 3 caracteres.");
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      body: trimmedBody,
      author_id: authorId,
      parent_id: parentId,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};
