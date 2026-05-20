# Community Highlights - Phase 3 E2E Test Scenarios

## Manual E2E Test Plan

Run these scenarios after deploying Phase 1-2 changes to verify the feature works end-to-end.

### Test Environment Setup
- Open app in two browser tabs/windows (for simulating race conditions)
- Use test account with appropriate permissions
- Clear browser cache before testing

---

## ✅ Test Scenario 1: Create Post → Appears in Highlights

**Steps:**
1. Go to `/home` (dashboard)
2. Note the current Community Highlights (or empty state)
3. Go to `/comunidade` (feed)
4. Click "Publicar" button
5. Create a new post with:
   - Title: "Test Post [timestamp]"
   - Content: "This is a test post for highlights"
   - Template: Any (Dica, Case, etc.)
6. Publish the post
7. Wait 5 seconds
8. Refresh `/home` page

**Expected Result:**
- New post appears in Community Highlights (if it has high enough engagement)
- Post shows correct author, time, and engagement metrics
- No errors in console

**Failure Criteria:**
- Post appears but with wrong data
- Post appears but engagement metrics are wrong
- Post doesn't appear after 5 seconds

---

## ✅ Test Scenario 2: Click Highlight → Modal Opens in Feed

**Steps:**
1. Go to `/home`
2. Click on any post in Community Highlights
3. Wait for navigation

**Expected Result:**
- Browser navigates to `/comunidade?openPostId=<post-id>`
- PostDetailPanel modal opens automatically
- Modal shows correct post content
- No loading spinner > 1 second
- Modal is interactive (can like, comment, etc.)

**Failure Criteria:**
- Navigation doesn't happen
- Modal doesn't open
- Modal opens with wrong post content
- Modal takes > 3 seconds to display

---

## ✅ Test Scenario 3: Post Deleted Before Modal Opens

**Steps:**
1. Go to `/home`
2. Open two browser windows side-by-side
3. In Window A: Click on a Community Highlight
4. In Window B: Open the same post's detail, find the delete button
5. In Window B: Delete the post
6. In Window A: Wait for modal to open
7. In Window A: Watch the response

**Expected Result:**
- Modal attempts to load
- After 1-2 seconds, shows "Esta publicação não está disponível"
- Message includes "Pode ter sido deletada ou arquivada pelo autor"
- "Voltar para o Feed" button appears and works

**Failure Criteria:**
- Modal shows error like "Ops! Algo deu errado" instead of specific message
- Modal hangs/never loads
- No error message shown at all

---

## ✅ Test Scenario 4: Post Archived Between Click and View

**Steps:**
1. Go to `/home`
2. Open two browser windows
3. In Window A: Click on a highlight
4. In Window B: Open the same post, click menu, archive it
5. In Window A: Wait for modal

**Expected Result:**
- Same as "Scenario 3" (archive acts like delete from user perspective)
- "Esta publicação não está disponível" message

**Failure Criteria:**
- Modal shows archived post content
- Error message is generic instead of specific

---

## ✅ Test Scenario 5: Engagement Score Ordering

**Steps:**
1. Create multiple test posts:
   - Post A: 100 likes, 10 comments, 5 shares (100 + 15 + 10 = 125)
   - Post B: 50 likes, 20 comments, 2 shares (50 + 30 + 4 = 84)
   - Post C: 10 likes, 5 comments, 100 shares (10 + 7.5 + 200 = 217.5) ← Should be #1
2. Let them exist for 5+ minutes
3. Go to `/home`
4. Check Community Highlights order

**Expected Result:**
- Post C appears first (highest engagement score)
- Post A appears second
- Post B appears third
- Order matches engagement formula

**Failure Criteria:**
- Posts in wrong order
- Ordering doesn't match formula
- Shares aren't weighted correctly

---

## ✅ Test Scenario 6: Recent Post Boost

**Steps:**
1. Create two posts right now:
   - Post A: 50 likes, 10 comments, 2 shares = 85 points (with boost: 93.5)
2. Create another post:
   - Post B: 50 likes, 10 comments, 2 shares = 85 points (no boost, from 25 hours ago) = 85
3. Go to `/home` within 1 minute of creating Post A
4. Check highlights order

**Expected Result:**
- Post A appears before Post B in highlights
- Order respects 10% boost for recent posts

**Failure Criteria:**
- Post B appears first despite no boost
- Boost not applied to very recent posts

---

## ✅ Test Scenario 7: Like Update in Highlights

**Steps:**
1. Go to `/home`
2. Note like count on a highlight
3. Click the heart icon on the highlight (not opening modal)
4. Verify like count updates instantly

**Expected Result:**
- Like count increments immediately (optimistic UI)
- Heart fills with red color
- Server confirms like within 1 second
- Like count stays updated

**Failure Criteria:**
- Like count doesn't update
- Heart doesn't change color
- Server error occurs

---

## ✅ Test Scenario 8: Empty Highlights State

**Steps:**
1. Create a new account (or use test account with no posts)
2. Ensure no posts exist in last 7 days
3. Go to `/home`

**Expected Result:**
- Community Highlights section shows: "Nenhum destaque no momento"
- Section is still visible (not hidden)
- Text is centered and clear

**Failure Criteria:**
- Empty state isn't shown
- Section is missing entirely
- Generic "loading" message persists

---

## ✅ Test Scenario 9: Slow Network Simulation

**Steps:**
1. Open Chrome DevTools
2. Go to Network tab
3. Set throttle to "Slow 3G"
4. Go to `/home`
5. Wait for highlights to load

**Expected Result:**
- Highlights eventually load (within 10 seconds)
- Skeleton/loading states appear while loading
- No errors in console
- Page is usable after load

**Failure Criteria:**
- Highlights never load
- Timeout or error after 10 seconds
- Page becomes unresponsive

---

## ✅ Test Scenario 10: Multiple Concurrent Actions

**Steps:**
1. Go to `/home`
2. In rapid succession:
   - Like a highlight
   - Click another highlight (open modal)
   - Go back to home
   - Refresh the page
3. Verify data consistency

**Expected Result:**
- All actions complete without errors
- Data is consistent across views
- No race conditions or data corruption
- Like count is preserved

**Failure Criteria:**
- Partial updates or conflicting data
- Race condition causes wrong counts
- Modal doesn't close on back

---

## ✅ Test Scenario 11: 7-Day Boundary Testing

**Steps:**
1. Check database for posts with `created_at >= NOW() - 7 days`
2. Create a post exactly 6 days ago
3. Create another post exactly 8 days ago
4. Go to `/home`

**Expected Result:**
- 6-day-old post appears in highlights (if eligible)
- 8-day-old post does NOT appear

**Failure Criteria:**
- 8-day-old post shows up
- 6-day-old post is hidden when it shouldn't be

---

## ✅ Test Scenario 12: Cache Invalidation on Create

**Steps:**
1. Go to `/home`
2. Open Network DevTools
3. Go to `/comunidade` and create a post
4. Go back to `/home`
5. Check Network tab for cache invalidation request

**Expected Result:**
- Highlights section updates with new post (if eligible)
- No stale data shown
- Cache was properly invalidated

**Failure Criteria:**
- New post doesn't appear in highlights
- Old highlights stick around
- Stale data shown

---

## ✅ Test Scenario 13: Archive Post from Modal

**Steps:**
1. Go to `/home`
2. Click a highlight to open modal
3. Open menu (three dots) in modal
4. Click archive/delete option
5. Confirm action
6. Modal closes
7. Go back to `/home`

**Expected Result:**
- Post is removed from highlights immediately
- Highlights list updates
- No post shown in highlights

**Failure Criteria:**
- Post still visible in highlights
- Cache not invalidated after delete

---

## ✅ Test Scenario 14: Accessibility

**Steps:**
1. Use keyboard-only navigation (no mouse)
2. Navigate to home
3. Tab through highlights
4. Hit Enter on a highlight
5. Modal opens, can keyboard navigate inside
6. Press Escape to close modal
7. Back in highlights, can continue tabbing

**Expected Result:**
- All elements keyboard accessible
- Tab order is logical
- Highlights are focusable
- Modal can be closed with Escape

**Failure Criteria:**
- Can't access highlights with keyboard
- Tab order is broken
- Escape doesn't close modal

---

## ✅ Test Scenario 15: Mobile Responsiveness

**Steps:**
1. Open app on mobile device (or Chrome DevTools mobile view)
2. Go to `/home`
3. Scroll to Community Highlights
4. Click on a highlight
5. Use modal on mobile

**Expected Result:**
- Highlights display properly on mobile
- Text is readable
- Touch interactions work
- Modal is usable on small screens
- No horizontal scrolling

**Failure Criteria:**
- Layout breaks on mobile
- Text is too small
- Highlights are hidden
- Modal is unusable

---

## 📊 Test Summary Template

```
Date: _______________
Tester: _______________
Environment: [Dev/Staging/Prod]

Scenarios Passed: __/15
Scenarios Failed: __/15

Critical Issues: ________
Non-critical Issues: ________

Overall Status: ☐ PASS ☐ FAIL

Notes:
```

---

## 🐛 Bug Report Template

If a scenario fails:

```
**Scenario:** [Number & Name]
**Environment:** [Dev/Staging/Prod]
**Steps to Reproduce:** 
1. ...
2. ...

**Expected:** 
...

**Actual:** 
...

**Console Errors:** 
...

**Screenshot/Video:** 
[attach if available]
```
