// ==========================================
// home-logic.ts
// Tipos e lógica de resolução de visualização da Home.
// Mantém a UI desacoplada da lógica de estado.
// ==========================================

export interface CurrentCourse {
  id: string;
  title: string;
  module?: string;
  lesson: string;
  progress: number;
  currentLessonIndex?: number;
  totalLessons?: number;
}

export interface HomeState {
  userName: string;
  avatarUrl?: string;
  xp?: number;
  progress?: number;
  hasCourseInProgress: boolean;
  hasStartedCourse: boolean;
  hasPosted: boolean;
  hasCommented: boolean;
  currentCourse?: CurrentCourse;
}

export interface Milestone {
  id: string;
  label: string;
  completed: boolean;
  isCurrent: boolean;
}

export interface HomeJourneyConfig {
  id: string;
  badge_label: string;
  title: string;
  description: string;
  cta_label: string;
  cta_link: string;
  cta_enabled: boolean;
  total_steps: number;
  steps: Array<{
    label: string;
    milestone_id: string;
  }>;
  is_active: boolean;
}

export interface UserLevel {
  id: number;
  label: string;
  min_pts: number;
  next_pts?: number;
}

export type NextStepType = "POST" | "COURSE" | "COMMENT" | "JOURNEY";

export interface HomeViewState {
  hero: {
    userName: string;
    avatarUrl?: string;
    xp?: number;
    level: UserLevel;
  };
  showContinueLearning: boolean;
  continueLearning?: CurrentCourse;
  journey: {
    config?: HomeJourneyConfig; // Dados dinâmicos do CMS
    progress: number;
    milestones: Milestone[];
    nextStep: {
      type: NextStepType;
      buttonText: string;
    };
  };
}

import { RANK_LEVELS, getUserLevel, getNextLevel } from "@/config/rank-levels";

/**
 * Resolve o estado de visualização da Home baseado no estado do usuário.
 * Centraliza toda a lógica condicional em um lugar testável.
 */
export function getHomeViewState(state: HomeState, cmsJourney?: HomeJourneyConfig): HomeViewState {
  // Proteção contra estado nulo
  if (!state) {
    return {
      hero: { userName: "Membro", xp: 0, level: { id: 1, label: RANK_LEVELS[0].label, min_pts: 0 } },
      showContinueLearning: false,
      journey: { progress: 0, milestones: [], nextStep: { type: "COURSE", buttonText: "Carregando..." } }
    };
  }

  // Função auxiliar para verificar completude de metas
  const checkCompleted = (id: string, s: HomeState) => {
    switch (id) {
      case 'course': return !!s.hasStartedCourse;
      case 'post': return !!s.hasPosted;
      case 'comment': return !!s.hasCommented;
      default: return false;
    }
  };

  // Calcular Nível Atual usando fonte centralizada
  const xpValue = state?.xp ?? 0;
  const currentLevel = getUserLevel(xpValue) || RANK_LEVELS[0];
  const nextLevel = getNextLevel(xpValue);

  // Mapear Milestones
  let milestones: Milestone[] = [];

  if (cmsJourney && cmsJourney.steps?.length > 0) {
    // 1. Encontrar o primeiro passo incompleto (O(N))
    const firstIncompleteIndex = cmsJourney.steps.findIndex(step => !checkCompleted(step.milestone_id, state));
    
    // 2. Mapear metas (O(N))
    milestones = cmsJourney.steps.map((step, index) => ({
      id: step.milestone_id,
      label: step.label,
      completed: checkCompleted(step.milestone_id, state),
      isCurrent: index === firstIncompleteIndex
    }));
  } else {
    // Fallback Legado
    const legacySteps = [
      { id: 'course', label: "Começar um curso" },
      { id: 'post', label: "Criar uma publicação" },
      { id: 'comment', label: "Comentar em um post" }
    ];
    
    const firstIncompleteIndex = legacySteps.findIndex(step => !checkCompleted(step.id, state));
    
    milestones = legacySteps.map((step, index) => ({
      id: step.id,
      label: step.label,
      completed: checkCompleted(step.id, state),
      isCurrent: index === firstIncompleteIndex
    }));
  }

  // Calcular progresso da jornada (0–100) com proteção contra divisão por zero
  const doneCount = milestones.filter((m) => m.completed).length;
  const totalSteps = Math.max(1, cmsJourney?.total_steps || milestones.length);
  const journeyProgress = Math.min(100, Math.round((doneCount / totalSteps) * 100));

  // Determinar o próximo passo (CTA)
  let nextStep: { type: NextStepType; buttonText: string };

  if (cmsJourney && cmsJourney.cta_enabled) {
     nextStep = { 
       type: "JOURNEY", 
       buttonText: cmsJourney.cta_label 
     };
  } else {
    if (!state?.hasStartedCourse) {
      nextStep = { type: "COURSE", buttonText: "Ver cursos disponíveis" };
    } else if (!state?.hasPosted) {
      nextStep = { type: "POST", buttonText: "Criar primeiro post" };
    } else if (!state?.hasCommented) {
      nextStep = { type: "COMMENT", buttonText: "Comentar em um post" };
    } else {
      nextStep = { type: "JOURNEY", buttonText: "Explorar mais cursos" };
    }
  }

  return {
    hero: {
      userName: state?.userName || "...",
      avatarUrl: state?.avatarUrl,
      xp: state?.xp,
      level: {
        ...currentLevel,
        next_pts: nextLevel?.min_pts
      }
    },
    showContinueLearning: !!state?.hasCourseInProgress && !!state?.currentCourse,
    continueLearning: state?.currentCourse,
    journey: {
      config: cmsJourney,
      progress: journeyProgress,
      milestones,
      nextStep,
    },
  };
}
