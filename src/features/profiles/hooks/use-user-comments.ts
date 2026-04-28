import { useQuery } from '@tanstack/react-query';
import { getUserComments } from '../api/get-user-comments';

export const useUserComments = (userId: string) => {
  return useQuery({
    queryKey: ['user-comments', userId],
    queryFn: () => getUserComments(userId),
    enabled: !!userId,
  });
};
