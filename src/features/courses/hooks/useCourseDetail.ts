// hooks/useCourseDetail.ts
import { useQuery } from '@tanstack/react-query';
import { coursesApi } from '../api';

export function useCourseDetail(courseId: string) {
  return useQuery({
    queryKey: ['course', courseId],
    queryFn: () => coursesApi.getCourseDetail(courseId),
    enabled: !!courseId,
  });
}
