import { useQuery } from "@tanstack/react-query";
import { getPostDetail } from "../api/get-post-detail";
import { useAuth } from "@/providers/auth-provider";

export const usePostDetail = (postId: string | null) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['post', postId, user?.id],
    queryFn: () => getPostDetail(postId!, user?.id),
    enabled: !!postId,
  });
};
