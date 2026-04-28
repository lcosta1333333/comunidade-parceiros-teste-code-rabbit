import { useQuery } from '@tanstack/react-query';
import { getUserPosts } from '../api/get-user-posts';

export const useUserPosts = (userId: string) => {
  return useQuery({
    queryKey: ['user-posts', userId],
    queryFn: () => getUserPosts(userId),
    enabled: !!userId,
  });
};
