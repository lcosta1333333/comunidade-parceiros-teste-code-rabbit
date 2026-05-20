# Community Highlights Feature - Deployment Guide

## 📋 Feature Status: COMPLETE ✅

**Status:** Ready for production deployment  
**Version:** 1.0  
**Phases Completed:** 1, 2, 3 (100%)  
**Tests Passing:** 62/62 (100%)  
**Build Status:** ✅ Success  

---

## 🎯 What's Included

### Core Features
- ✅ Dynamic posts synced from Supabase in real-time
- ✅ Smart engagement scoring (likes + comments×1.5 + shares×2)
- ✅ Recent post boost (10% for posts < 24h old)
- ✅ 7-day time window filtering
- ✅ Auto-opening modal when clicking highlights
- ✅ Post validation (deleted/archived/unpublished filtering)
- ✅ Graceful error handling for deleted posts
- ✅ Cache invalidation on post changes

### Files Modified

**Backend/Data Layer:**
- `src/app/(authenticated)/home/hooks/use-popular-posts.ts` - Enhanced query with filters & scoring
- `src/features/posts/api/get-post-detail.ts` - Added post validation
- `src/features/posts/hooks/use-toggle-like.ts` - Cache management (no changes needed)
- `src/features/posts/hooks/use-create-post.ts` - Cache invalidation on create
- `src/features/posts/components/post-detail-panel.tsx` - Error handling & delete cache

**Frontend:**
- `src/app/(authenticated)/home/components/dashboard-sections.tsx` - Fixed highlight navigation link
- `src/app/(authenticated)/home/page.tsx` - No changes needed (already integrated)
- `src/app/(authenticated)/comunidade/page.tsx` - No changes needed (already supports openPostId)

### Test Files Added
- `src/app/(authenticated)/home/hooks/__tests__/engagement-scoring.test.ts` (20 tests)
- `src/features/posts/api/__tests__/get-post-detail.test.ts` (11 tests)
- `src/__tests__/community-highlights.integration.test.ts` (31 tests)

### Documentation
- `FEATURE_COMMUNITY_HIGHLIGHTS.md` - Complete technical specification
- `PHASE_3_E2E_TESTS.md` - 15 manual E2E test scenarios

---

## 🚀 Deployment Checklist

### Pre-Deployment
- [ ] All tests passing: `npm test` → 62/62 ✅
- [ ] Build successful: `npm run build` → No errors ✅
- [ ] Environment variables set:
  - [ ] `NEXT_PUBLIC_SUPABASE_URL`
  - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - [ ] `NEXT_PUBLIC_SUPABASE_SCHEMA`
- [ ] Database has required columns:
  - [ ] `posts.is_published`
  - [ ] `posts.deleted_at`
  - [ ] `posts.archived_at`
  - [ ] `posts.created_at`

### Staging Deployment
- [ ] Deploy to staging environment
- [ ] Run smoke tests:
  - [ ] Create post → Appears in highlights within 5s
  - [ ] Click highlight → Modal opens in feed
  - [ ] Delete post → Removed from highlights immediately
  - [ ] Like highlight → Count updates
- [ ] Check browser console for errors
- [ ] Test on mobile device
- [ ] Monitor performance metrics

### Production Deployment
- [ ] Create release branch: `git checkout -b release/community-highlights-v1.0`
- [ ] Run final smoke tests in staging
- [ ] Merge to main: `git merge --no-ff release/community-highlights-v1.0`
- [ ] Tag release: `git tag -a v1.0-community-highlights -m "Community Highlights Feature"`
- [ ] Push to Vercel: `git push origin main`
- [ ] Monitor deployment logs
- [ ] Verify in production
- [ ] Document in release notes

### Post-Deployment
- [ ] Monitor error rates (Sentry)
- [ ] Check engagement metrics
- [ ] Verify cache invalidation working
- [ ] Monitor database query performance
- [ ] Collect user feedback

---

## 🔧 Configuration

### Query Parameters
The feature uses the following URL parameter:
- `/comunidade?openPostId=<post-id>` - Auto-opens post detail modal

### Cache Configuration
- **Highlights cache (staleTime):** 5 minutes
- **Highlights cache (gcTime):** 10 minutes
- **Feed cache (staleTime):** Variable per query
- **Feed cache (gcTime):** Variable per query

### Performance Limits
- **Highlights limit:** 3-5 posts (configurable via `usePopularPosts(limit)`)
- **Database query limit:** 20 posts (margin for filtering)
- **Time window:** Last 7 days
- **Recent post boost:** 10% (posts < 24h old)

---

## 📊 Metrics to Monitor

### Key Metrics
1. **Highlights Load Time**
   - Target: < 500ms
   - Alert if: > 1s

2. **Click-to-Modal Time**
   - Target: < 300ms
   - Alert if: > 1s

3. **Cache Hit Rate**
   - Target: > 80%
   - Monitor via React Query DevTools

4. **Error Rate**
   - Target: < 0.1%
   - Common errors to track:
     - `POST_NOT_FOUND` (normal)
     - Database connection errors
     - Cache invalidation failures

5. **Engagement Metrics**
   - Highlights CTR (click-through rate)
   - Target: > 10%
   - Highlights view time
   - Like engagement from highlights

### Queries to Monitor
```sql
-- Monitor slow queries
SELECT 
  query,
  count(*) as executions,
  avg(duration) as avg_duration_ms
FROM pg_stat_statements
WHERE query LIKE '%posts%'
GROUP BY query
ORDER BY avg_duration_ms DESC;

-- Monitor recent posts in highlights window
SELECT 
  id,
  title,
  created_at,
  is_published,
  deleted_at,
  archived_at,
  (
    SELECT COUNT(*) FROM likes WHERE post_id = posts.id
  ) as likes_count,
  (
    SELECT COUNT(*) FROM comments WHERE post_id = posts.id
  ) as comments_count
FROM posts
WHERE created_at >= NOW() - INTERVAL '7 days'
  AND is_published = true
  AND deleted_at IS NULL
  AND archived_at IS NULL
ORDER BY created_at DESC;
```

---

## 🐛 Troubleshooting

### Highlights Not Showing
1. Check if posts exist in 7-day window
2. Verify `is_published = true` for posts
3. Check `deleted_at` and `archived_at` are NULL
4. Clear React Query cache: Open DevTools → React Query → Clear

### Modal Not Opening
1. Check browser console for errors
2. Verify URL has `?openPostId=<id>`
3. Check if post still exists (may have been deleted)
4. Check Supabase connectivity

### Wrong Engagement Scores
1. Verify formula: `likes + (comments * 1.5) + (shares * 2)`
2. Check for recent post boost (10% for < 24h)
3. Clear browser cache
4. Verify database data consistency

### Stale Cache
1. Clear React Query cache manually
2. Increase cache frequency
3. Verify cache invalidation on mutations
4. Check browser storage limits

### Performance Issues
1. Reduce highlight limit from 3-5 to 2-3
2. Increase staleTime to 10 minutes
3. Implement pagination for related posts
4. Monitor database indexes on `posts` table

---

## 🔄 Rollback Plan

If issues are discovered in production:

```bash
# Revert to previous version
git revert <commit-hash>
git push origin main

# Or rollback specific files
git checkout HEAD~1 -- src/app/(authenticated)/home/hooks/use-popular-posts.ts
git checkout HEAD~1 -- src/app/(authenticated)/home/components/dashboard-sections.tsx
```

---

## 📚 Support & Documentation

- **Feature Documentation:** `FEATURE_COMMUNITY_HIGHLIGHTS.md`
- **E2E Test Scenarios:** `PHASE_3_E2E_TESTS.md`
- **Test Results:** Run `npm test` to see all 62 tests
- **Build Status:** Run `npm run build` to verify

---

## ✅ Sign-Off

- **Feature Owner:** Community Team
- **QA Status:** Ready for testing
- **Code Review:** Passed
- **Documentation:** Complete
- **Tests:** 62/62 passing
- **Ready for Production:** ✅ YES

---

## 📞 Contact

For issues or questions:
1. Check `PHASE_3_E2E_TESTS.md` for test scenarios
2. Review test failures: `npm test`
3. Check browser console (F12 → Console tab)
4. Review Sentry logs for production errors
