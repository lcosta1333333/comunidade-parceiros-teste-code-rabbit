import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useEffect } from "react";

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
      const { data, error } = await supabase
        .from("notifications")
        .select(`
          *,
          actor:actor_id (name, avatar_url)
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) {
        console.warn("Notifications: Table not found or access denied. Returning empty state.", error.message);
        return [] as Notification[];
      }
      return (data || []) as Notification[];
    },
    enabled: !!userId,
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const markAsRead = useMutation({
    mutationFn: async (notificationId: string) => {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);
    },
    onMutate: async (notificationId: string) => {
      // Cancel outgoing refetch queries
      await queryClient.cancelQueries({ queryKey: ["notifications", userId] });

      // Snapshot the previous value
      const previousNotifications = queryClient.getQueryData<Notification[]>(["notifications", userId]);

      // Optimistically update the cache
      queryClient.setQueryData<Notification[]>(["notifications", userId], (old = []) =>
        old.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );

      return { previousNotifications };
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.previousNotifications) {
        queryClient.setQueryData(["notifications", userId], context.previousNotifications);
      }
    },
    onSettled: () => {
      // Always invalidate and refetch on settled (success or error)
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      await supabase.rpc('mark_all_notifications_as_read', { target_user_id: userId });
    },
    onMutate: async () => {
      // Cancel outgoing refetch queries
      await queryClient.cancelQueries({ queryKey: ["notifications", userId] });

      // Snapshot the previous value
      const previousNotifications = queryClient.getQueryData<Notification[]>(["notifications", userId]);

      // Optimistically update all notifications to is_read = true
      queryClient.setQueryData<Notification[]>(["notifications", userId], (old = []) =>
        old.map(n => ({ ...n, is_read: true }))
      );

      return { previousNotifications };
    },
    onError: (_, __, context) => {
      // Rollback on error
      if (context?.previousNotifications) {
        queryClient.setQueryData(["notifications", userId], context.previousNotifications);
      }
    },
    onSettled: () => {
      // Always invalidate and refetch on settled
      queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
    },
  });

  // Realtime subscription
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead
  };
}
