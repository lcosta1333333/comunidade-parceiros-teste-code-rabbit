"use client";

import React from "react";
import { AppContainer } from "@/components/shared/app-container";
import { 
  HeroSection, 
  JourneyCard, 
  ContinueLearningSection, 
  CommunityHighlightsSection, 
  RecommendationsSection 
} from "./components/dashboard-sections";
import { useHomeState, useHomeJourney } from "./hooks";
import { useAuth } from "@/providers/auth-provider";
import { usePopularPosts } from "./hooks/use-popular-posts";
import { useRecommendedCourses } from "./hooks/use-recommended-courses";
import { getHomeViewState } from "./utils/home-logic";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const { isInitialized } = useAuth();
  const { state: homeState, isLoading: isStateLoading, error: stateError } = useHomeState();
  const { data: cmsJourney, isLoading: isCmsLoading, error: cmsError } = useHomeJourney();
  const { data: popularPosts = [] } = usePopularPosts();
  const { data: recommendedCourses = [] } = useRecommendedCourses();

  const isLoading = !isInitialized || isStateLoading || isCmsLoading;

  if (!isLoading && (stateError || cmsError)) {
    return (
      <AppContainer className="flex items-center justify-center min-h-[60vh]">
        <p className="text-sm text-destructive">
          Erro ao carregar dados. Tente recarregar a página.
        </p>
      </AppContainer>
    );
  }

  if (isLoading) {
    return (
      <AppContainer className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary opacity-20" />
          <p className="text-12 font-bold text-muted-foreground uppercase tracking-widest animate-pulse">
            Sincronizando portal...
          </p>
        </div>
      </AppContainer>
    );
  }

  // Resolve o estado de visualização unificado (Lógica Dinâmica)
  const viewState = getHomeViewState(homeState, cmsJourney || undefined);

  return (
    <AppContainer className="py-8 pb-20 sm:pb-32 flex flex-col gap-6 md:gap-10">
      {/* Hero Header */}
      <HeroSection 
        userName={viewState.hero.userName}
        avatarUrl={viewState.hero.avatarUrl}
        xp={viewState.hero.xp}
        level={viewState.hero.level}
      />

      {/* Main Grid: Journey & Learning */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-10">
        <div className="w-full min-w-0">
           {viewState.journey.milestones.length > 0 && (
             <JourneyCard 
               progress={viewState.journey.progress} 
               milestones={viewState.journey.milestones}
               buttonText={viewState.journey.nextStep.buttonText}
               config={viewState.journey.config}
               nextStepType={viewState.journey.nextStep.type}
             />
           )}
        </div>
        
        <div className="w-full min-w-0">
          <ContinueLearningSection 
            isLoading={isStateLoading}
            courseId={viewState.continueLearning?.id || ""}
            courseName={viewState.continueLearning?.title || "Nenhum curso iniciado"}
            lessonName={viewState.continueLearning?.lesson || "Escolha uma trilha para começar"}
            moduleName={viewState.continueLearning?.module}
            progress={viewState.continueLearning?.progress}
            currentLesson={viewState.continueLearning?.currentLessonIndex}
            totalLessons={viewState.continueLearning?.totalLessons}
          />
        </div>
      </div>

      {/* Social & Content Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-12">
        <div className="w-full min-w-0">
           {popularPosts.length > 0 && <CommunityHighlightsSection posts={popularPosts} />}
        </div>
        <div className="w-full min-w-0">
           {recommendedCourses.length > 0 && <RecommendationsSection courses={recommendedCourses} />}
        </div>
      </div>
    </AppContainer>
  );
}
