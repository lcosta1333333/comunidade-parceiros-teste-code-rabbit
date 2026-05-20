# 🚀 Comunidade Parceiros Promo - Development Guide

**Last Updated:** 20 de maio de 2026  
**Maintainer:** Lorenzo Costa (lorenzo.costa@amopromo.com)  
**Status:** 🟢 Production Ready

---

## 📘 Quick Start (First Time?)

1. **Clone & Install**
   ```bash
   git clone https://github.com/amopromo/comunidade-pp.git
   cd comunidade-pp
   npm install
   ```

2. **Setup Environment**
   ```bash
   # Copy from Vercel
   vercel env pull
   ```

3. **Start Development**
   ```bash
   npm run dev
   # Visit http://localhost:3005
   ```

4. **Read the Docs** (in order)
   1. [STATUS_ATUAL.md](./STATUS_ATUAL.md) — Current health metrics
   2. [PROXIMOS_PASSOS.md](./PROXIMOS_PASSOS.md) — Strategic roadmap
   3. [FEATURE_DAILY_MISSIONS.md](./FEATURE_DAILY_MISSIONS.md) — Next feature to build

---

## 🏗️ Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Runtime** | Node.js | 24.x |
| **Framework** | Next.js | 16.2.6 |
| **Language** | TypeScript | 5.x |
| **UI** | React | 19.2.6 |
| **Styling** | Tailwind CSS | 3.x |
| **Database** | Supabase (PostgreSQL) | - |
| **Auth** | Supabase Auth | - |
| **State** | TanStack Query + Zustand | - |
| **Build** | Turbopack | ✅ |

---

## 📁 Key Files & Directories

### Core Architecture
```
src/
├── app/(authenticated)/        # Protected routes
│   ├── home/                   # Dashboard + Daily Missions
│   ├── ranking/                # XP system & leaderboard
│   ├── profile/[id]/           # User profiles
│   ├── comunidade/             # Posts feed
│   └── admin/                  # Admin dashboards
├── components/
│   ├── layout/                 # Sidebars, navigation
│   ├── shared/                 # Reusable components
│   └── ui/                     # shadcn UI components
├── features/
│   ├── posts/                  # Posts CRUD
│   ├── ranking/                # Ranking logic
│   ├── comments/               # Comments system
│   └── likes/                  # Likes system
├── providers/
│   ├── auth-provider.tsx       # Auth context
│   └── context-sidebar-provider.tsx
├── lib/
│   ├── supabase/               # Supabase client
│   └── utils.ts                # Helper functions
└── config/
    └── rank-levels.ts          # Gamification config
```

### Important Files
- **next.config.ts** — Build configuration
- **tsconfig.json** — TypeScript strict mode enabled
- **jest.config.ts** — Test configuration
- **.env.local** — Local environment variables (Supabase keys)

---

## 🔄 Development Workflow

### Starting a New Feature
```bash
# 1. Create branch from staging
git checkout staging
git pull origin staging
git checkout -b feature/your-feature-name

# 2. Develop locally
npm run dev
# Make changes, commit often

# 3. Ensure quality
npm run lint
npm test
npm run build

# 4. Push & create PR
git push origin feature/your-feature-name
# Create PR on GitHub (target: staging branch)

# 5. After approval
git checkout staging
git merge feature/your-feature-name
git push origin staging
# Vercel auto-deploys to staging

# 6. When ready for production
git checkout main
git merge staging
git push origin main
# Vercel auto-deploys to production
```

### Commit Convention
```
feat: add new feature
fix: fix a bug
docs: documentation changes
refactor: code refactoring (no behavior change)
chore: dependencies, config changes
test: add/update tests
style: formatting only
```

Example: `feat: implement daily missions system`

---

## ✅ Quality Checklist (Before Committing)

```bash
# 1. Format & Lint
npm run lint -- --fix

# 2. Type Check
npm run build
# OR: Check TypeScript in your IDE (should be 0 errors)

# 3. Tests
npm test -- --watch
# Run test suite, ensure all pass

# 4. Build
npm run build
# Must pass with no errors or warnings

# 5. Verify locally
npm run dev
# Test feature manually in browser

# 6. Commit
git add .
git commit -m "feat: your feature description"

# 7. Push
git push origin feature/your-feature-name
```

---

## 🚀 Deployment Pipeline

```
Commit to feature branch
    ↓
Push to GitHub
    ↓
Create Pull Request (target: staging)
    ↓
Pass GitHub Checks (lint, tests, build)
    ↓
Code Review & Approval
    ↓
Merge to staging
    ↓
Vercel auto-deploys to staging
    (https://staging.comunidade-pp.vercel.app)
    ↓
Manual testing on staging
    ↓
Merge staging → main
    ↓
Vercel auto-deploys to production
    (https://comunidade-pp.vercel.app)
    ↓
Monitor Sentry & Analytics
```

---

## 📊 Monitoring & Observability

### Error Tracking
- **Sentry:** https://sentry.io (auto-enabled)
- View errors: Dashboard → Issues
- Critical errors trigger alerts

### Performance Monitoring
- **Lighthouse:** Chrome DevTools
  ```bash
  npm run build && npm start
  # Open http://localhost:3000 → DevTools → Lighthouse
  ```
- Target: ≥ 90 (Performance, Accessibility, Best Practices, SEO)

### Analytics
- **Vercel Analytics:** auto-enabled
- View metrics: Vercel Dashboard → Analytics

### Health Checks
```bash
# Weekly
npm audit

# Monthly
npm update
npm test

# Before deploy
npm run lint && npm run build && npm test
```

---

## 🐛 Common Issues & Solutions

### Build fails with TypeScript error
```bash
# Clear cache and rebuild
rm -rf .next
npm run build
```

### Tests fail randomly
```bash
# Clear Jest cache
npm test -- --clearCache
npm test
```

### Supabase connection fails
```bash
# Check .env.local has:
# NEXT_PUBLIC_SUPABASE_URL=https://...
# NEXT_PUBLIC_SUPABASE_ANON_KEY=...

# Verify connection
curl https://your-project.supabase.co/rest/v1/ \
  -H "Authorization: Bearer YOUR_ANON_KEY"
```

### Vercel deployment fails
```bash
# Check deployment logs
vercel logs --follow

# Debug build locally
vercel build
```

---

## 📚 Documentation Structure

| Document | Purpose | Audience |
|----------|---------|----------|
| [STATUS_ATUAL.md](./STATUS_ATUAL.md) | Health metrics, quick reference | All |
| [PROXIMOS_PASSOS.md](./PROXIMOS_PASSOS.md) | 3-phase roadmap (3-6 months) | Product, Dev |
| [FEATURE_DAILY_MISSIONS.md](./FEATURE_DAILY_MISSIONS.md) | Detailed feature spec (#1) | Dev |
| [SECURITY_REPORT.md](./SECURITY_REPORT.md) | Security audit & vulnerabilities | Dev Ops |

---

## 🎯 Current Phase: Production Ready ✅

**What's Done:**
- ✅ Next.js 16 migration
- ✅ TypeScript strict mode
- ✅ Zero build warnings
- ✅ Zero TypeScript errors
- ✅ Tests passing (7/7)
- ✅ Deployed to Vercel

**What's Next:**
1. Validate Lighthouse score ≥ 90
2. Setup analytics dashboard
3. Implement Daily Missions (#1 feature)

---

## 📞 Resources & Links

### Development
- **Next.js Docs:** https://nextjs.org/docs
- **React Docs:** https://react.dev
- **TypeScript Docs:** https://www.typescriptlang.org/docs
- **Tailwind Docs:** https://tailwindcss.com/docs
- **shadcn/ui:** https://ui.shadcn.com

### Platform
- **Supabase Docs:** https://supabase.com/docs
- **Vercel Docs:** https://vercel.com/docs
- **Sentry Docs:** https://docs.sentry.io

### Tools
- **GitHub:** https://github.com/amopromo/comunidade-pp
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Supabase Studio:** https://app.supabase.com
- **Sentry Dashboard:** https://sentry.io

---

## 💡 Best Practices

### Code
- ✅ Use TypeScript (strict mode)
- ✅ Write tests for new features
- ✅ Keep components small & focused
- ✅ Use Server Components by default
- ✅ Use Client Components only when needed
- ❌ Don't commit console.logs
- ❌ Don't commit debug code

### Git
- ✅ Commit frequently with clear messages
- ✅ Create feature branches
- ✅ Push often (backup)
- ✅ Create detailed PR descriptions
- ❌ Don't force-push to main/staging
- ❌ Don't commit .env files

### Performance
- ✅ Use Image optimization (next/image)
- ✅ Use dynamic imports for code splitting
- ✅ Minimize bundle size (check with build output)
- ✅ Use React.memo for expensive components
- ❌ Don't load all data on page load

### Security
- ✅ Validate input on server (Zod)
- ✅ Use Supabase RLS policies
- ✅ Never expose API keys (use .env.local)
- ✅ Run npm audit regularly
- ❌ Don't use eval() or dangerouslySetInnerHTML
- ❌ Don't trust client-side validation alone

---

## 🎓 Learning Resources

### For Newcomers
1. Read [STATUS_ATUAL.md](./STATUS_ATUAL.md)
2. Setup dev environment (npm install, vercel env pull)
3. Run app locally (npm run dev)
4. Make a small change (e.g., button text)
5. Commit & push to a test branch
6. Create PR and see CI/CD in action

### For Contributors
1. Read [PROXIMOS_PASSOS.md](./PROXIMOS_PASSOS.md) for roadmap
2. Pick a feature from Top 10
3. Read the corresponding feature spec (e.g., FEATURE_DAILY_MISSIONS.md)
4. Follow the implementation plan
5. Create PR with detailed description

### For Maintainers
1. Monitor [STATUS_ATUAL.md](./STATUS_ATUAL.md) weekly
2. Review [SECURITY_REPORT.md](./SECURITY_REPORT.md) monthly
3. Track metrics (DAU, D7, D30, Lighthouse)
4. Plan next quarter features
5. Keep dependencies updated

---

## 📝 Creating New Features

Every new feature should have:

1. **Feature Document** (like FEATURE_DAILY_MISSIONS.md)
   - Overview & user experience
   - Implementation plan (breaking into phases)
   - Database schema changes
   - API/hook definitions
   - Component structure
   - Testing plan
   - Success metrics

2. **Implementation Checklist**
   - Schema/migrations ✓
   - Backend (hooks/API) ✓
   - Frontend (components) ✓
   - Tests ✓
   - Documentation ✓

3. **PR Description**
   ```markdown
   ## What does this PR do?
   [Brief description]

   ## Testing checklist
   - [ ] Manual testing on Chrome
   - [ ] Manual testing on mobile
   - [ ] All tests pass
   - [ ] No TypeScript errors
   - [ ] No ESLint warnings
   - [ ] Lighthouse score maintained

   ## Related Issues
   Fixes #123
   ```

---

**Next Step:** Choose your first task from [PROXIMOS_PASSOS.md](./PROXIMOS_PASSOS.md)

Happy coding! 🚀
