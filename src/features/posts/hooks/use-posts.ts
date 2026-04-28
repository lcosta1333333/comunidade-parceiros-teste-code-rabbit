import { useQuery } from "@tanstack/react-query";
import { getPosts, FeedMode } from "../api/get-posts";
import { useAuth } from "@/providers/auth-provider";

export const usePosts = (mode: FeedMode = "recent") => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['posts', user?.id, mode],
    queryFn: () => getPosts(user?.id, mode),
    staleTime: 1000 * 60 * 2, // 2 min cache
  });
};
