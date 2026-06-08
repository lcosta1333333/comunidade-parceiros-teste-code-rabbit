import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Notification {
  id: string;
  user_id: string;
  type:
    | 'comment'
    | 'reply'
    | 'mention'
    | 'like'
    | 'post_fixed'
    | 'mission_approved'
    | 'mission_rejected'
    | 'post_liked'
    | 'post_commented'
    | 'new_follower'
    | 'new_campaign'
    | 'rank_up';
  actor_id: string | null;
  actor?: {
    name: string;
    avatar_url: string | null;
  } | null;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export function useNotifications(userId?: string) {
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: async () => {
      const res = await fetch("/api/db-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryName: "getNotifications" })
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      return res.json() as Promise<Notification[]>;
    },
    enabled: !!userId,
    staleTime: 1000 * 10,
    refetchInterval: 30000, // Polling a cada 30 segundos para novas notificações
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const markAsRead = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await fetch("/api/db-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryName: "markNotificationAsRead", args: [notificationId] })
      });
      if (!res.ok) throw new Error(await res.text());
    },
    onMutate: async (notificationId: string) => {
      await queryClient.cancelQueries({ queryKey: ["notifications", userId] });

      const previousNotifications = queryClient.getQueryData<Notification[]>(["notifications", userId]);

      queryClient.setQueryData<Notification[]>(["notifications", userId], (old = []) =>
        old.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );

      return { previousNotifications };
    },
    onError: (_, __, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(["notifications", userId], context.previousNotifications);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/db-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queryName: "markAllNotificationsAsRead" })
      });
      if (!res.ok) throw new Error(await res.text());
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["notifications", userId] });

      const previousNotifications = queryClient.getQueryData<Notification[]>(["notifications", userId]);

      queryClient.setQueryData<Notification[]>(["notifications", userId], (old = []) =>
        old.map(n => ({ ...n, is_read: true }))
      );

      return { previousNotifications };
    },
    onError: (_, __, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(["notifications", userId], context.previousNotifications);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
    },
  });

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead
  };
}
