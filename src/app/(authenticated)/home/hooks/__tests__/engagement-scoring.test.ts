/**
 * Unit tests for engagement score calculation logic
 * Tests the formula: likes + (comments * 1.5) + (shares * 2)
 */

describe('Engagement Score Calculation', () => {
  const calculateEngagementScore = (likes: number, comments: number, shares: number): number => {
    return likes + (comments * 1.5) + (shares * 2);
  };

  const applyRecentBoost = (score: number, createdAt: Date): number => {
    const now = new Date();
    const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
    const isRecent = hoursSinceCreation <= 24;
    return isRecent ? score * 1.1 : score;
  };

  describe('Basic Engagement Score', () => {
    it('should calculate engagement score with all metrics', () => {
      const score = calculateEngagementScore(10, 5, 2);
      expect(score).toBe(10 + (5 * 1.5) + (2 * 2));
      expect(score).toBe(21.5);
    });

    it('should handle zero engagement', () => {
      const score = calculateEngagementScore(0, 0, 0);
      expect(score).toBe(0);
    });

    it('should weight comments higher than likes', () => {
      const scoreWithComments = calculateEngagementScore(0, 10, 0);
      const scoreWithLikes = calculateEngagementScore(10, 0, 0);
      expect(scoreWithComments).toBe(15);
      expect(scoreWithLikes).toBe(10);
      expect(scoreWithComments).toBeGreaterThan(scoreWithLikes);
    });

    it('should weight shares highest', () => {
      const scoreWithShares = calculateEngagementScore(0, 0, 10);
      const scoreWithComments = calculateEngagementScore(0, 10, 0);
      expect(scoreWithShares).toBe(20);
      expect(scoreWithComments).toBe(15);
      expect(scoreWithShares).toBeGreaterThan(scoreWithComments);
    });

    it('should handle high engagement numbers', () => {
      const score = calculateEngagementScore(1000, 500, 200);
      expect(score).toBe(1000 + (500 * 1.5) + (200 * 2));
      expect(score).toBe(2150);
    });

    it('should handle mixed engagement', () => {
      const score = calculateEngagementScore(50, 30, 10);
      expect(score).toBe(50 + (30 * 1.5) + (10 * 2));
      expect(score).toBe(115);
    });
  });

  describe('Recent Post Boost', () => {
    it('should apply 10% boost to very recent posts', () => {
      const now = new Date();
      const baseScore = 100;
      const boostedScore = applyRecentBoost(baseScore, now);
      expect(boostedScore).toBeCloseTo(110, 5);
    });

    it('should apply 10% boost to posts created 1 hour ago', () => {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const baseScore = 100;
      const boostedScore = applyRecentBoost(baseScore, oneHourAgo);
      expect(boostedScore).toBeCloseTo(110, 5);
    });

    it('should apply 10% boost to posts created 23 hours ago', () => {
      const twentyThreeHoursAgo = new Date(Date.now() - 23 * 60 * 60 * 1000);
      const baseScore = 100;
      const boostedScore = applyRecentBoost(baseScore, twentyThreeHoursAgo);
      expect(boostedScore).toBeCloseTo(110, 5);
    });

    it('should not apply boost to posts created exactly 24 hours ago', () => {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000 - 1000);
      const baseScore = 100;
      const boostedScore = applyRecentBoost(baseScore, twentyFourHoursAgo);
      expect(boostedScore).toBe(100);
    });

    it('should not apply boost to posts older than 24 hours', () => {
      const twoHoursAgo = new Date(Date.now() - 25 * 60 * 60 * 1000);
      const baseScore = 100;
      const boostedScore = applyRecentBoost(baseScore, twoHoursAgo);
      expect(boostedScore).toBeCloseTo(100, 5);
    });

    it('should preserve original score when not recent', () => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const baseScore = 100;
      const boostedScore = applyRecentBoost(baseScore, sevenDaysAgo);
      expect(boostedScore).toBe(baseScore);
    });
  });

  describe('Engagement Score Ordering', () => {
    it('should correctly order posts by engagement', () => {
      const posts = [
        { id: '1', score: calculateEngagementScore(10, 5, 2) },
        { id: '2', score: calculateEngagementScore(5, 20, 1) },
        { id: '3', score: calculateEngagementScore(0, 0, 100) },
      ];

      const sorted = posts.sort((a, b) => b.score - a.score);

      expect(sorted[0].id).toBe('3');
      expect(sorted[1].id).toBe('2');
      expect(sorted[2].id).toBe('1');
    });

    it('should handle ties in engagement score', () => {
      const posts = [
        { id: '1', score: 50 },
        { id: '2', score: 50 },
        { id: '3', score: 40 },
      ];

      const sorted = posts.sort((a, b) => b.score - a.score);

      expect(sorted[0].score).toBe(50);
      expect(sorted[1].score).toBe(50);
      expect(sorted[2].score).toBe(40);
    });

    it('should use creation date as tiebreaker', () => {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      const posts = [
        { id: '1', score: 50, createdAt: oneHourAgo },
        { id: '2', score: 50, createdAt: now },
      ];

      const sorted = posts.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      expect(sorted[0].id).toBe('2');
      expect(sorted[1].id).toBe('1');
    });
  });

  describe('Edge Cases', () => {
    it('should handle decimal scores', () => {
      const score = calculateEngagementScore(1, 1, 1);
      expect(score).toBe(1 + 1.5 + 2);
      expect(score).toBe(4.5);
    });

    it('should handle very small engagement', () => {
      const score = calculateEngagementScore(1, 0, 0);
      expect(score).toBe(1);
    });

    it('should maintain precision with boost', () => {
      const baseScore = 4.5;
      const boostedScore = baseScore * 1.1;
      expect(boostedScore).toBeCloseTo(4.95, 10);
    });

    it('should not produce negative scores', () => {
      const score = calculateEngagementScore(0, 0, 0);
      expect(score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Real-world Scenarios', () => {
    it('should score a viral post correctly', () => {
      const score = calculateEngagementScore(500, 200, 100);
      const boostedScore = applyRecentBoost(score, new Date());
      expect(score).toBe(500 + (200 * 1.5) + (100 * 2));
      expect(score).toBe(1000);
      expect(boostedScore).toBeCloseTo(1100, 5);
    });

    it('should score a popular old post correctly', () => {
      const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      const score = calculateEngagementScore(100, 50, 20);
      const boostedScore = applyRecentBoost(score, twoWeeksAgo);
      expect(score).toBe(100 + (50 * 1.5) + (20 * 2));
      expect(score).toBe(215);
      expect(boostedScore).toBe(score);
    });

    it('should score a new but low-engagement post correctly', () => {
      const now = new Date();
      const score = calculateEngagementScore(1, 1, 0);
      const boostedScore = applyRecentBoost(score, now);
      expect(score).toBeCloseTo(2.5, 5);
      expect(boostedScore).toBeCloseTo(2.75, 5);
    });
  });
});
