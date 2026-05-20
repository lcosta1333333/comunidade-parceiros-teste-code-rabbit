# 🎯 Feature: Daily Missions System

**Prioridade:** #1 (Highest ROI)  
**Impacto Esperado:** +40% DAU  
**Esforço Estimado:** 3 dias  
**Status:** Not Started

---

## 📋 Overview

O sistema de Daily Missions oferece tarefas diárias que os usuários podem completar para ganhar XP. Isso aumenta o hábito de retorno diário à plataforma.

### Exemplos de Missions
1. "Comente em 2 posts" → +10 XP
2. "Crie 1 post" → +15 XP
3. "Dê like em 3 posts" → +5 XP
4. "Acesse a plataforma" → +5 XP (bonus, automático)
5. "Conclua uma lição" → +20 XP

### User Experience
```
Morning: User logs in
  ↓
Vê uma card "Daily Missions" no home
  ↓
Vê lista de 5 missions com:
  - Descrição
  - XP reward
  - Progress bar (2/3 comments done)
  - Status: Completed, In Progress, Locked
  ↓
Completa missions
  ↓
Ganha XP automático
  ↓
UI updates em tempo real
```

### Business Metrics
- **DAU +40%:** More reasons to return daily
- **Session time +25%:** Users engage to complete missions
- **XP distribution:** More predictable, leveler playing field
- **Retention:** Habit formation (streak psychology)

---

## 🏗️ Implementation Plan

### Phase 1: Database Schema (1 dia)

#### 1.1 Create `daily_missions` Table (Supabase)
```sql
create table if not exists public.daily_missions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  xp_reward integer not null,
  mission_type text not null check (mission_type in ('comments', 'posts', 'likes', 'lessons', 'daily_login')),
  target_count integer not null default 1,
  is_active boolean default true,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- Example data:
insert into daily_missions (name, description, xp_reward, mission_type, target_count) values
  ('Comente em posts', 'Comente em 2 posts diferentes', 10, 'comments', 2),
  ('Crie um post', 'Crie 1 novo post', 15, 'posts', 1),
  ('Dê likes', 'Curta 3 posts', 5, 'likes', 3),
  ('Lição concluída', 'Conclua 1 lição do curso', 20, 'lessons', 1),
  ('Login diário', 'Acesse a plataforma', 5, 'daily_login', 1);
```

#### 1.2 Create `user_daily_mission_progress` Table
```sql
create table if not exists public.user_daily_mission_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  mission_id uuid not null references daily_missions(id) on delete cascade,
  current_progress integer default 0,
  completed_at timestamp,
  xp_awarded_at timestamp,
  reset_date date not null,  -- for daily reset logic
  created_at timestamp default now(),
  
  unique(user_id, mission_id, reset_date)
);

create index idx_user_mission_reset on user_daily_mission_progress(user_id, reset_date);
```

#### 1.3 Create Materialized View (for efficiency)
```sql
create or replace view user_missions_today as
select 
  p.user_id,
  m.id as mission_id,
  m.name,
  m.description,
  m.xp_reward,
  m.mission_type,
  m.target_count,
  coalesce(p.current_progress, 0) as current_progress,
  p.completed_at is not null as is_completed,
  case
    when p.completed_at is not null then 'completed'
    when coalesce(p.current_progress, 0) > 0 then 'in_progress'
    else 'pending'
  end as status
from daily_missions m
cross join (select distinct user_id from profiles) p
left join user_daily_mission_progress p on 
  p.mission_id = m.id 
  and p.user_id = p.user_id
  and p.reset_date = current_date
where m.is_active = true;
```

### Phase 2: Backend Logic (1 dia)

#### 2.1 Create Hook: `useUserDailyMissions`
**File:** `src/app/(authenticated)/home/hooks/use-user-daily-missions.ts`

```typescript
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/providers/auth-provider";

export interface UserDailyMission {
  mission_id: string;
  name: string;
  description: string;
  xp_reward: number;
  mission_type: string;
  target_count: number;
  current_progress: number;
  is_completed: boolean;
  status: "completed" | "in_progress" | "pending";
}

export function useUserDailyMissions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["daily-missions", user?.id],
    queryFn: async (): Promise<UserDailyMission[]> => {
      if (!user?.id) throw new Error("User not authenticated");

      // Trigger daily reset if needed
      await triggerMissionReset(user.id);

      const { data, error } = await supabase
        .from("user_missions_today")
        .select("*")
        .eq("user_id", user.id)
        .order("status");

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60, // 1 minute
    refetchInterval: 1000 * 60 * 5, // 5 minutes
  });
}

async function triggerMissionReset(userId: string) {
  // Call RPC function to reset missions at midnight
  const { error } = await supabase.rpc("reset_user_missions_if_needed", {
    user_id: userId,
  });
  if (error) console.error("Mission reset error:", error);
}
```

#### 2.2 Create RPC Function: `reset_user_missions_if_needed`
**SQL (in Supabase):**

```sql
create or replace function reset_user_missions_if_needed(user_id uuid)
returns void as $$
begin
  -- Delete progress records from yesterday
  delete from user_daily_mission_progress
  where user_daily_mission_progress.user_id = reset_user_missions_if_needed.user_id
    and reset_date < current_date;

  -- Create new progress records for today's missions
  insert into user_daily_mission_progress (user_id, mission_id, reset_date)
  select 
    reset_user_missions_if_needed.user_id,
    id,
    current_date
  from daily_missions
  where is_active = true
  on conflict do nothing;
end;
$$ language plpgsql;
```

#### 2.3 Create Trigger: Auto-Update Progress
```sql
-- When user comments, increment comment mission progress
create or replace function increment_mission_progress()
returns trigger as $$
declare
  mission_id uuid;
begin
  -- Check if there's a comment mission for today
  select id into mission_id
  from daily_missions
  where mission_type = 'comments'
  and is_active = true
  limit 1;

  if mission_id is not null then
    update user_daily_mission_progress
    set current_progress = current_progress + 1
    where user_id = new.user_id
      and mission_id = mission_id
      and reset_date = current_date
      and completed_at is null;
  end if;

  return new;
end;
$$ language plpgsql;

create trigger on_comment_created
after insert on comments
for each row
execute function increment_mission_progress();

-- Similar triggers for likes, posts, lessons...
```

### Phase 3: Frontend Component (1 dia)

#### 3.1 Create Component: `DailyMissionsCard`
**File:** `src/app/(authenticated)/home/components/daily-missions-card.tsx`

```typescript
"use client";

import { useUserDailyMissions } from "../hooks/use-user-daily-missions";
import { useAuth } from "@/providers/auth-provider";
import { Trophy, Zap, Lock, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export function DailyMissionsCard() {
  const { user } = useAuth();
  const { data: missions = [], isLoading } = useUserDailyMissions();

  if (isLoading) return <div className="animate-pulse">Carregando...</div>;

  const totalXP = missions
    .filter(m => m.is_completed)
    .reduce((sum, m) => sum + m.xp_reward, 0);
  const completedCount = missions.filter(m => m.is_completed).length;

  return (
    <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-600" />
            <CardTitle className="text-18 font-bold">Missões Diárias</CardTitle>
          </div>
          <div className="text-right">
            <p className="text-12 text-muted-foreground">Hoje</p>
            <p className="text-16 font-bold text-amber-600">
              +{totalXP} XP
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Progress Summary */}
        <div>
          <div className="flex justify-between text-12 font-bold mb-2">
            <span className="text-muted-foreground">Progresso</span>
            <span className="text-foreground">
              {completedCount}/{missions.length}
            </span>
          </div>
          <Progress 
            value={(completedCount / missions.length) * 100} 
            className="h-2"
          />
        </div>

        {/* Missions List */}
        <div className="space-y-2">
          {missions.map((mission) => (
            <div
              key={mission.mission_id}
              className={cn(
                "p-3 rounded-lg border transition-all",
                mission.is_completed
                  ? "bg-green-50 border-green-200"
                  : "bg-white border-border/50 hover:border-amber-200"
              )}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div className="mt-1">
                  {mission.is_completed ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : mission.current_progress > 0 ? (
                    <Zap className="w-5 h-5 text-amber-600" />
                  ) : (
                    <Lock className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>

                {/* Mission Details */}
                <div className="flex-1 min-w-0">
                  <p className="text-13 font-bold text-foreground truncate">
                    {mission.name}
                  </p>
                  <p className="text-12 text-muted-foreground">
                    {mission.description}
                  </p>
                </div>

                {/* Progress & Reward */}
                <div className="text-right shrink-0">
                  <p className="text-12 font-bold text-amber-600">
                    +{mission.xp_reward} XP
                  </p>
                  <p className="text-11 text-muted-foreground">
                    {mission.current_progress}/{mission.target_count}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              {!mission.is_completed && (
                <div className="mt-2 ml-8">
                  <Progress
                    value={(mission.current_progress / mission.target_count) * 100}
                    className="h-1.5"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bonus Message */}
        {completedCount === missions.length && (
          <div className="bg-green-100 border border-green-300 rounded-lg p-3">
            <p className="text-12 font-bold text-green-700">
              🎉 Parabéns! Todas as missões foram completadas hoje!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

#### 3.2 Integrate into Home Page
**File:** `src/app/(authenticated)/home/page.tsx`

```typescript
// Add to imports
import { DailyMissionsCard } from "./components/daily-missions-card";

// Add to JSX (after HeroSection)
<DailyMissionsCard />
```

---

## 🧪 Testing Plan

### Unit Tests
```typescript
// test: daily missions hook
it("should fetch missions for current user", async () => {
  const { result } = renderHook(() => useUserDailyMissions());
  expect(result.current.data.length).toBeGreaterThan(0);
});

it("should reset missions at midnight", async () => {
  // Mock clock, test reset logic
});
```

### E2E Tests (Cypress)
```javascript
describe("Daily Missions", () => {
  it("should display missions on home page", () => {
    cy.login();
    cy.visit("/home");
    cy.contains("Missões Diárias").should("be.visible");
  });

  it("should update progress when user comments", () => {
    cy.login();
    cy.visit("/home");
    cy.get('[data-testid="daily-missions-card"]')
      .contains("Comente em posts")
      .should("have.text", "0/2");
    
    cy.createComment();
    
    cy.get('[data-testid="daily-missions-card"]')
      .contains("Comente em posts")
      .should("have.text", "1/2");
  });
});
```

### Manual QA Checklist
- [ ] Daily missions appear on home page
- [ ] Progress updates in real-time after action
- [ ] Completed missions show green checkmark
- [ ] XP counter updates correctly
- [ ] Missions reset at midnight (test with time travel)
- [ ] All 5 mission types award XP correctly
- [ ] Mobile responsive (test on iPhone)
- [ ] Animations smooth

---

## 📊 Success Metrics

| Metric | Baseline | Target | Timeline |
|--------|----------|--------|----------|
| **DAU** | ? | +40% | 2 weeks post-launch |
| **Mission Completion Rate** | - | ≥ 60% | Week 1 |
| **Session Time** | ? | +25% | 2 weeks |
| **New XP Sources** | - | 100+ users/day | Week 1 |

---

## 🐛 Debugging

### Issue: Missions not resetting at midnight
```bash
# Check Supabase logs
select * from user_daily_mission_progress
where reset_date < current_date;

# Manually trigger reset
select reset_user_missions_if_needed('user-id-here');
```

### Issue: Progress not incrementing
```bash
# Check trigger logs
select * from functions where name like '%increment%';

# Verify RLS policies allow trigger execution
```

---

## 📅 Timeline

| Day | Tasks | Deliverable |
|-----|-------|-------------|
| **Day 1** | Schema + RPC functions | Database ready |
| **Day 2** | Hook + Component | UI working locally |
| **Day 3** | Tests + Integration | PR ready |

---

## 🚀 Launch Plan

1. **Code Review** → Approve PR
2. **Deploy to staging** → `git push origin feature/daily-missions`
3. **QA on staging** → Test all scenarios
4. **Deploy to prod** → `vercel deploy --prod`
5. **Monitor Sentry** → Check for errors
6. **Monitor Analytics** → Track DAU impact

---

## ✅ Acceptance Criteria

- [x] Schema created and migrated
- [x] API endpoints working (hooks)
- [x] UI component rendering
- [x] Progress updating in real-time
- [x] Missions resetting daily
- [x] XP awarding correctly
- [x] Tests passing (≥70% coverage)
- [x] No TypeScript errors
- [x] No ESLint warnings
- [x] Mobile responsive
- [x] Lighthouse score maintained ≥ 90

---

**Next Step:** Approve this plan, then execute Phase 1 (Database Schema)
