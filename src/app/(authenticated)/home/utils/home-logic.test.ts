import { getHomeViewState, HomeState, HomeJourneyConfig } from './home-logic';

describe('getHomeViewState', () => {
  const baseState: HomeState = {
    userName: "John Doe",
    xp: 0,
    progress: 0,
    hasCourseInProgress: false,
    hasStartedCourse: false,
    hasPosted: false,
    hasCommented: false
  };

  it('deve retornar estado inicial quando o usuário não tem progresso', () => {
    const view = getHomeViewState(baseState);
    expect(view.journey.progress).toBe(0);
    expect(view.journey.milestones[0].isCurrent).toBe(true);
    expect(view.journey.nextStep.type).toBe("COURSE");
  });

  it('deve calcular progresso corretamente (1/3)', () => {
    const state: HomeState = { ...baseState, hasStartedCourse: true };
    const view = getHomeViewState(state);
    expect(view.journey.progress).toBe(33);
    expect(view.journey.milestones[0].completed).toBe(true);
    expect(view.journey.milestones[1].isCurrent).toBe(true);
    expect(view.journey.nextStep.type).toBe("POST");
  });

  it('deve lidar com jornada dinâmica do CMS', () => {
    const cmsJourney: HomeJourneyConfig = {
      id: "j1",
      badge_label: "Iniciante",
      title: "Boas vindas",
      description: "Comece agora",
      cta_label: "Bora!",
      cta_link: "/bora",
      cta_enabled: true,
      total_steps: 2,
      steps: [
        { label: "Primeiro", milestone_id: "course" },
        { label: "Segundo", milestone_id: "post" }
      ],
      is_active: true
    };

    const state: HomeState = { ...baseState, hasStartedCourse: true };
    const view = getHomeViewState(state, cmsJourney);

    expect(view.journey.milestones).toHaveLength(2);
    expect(view.journey.progress).toBe(50); // 1 de 2
    expect(view.journey.nextStep.buttonText).toBe("Bora!");
  });

  it('deve proteger contra divisão por zero se a jornada não tiver passos', () => {
    const cmsJourney: HomeJourneyConfig = {
      id: "empty",
      badge_label: "",
      title: "",
      description: "",
      cta_label: "",
      cta_link: "",
      cta_enabled: false,
      total_steps: 0,
      steps: [],
      is_active: true
    };
    
    const view = getHomeViewState(baseState, cmsJourney);
    expect(view.journey.progress).toBe(0);
  });
});
