import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPost } from "../api/create-post";

export const useCreatePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPost,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["home", "popular-posts"] });
    },
  });
};
