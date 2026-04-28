// hooks/useToggleProgress.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { coursesApi } from '../api';

interface ToggleProps {
  userId: string;
  lessonId: string;
  completed: boolean;
}

export function useToggleProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, lessonId, completed }: ToggleProps) => 
      coursesApi.toggleLessonProgress(userId, lessonId, completed),
    onSuccess: (_, variables) => {
      // Invalida o progresso do usuário para que os componentes atualizem
      queryClient.invalidateQueries({ queryKey: ['progress', variables.userId] });
    },
  });
}
