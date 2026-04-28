import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFollowStatus } from '../api/get-follow-status';
import { followUser } from '../api/follow-user';
import { unfollowUser } from '../api/unfollow-user';
import { getFollowers } from '../api/get-followers';
import { getFollowing } from '../api/get-following';

// ——— Query: Follow Status ———
export const useFollowStatus = (currentUserId: string | undefined, targetUserId: string) => {
  return useQuery({
    queryKey: ['follow-status', targetUserId],
    queryFn: () => getFollowStatus(currentUserId!, targetUserId),
    enabled: !!currentUserId && !!targetUserId && currentUserId !== targetUserId,
  });
};

// ——— Query: Followers ———
export const useFollowers = (userId: string) => {
  return useQuery({
    queryKey: ['followers', userId],
    queryFn: () => getFollowers(userId),
    enabled: !!userId,
  });
};

// ——— Query: Following ———
export const useFollowing = (userId: string) => {
  return useQuery({
    queryKey: ['following', userId],
    queryFn: () => getFollowing(userId),
    enabled: !!userId,
  });
};

// ——— Mutation: Follow ———
export const useFollowUser = (targetUserId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => followUser(targetUserId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-status', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['followers', targetUserId] });
    },
  });
};

// ——— Mutation: Unfollow ———
export const useUnfollowUser = (targetUserId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unfollowUser(targetUserId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-status', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['followers', targetUserId] });
    },
  });
};
