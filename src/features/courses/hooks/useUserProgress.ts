// hooks/useUserProgress.ts
import { useQuery } from '@tanstack/react-query';
import { coursesApi } from '../api';

export function useUserProgress(userId?: string) {
  return useQuery({
    queryKey: ['progress', userId],
    queryFn: () => coursesApi.getUserProgress(userId!),
    enabled: !!userId,
  });
}
