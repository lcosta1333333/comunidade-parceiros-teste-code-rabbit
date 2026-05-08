import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toggleLike } from "../api/toggle-like-v2";
import { useAuth } from "@/providers/auth-provider";
import { toast } from "sonner";

export function useToggleLike(postId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      return toggleLike(postId, user.id);
    },
    onMutate: async () => {
      // Cancela queries para não sobrescrever o otimismo
      await queryClient.cancelQueries({ queryKey: ["home", "popular-posts"] });
      await queryClient.cancelQueries({ queryKey: ["posts"] });

      // Otimismo para a Home
      queryClient.setQueriesData({ queryKey: ["home", "popular-posts"] }, (old: any) => {
        if (!Array.isArray(old)) return old;
        return old.map((p: any) => p.id === postId ? {
          ...p,
          isLiked: !p.isLiked,
          likesCount: p.isLiked ? (p.likesCount || 0) - 1 : (p.likesCount || 0) + 1
        } : p);
      });

      // Otimismo para o Feed Geral
      queryClient.setQueriesData({ queryKey: ["posts"] }, (old: any) => {
        if (!Array.isArray(old)) return old;
        return old.map((p: any) => p.id === postId ? {
          ...p,
          isLiked: !p.isLiked,
          likesCount: p.isLiked ? (p.likesCount || 0) - 1 : (p.likesCount || 0) + 1
        } : p);
      });
    },
    onError: (err) => {
      console.error("Erro ao curtir:", err);
      toast.error("Não foi possível registrar sua curtida.");
      queryClient.invalidateQueries({ queryKey: ["home", "popular-posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["home", "popular-posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    }
  });
}
