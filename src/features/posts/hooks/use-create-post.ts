import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPost } from "../api/create-post";

export const useCreatePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPost,
    onSuccess: () => {
      // Invalida a query de posts para recarregar o feed com o novo post
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });
};
