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

/**
 * Novo formato vindo da campaignsApi
 */
import { Campaign, Mission, MissionSubmission } from "@/features/campaigns/types";

export type ActiveCampaign = Campaign & {
  missions: (Mission & {
    completed?: boolean;
    latest_submission?: MissionSubmission | null;
    submissions_count?: number;
  })[];
};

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
    raw?: ActiveCampaign | null; // Dados brutos para o modal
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
export function getHomeViewState(
  state: HomeState, 
  activeCampaign?: ActiveCampaign | null
): HomeViewState {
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

  if (activeCampaign && activeCampaign.missions?.length > 0) {
    // 1. Encontrar o primeiro incompleto (Aqui simplificamos, mas no futuro cruzaremos com submissions)
    // Por enquanto, apenas listamos as missões como milestones
    milestones = activeCampaign.missions.map((mission, index) => ({
      id: mission.id,
      label: mission.title,
      // Temporariamente false até termos a query de submissions integrada no home-state
      completed: false, 
      isCurrent: index === 0 // Mock: primeira missão é a atual
    }));
  } else {
    // Fallback Legado (Se não houver campanha ativa)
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

  // Calcular progresso da jornada (0–100)
  const doneCount = milestones.filter((m) => m.completed).length;
  const totalSteps = Math.max(1, milestones.length);
  const journeyProgress = Math.min(100, Math.round((doneCount / totalSteps) * 100));

  // Determinar o próximo passo (CTA)
  let nextStep: { type: NextStepType; buttonText: string };

  if (activeCampaign) {
     nextStep = { 
       type: "JOURNEY", 
       buttonText: "Ver detalhes da campanha" 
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
      config: activeCampaign ? {
        id: activeCampaign.id,
        title: activeCampaign.name,
        description: activeCampaign.description || "",
        badge_label: "CAMPANHA ATIVA",
        cta_label: "Ver Campanha",
        cta_link: "#",
        cta_enabled: true,
        total_steps: activeCampaign.missions.length,
        steps: activeCampaign.missions.map(m => ({ label: m.title, milestone_id: m.id })),
        is_active: true
      } : undefined,
      raw: activeCampaign,
      progress: journeyProgress,
      milestones,
      nextStep,
    },
  };
}
