import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createComment } from "../api/create-comment";

export const useCreateComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createComment,
    onSuccess: (_, variables) => {
      // Invalida a query de posts para recarregar com o novo comentário
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      // Invalida a query de detalhe do post
      queryClient.invalidateQueries({ queryKey: ["post", variables.postId] });
    },
  });
};
