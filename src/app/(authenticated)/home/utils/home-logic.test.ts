import { getHomeViewState, HomeState } from './home-logic';
import { ActiveCampaign } from './home-logic';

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

  it('deve lidar com campanha dinâmica do CMS', () => {
    const activeCampaign: ActiveCampaign = {
      id: "j1",
      name: "Boas vindas",
      description: "Comece agora",
      start_date: new Date().toISOString(),
      end_date: new Date().toISOString(),
      status: "active",
      rules_text: "Bora!",
      banner_url: null,
      show_ranking: true,
      created_at: new Date().toISOString(),
      missions: [
        { 
          id: "m1", 
          title: "Primeiro", 
          description: "Missão 1", 
          campaign_id: "j1", 
          xp_reward: 100, 
          validation_type: 'manual', 
          proof_required: false, 
          proof_type: null, 
          max_completions: null, 
          order: 0, 
          status: 'active', 
          allow_resubmission: false,
          max_resubmissions: 0,
          created_at: new Date().toISOString() 
        },
        { 
          id: "m2", 
          title: "Segundo", 
          description: "Missão 2", 
          campaign_id: "j1", 
          xp_reward: 100, 
          validation_type: 'manual', 
          proof_required: false, 
          proof_type: null, 
          max_completions: null, 
          order: 1, 
          status: 'active', 
          allow_resubmission: false,
          max_resubmissions: 0,
          created_at: new Date().toISOString() 
        }
      ]
    };

    const state: HomeState = { ...baseState, hasStartedCourse: true };
    const view = getHomeViewState(state, activeCampaign);

    expect(view.journey.milestones).toHaveLength(2);
    expect(view.journey.progress).toBe(0); // 0 de 2 (missions default to not completed in logic)
    expect(view.journey.nextStep.buttonText).toBe("Ver detalhes da campanha");
  });
});
