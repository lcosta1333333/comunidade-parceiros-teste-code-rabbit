# 🚀 Performance Optimizations - Lighthouse Score 79→90+

**Current Status:** Performance 79 (Accessibility 94, Best Practices 100, SEO 91)  
**Goal:** Performance ≥ 90  
**Effort:** 2-3 days

---

## 📊 Key Bottlenecks

### 1. **LCP = 4.8s** (Largest Contentful Paint) ⚠️ CRITICAL
**Problem:** "Sincronizando portal..." loading state delays content paint  
**Impact:** -11 points on Performance score  
**Root cause:** Supabase queries and page setup logic run before render

**Solutions (in order of impact):**
- [ ] **Move queries to async boundaries** (Est: 1.2s improvement)
  - Use React.lazy() + Suspense for heavy components
  - Defer non-critical data fetches (ranking, recommendations)
  - Keep above-fold content (header, skeleton UI) fast

- [ ] **Remove Supabase client initialization on load** (Est: 0.5s improvement)
  - Create client only when needed (in hooks, not module scope)
  - This is partially done, but can be optimized further

- [ ] **Optimize home-logic.ts** (Est: 0.3s improvement)
  - Profile with DevTools to find expensive operations
  - Memoize selectors and computations

---

### 2. **Render-blocking CSS** (~150 ms savings) 🟡 MEDIUM
**Problem:** CSS files block initial paint  
**Solutions:**
- [ ] Inline critical CSS above-the-fold
  - Next.js automatically optimizes this, but can be improved
  - Check: Critical CSS (18.8 KiB) can be inlined

- [ ] Defer non-critical CSS
  - Media queries for responsive design
  - Animations and hover states

---

### 3. **Legacy JavaScript** (14 KiB) 🟡 MEDIUM
**Problem:** Polyfills for old browser features  
**Solutions:**
- [ ] Update build config to target modern browsers only
  - Check tsconfig.json `target` (currently ES2017, should be ES2020+)
  - Check next.config.ts for polyfill settings

---

### 4. **Unused JavaScript** (1,295 KiB) 🟢 LOW
**Problem:** Large bundle, most from extensions in testing  
**Your code:** 270 KiB (acceptable for app this size)  
**Solutions:**
- [ ] Code splitting for admin pages (lazy load)
- [ ] Tree-shake unused dependencies

---

## 🛠️ Implementation Plan

### Phase 1: Critical Path Optimization (1 day)
1. **Suspend CMS Journey data** from initial load
   ```tsx
   // Current: loads synchronously
   const { data: cmsJourney } = useHomeJourney();
   
   // Optimized: loads asynchronously
   <Suspense fallback={<Skeleton />}>
     <JourneyCard data={cmsJourney} />
   </Suspense>
   ```

2. **Defer popular posts + recommendations**
   - These are not above-the-fold
   - Use React 18 startTransition() to prioritize rendering

3. **Test LCP improvement**
   - Run Lighthouse again
   - Target: LCP < 3.5s (reduce by 1.3s)

### Phase 2: CSS Optimization (0.5 day)
1. Inline critical CSS (Next.js can do automatically)
2. Defer animations CSS

### Phase 3: JavaScript Optimization (0.5 day)
1. Update tsconfig target to ES2020+
2. Review and remove unnecessary polyfills
3. Code-split admin routes

---

## 📋 Files to Modify

| File | Change | Effort |
|------|--------|--------|
| [src/app/(authenticated)/home/page.tsx](src/app/(authenticated)/home/page.tsx) | Add Suspense boundaries | 30 min |
| [src/app/(authenticated)/home/hooks/use-home-journey.ts](src/app/(authenticated)/home/hooks/use-home-journey.ts) | Check data fetch | 15 min |
| [tsconfig.json](tsconfig.json) | Update target to ES2020+ | 5 min |
| [next.config.ts](next.config.ts) | Review polyfill settings | 10 min |

---

## 🧪 Testing

### Local Testing
```bash
npm run build && npm start
# Open DevTools → Lighthouse → Generate report
# Compare metrics before/after
```

### Metrics to Track
- **LCP:** Target < 3.5s (currently 4.8s)
- **FCP:** Target < 1.5s (currently 1.6s, already good)
- **TBT:** Target < 100ms (currently 200ms)
- **CLS:** Target 0 (currently 0 ✅)

### Before/After
```
Before: Performance 79
After:  Performance 90+ (Goal)
```

---

## 🔗 References

- **Lighthouse API:** https://web.dev/lighthouse-intro/
- **Web Vitals:** https://web.dev/vitals/
- **Next.js Performance:** https://nextjs.org/docs/app/building-your-application/optimizing
- **React Suspense:** https://react.dev/reference/react/Suspense
- **React startTransition:** https://react.dev/reference/react/startTransition

---

## ⏱️ Estimated Timeline

| Task | Effort | Difficulty |
|------|--------|-----------|
| Suspend CMS Journey + Posts | 30 min | 🟡 Medium |
| Defer recommendations | 20 min | 🟢 Easy |
| Test & validate | 20 min | 🟢 Easy |
| CSS inlining (Next.js auto) | 5 min | 🟢 Easy |
| tsconfig optimization | 5 min | 🟢 Easy |
| Final Lighthouse test | 10 min | 🟢 Easy |
| **Total** | **~1.5 hours** | — |

---

**Next Step:** Start with Phase 1 (Suspend CMS Journey data)
