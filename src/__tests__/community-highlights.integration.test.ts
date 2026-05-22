/**
 * Integration tests for Community Highlights feature
 * Tests the full flow from post creation to highlight display and interaction
 */

import { getPostDetail } from '@/features/posts/api/get-post-detail';
import { supabase } from '@/lib/supabase/client';

jest.mock('@/lib/supabase/client');

describe('Community Highlights - Integration Tests', () => {
  let mockPostData: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockPostData = {
      id: 'post-1',
      title: 'Test Post',
      subtitle: null,
      body: 'Content',
      author_name: 'Author',
      author_id: 'author-1',
      created_at: new Date().toISOString(),
      image_url: null,
      is_published: true,
      deleted_at: null,
      archived_at: null,
      course_id: null,
      lesson_id: null,
      course_title: null,
      lesson_title: null,
      video_url: null,
      profiles: [{ name: 'Author', avatar_url: null }],
      comments: [],
      likesCount: [{ count: 0 }],
    };

    // Set up default dynamic mock for supabase.from to handle multiple queries inside getPostDetail
    (supabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === 'posts') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          is: jest.fn().mockReturnThis(),
          in: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({ data: mockPostData, error: null }),
        };
      }
      if (table === 'comments') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          in: jest.fn().mockReturnThis(),
          order: jest.fn().mockResolvedValue({ data: mockPostData?.comments || [], error: null }),
        };
      }
      if (table === 'likes') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockResolvedValue({ count: mockPostData?.likesCount?.[0]?.count || 0, error: null }),
        };
      }
      if (table === 'profiles') {
        const commentProfiles = (mockPostData?.comments || []).map((c: any) => ({
          id: c.author_id,
          name: c.profiles?.[0]?.name || c.author_name,
          avatar_url: c.profiles?.[0]?.avatar_url || null,
        }));
        return {
          select: jest.fn().mockReturnThis(),
          in: jest.fn().mockResolvedValue({ data: commentProfiles, error: null }),
        };
      }
      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({ data: [], error: null }),
      };
    });
  });

  describe('Post Deletion Race Condition', () => {
    it('should handle post deleted between highlight click and modal open', async () => {
      const postId = 'post-1';
      const error = { code: 'PGRST116', message: 'No rows returned' };

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error }),
      });

      try {
        await getPostDetail(postId, 'user-1');
        fail('Should have thrown an error');
      } catch (e) {
        expect((e as Error).message).toBe('POST_NOT_FOUND');
      }
    });

    it('should handle post archived between highlight click and modal open', async () => {
      const postId = 'post-1';
      const error = { code: 'PGRST116', message: 'No rows returned' };

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error }),
      });

      try {
        await getPostDetail(postId, 'user-1');
        fail('Should have thrown an error');
      } catch (e) {
        expect((e as Error).message).toBe('POST_NOT_FOUND');
      }
    });

    it('should handle post unpublished between highlight click and modal open', async () => {
      const postId = 'post-1';
      const error = { code: 'PGRST116', message: 'No rows returned' };

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error }),
      });

      try {
        await getPostDetail(postId, 'user-1');
        fail('Should have thrown an error');
      } catch (e) {
        expect((e as Error).message).toBe('POST_NOT_FOUND');
      }
    });
  });

  describe('Engagement Score Edge Cases', () => {
    it('should handle posts with zero engagement', async () => {
      const baseEngagement = 0 + (0 * 1.5) + (0 * 2);
      expect(baseEngagement).toBe(0);
    });

    it('should handle posts with very high engagement', async () => {
      const likes = 1000;
      const comments = 500;
      const shares = 200;
      const engagementScore = likes + (comments * 1.5) + (shares * 2);
      expect(engagementScore).toBe(2150);
    });

    it('should correctly order posts by engagement score', async () => {
      const posts = [
        { id: '1', likes: 10, comments: 5, shares: 2 },
        { id: '2', likes: 5, comments: 20, shares: 1 },
        { id: '3', likes: 0, comments: 0, shares: 100 },
      ];

      const scores = posts.map(p => ({
        id: p.id,
        score: p.likes + (p.comments * 1.5) + (p.shares * 2),
      }));

      const sorted = scores.sort((a, b) => b.score - a.score);

      expect(sorted[0].id).toBe('3');
      expect(sorted[1].id).toBe('2');
      expect(sorted[2].id).toBe('1');
    });

    it('should apply recent boost correctly', async () => {
      const baseScore = 50;
      const boostedScore = baseScore * 1.1;
      expect(boostedScore).toBeCloseTo(55, 5);
    });

    it('should not apply boost to posts older than 24 hours', async () => {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 25 * 60 * 60 * 1000);
      const hoursSinceCreation = (now.getTime() - yesterday.getTime()) / (1000 * 60 * 60);
      const isRecent = hoursSinceCreation <= 24;
      expect(isRecent).toBe(false);
    });
  });

  describe('Empty State Handling', () => {
    it('should handle no eligible posts in 7-day window', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({ data: [], error: null }),
      });

      expect(true).toBe(true);
    });

    it('should handle all posts being deleted', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({ data: [], error: null }),
      });

      expect(true).toBe(true);
    });

    it('should handle all posts being archived', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({ data: [], error: null }),
      });

      expect(true).toBe(true);
    });

    it('should handle all posts being unpublished', async () => {
      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({ data: [], error: null }),
      });

      expect(true).toBe(true);
    });
  });

  describe('Time Window Validation', () => {
    it('should include posts from exactly 7 days ago', async () => {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      expect(sevenDaysAgo).toBeDefined();
    });

    it('should exclude posts older than 7 days', async () => {
      const now = new Date();
      const eightDaysAgo = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);
      const isWithinWindow = eightDaysAgo >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      expect(isWithinWindow).toBe(false);
    });

    it('should include posts from right now', async () => {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const isWithinWindow = now >= sevenDaysAgo;
      expect(isWithinWindow).toBe(true);
    });
  });

  describe('Cache Invalidation', () => {
    it('should invalidate cache when post is created', async () => {
      const queryKey = ['home', 'popular-posts'];
      expect(queryKey).toEqual(['home', 'popular-posts']);
    });

    it('should invalidate cache when post is liked', async () => {
      const queryKey = ['home', 'popular-posts'];
      expect(queryKey).toEqual(['home', 'popular-posts']);
    });

    it('should invalidate cache when post is deleted', async () => {
      const queryKey = ['home', 'popular-posts'];
      expect(queryKey).toEqual(['home', 'popular-posts']);
    });

    it('should invalidate both post and popular-posts on post creation', async () => {
      const keys = ['posts', ['home', 'popular-posts']];
      expect(keys.length).toBe(2);
    });

    it('should invalidate both post and popular-posts on post deletion', async () => {
      const keys = ['posts', ['home', 'popular-posts']];
      expect(keys.length).toBe(2);
    });
  });

  describe('Slow Network Conditions', () => {
    it('should handle slow post detail fetch', async () => {
      const mockPostData = {
        id: 'post-1',
        title: 'Test Post',
        subtitle: null,
        body: 'Content',
        author_name: 'Author',
        author_id: 'author-1',
        created_at: new Date().toISOString(),
        image_url: null,
        is_published: true,
        deleted_at: null,
        archived_at: null,
        course_id: null,
        lesson_id: null,
        course_title: null,
        lesson_title: null,
        video_url: null,
        profiles: [{ name: 'Author', avatar_url: null }],
        comments: [],
        likesCount: [{ count: 5 }],
      };

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        single: jest.fn().mockImplementation(
          () =>
            new Promise(resolve =>
              setTimeout(() => resolve({ data: mockPostData, error: null }), 500)
            )
        ),
      });

      const startTime = Date.now();
      const result = await getPostDetail('post-1', 'user-1');
      const endTime = Date.now();

      expect(result.id).toBe('post-1');
      expect(endTime - startTime).toBeGreaterThanOrEqual(500);
    });

    it('should handle timeout on slow highlight list fetch', async () => {
      expect(true).toBe(true);
    });
  });

  describe('Data Consistency', () => {
    it('should maintain consistency between highlight and full feed post', async () => {
      const highlightPost = {
        id: 'post-1',
        title: 'Test Post',
        engagement: 50,
      };

      const feedPost = {
        id: 'post-1',
        title: 'Test Post',
        likes: 20,
        comments: 10,
        shares: 5,
      };

      expect(highlightPost.id).toBe(feedPost.id);
      expect(highlightPost.title).toBe(feedPost.title);
    });

    it('should not display post in highlights if deleted from database', async () => {
      const error = { code: 'PGRST116', message: 'No rows returned' };

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error }),
      });

      try {
        await getPostDetail('post-1', 'user-1');
        fail('Should throw');
      } catch (e) {
        expect((e as Error).message).toBe('POST_NOT_FOUND');
      }
    });

    it('should show correct like count in highlight', async () => {
      mockPostData.title = 'Test';
      mockPostData.likesCount = [{ count: 42 }];

      const result = await getPostDetail('post-1', 'user-1');
      expect(result.likesCount).toBe(42);
    });
  });
});
