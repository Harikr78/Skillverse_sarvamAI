import React, { useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { CompanionPage } from './pages/CompanionPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { InstrumentExplorerPage } from './pages/InstrumentExplorerPage';
import { LabsPage } from './pages/LabsPage';
import { LandingPage } from './pages/LandingPage';
import { MissionControlPage } from './pages/MissionControlPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProjectForgePage } from './pages/ProjectForgePage';
import { SkillDetailPage } from './pages/SkillDetailPage';
import { VisionWorkspacePage } from './pages/VisionWorkspacePage';
import {
  appendActivity,
  clearAllLocalData,
  loadActivities,
  loadAssessments,
  loadForgeStates,
  loadInstrumentProgress,
  loadProfile,
  loadProgress,
  loadProjects,
  loadSimulationRuns,
  saveAssessments,
  saveForgeStates,
  saveInstrumentProgress,
  saveProfile,
  saveProgress,
  saveProjects,
  saveSimulationRuns,
} from './services/storage';
import type { SimulationContextSnapshot, SimulationRunRecord } from './simulation/types';
import type {
  AssessmentAttempt,
  ForgeProjectState,
  InstrumentProgress,
  LearnerProfile,
  LearningCycleStage,
  PageId,
  PortfolioProject,
  SimulationId,
  SkillModule,
  SkillProgress,
  TutorHandoffContext,
  WorldId,
} from './types/skillverse';

export default function App() {
  const [page, setPage] = useState<PageId>('landing');
  const [profile, setProfile] = useState<LearnerProfile | null>(() => loadProfile());
  const [progress, setProgress] = useState<Record<string, SkillProgress>>(() => loadProgress());
  const [assessments, setAssessments] = useState<AssessmentAttempt[]>(() => loadAssessments());
  const [projects, setProjects] = useState<PortfolioProject[]>(() => loadProjects());
  const [simulationRuns, setSimulationRuns] = useState<SimulationRunRecord[]>(() =>
    loadSimulationRuns()
  );
  const [forgeStates, setForgeStates] = useState<Record<string, ForgeProjectState>>(() =>
    loadForgeStates()
  );
  const [instrumentProgress, setInstrumentProgress] = useState<Record<string, InstrumentProgress>>(
    () => loadInstrumentProgress()
  );
  const [activities, setActivities] = useState(() => loadActivities());
  const [worldFilter, setWorldFilter] = useState<WorldId | 'all'>('all');
  const [selectedSkill, setSelectedSkill] = useState<SkillModule | null>(null);
  const [activeLab, setActiveLab] = useState<SimulationId>('pcr');
  const [activeChallengeId, setActiveChallengeId] = useState<string | undefined>(undefined);
  const [reopenArtworkUrl, setReopenArtworkUrl] = useState<string | null>(null);
  const [tutorHandoff, setTutorHandoff] = useState<TutorHandoffContext | null>(null);

  const handleNavigate = (nextPage: PageId) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProfile = (next: LearnerProfile) => {
    setProfile(next);
    saveProfile(next);
    setActivities(
      appendActivity({
        title: `Updated learner profile (${next.discipline} · ${next.level} · ${next.languageLabel})`,
        type: 'profile',
      })
    );
    handleNavigate('dashboard');
  };

  const handleSelectSkill = (skill: SkillModule) => {
    setSelectedSkill(skill);
    handleNavigate('skill-detail');
  };

  const handleExploreWorld = (world: WorldId) => {
    setWorldFilter(world);
    handleNavigate('explore');
  };

  const handleLaunchLab = (simId: SimulationId, challengeId?: string) => {
    setReopenArtworkUrl(null);
    setActiveLab(simId);
    setActiveChallengeId(challengeId);
    handleNavigate('labs');
  };

  const ensureProgress = (skillId: string): SkillProgress =>
    progress[skillId] || {
      skillId,
      completedStages: [],
      completed: false,
      lastUpdated: new Date().toISOString(),
    };

  const handleToggleStage = (skillId: string, stage: LearningCycleStage) => {
    const existing = ensureProgress(skillId);
    const alreadyDone = existing.completedStages.includes(stage);
    const completedStages = alreadyDone
      ? existing.completedStages.filter((s) => s !== stage)
      : [...existing.completedStages, stage];

    const updated: Record<string, SkillProgress> = {
      ...progress,
      [skillId]: {
        ...existing,
        completedStages,
        lastUpdated: new Date().toISOString(),
      },
    };
    setProgress(updated);
    saveProgress(updated);
  };

  const handleCompleteAssessment = (
    skillId: string,
    skillTitle: string,
    score: number,
    correctCount: number,
    totalCount: number
  ) => {
    const now = new Date().toISOString();
    const existing = ensureProgress(skillId);
    const stages = existing.completedStages.includes('ASSESS')
      ? existing.completedStages
      : [...existing.completedStages, 'ASSESS' as LearningCycleStage];

    const updatedProgress: Record<string, SkillProgress> = {
      ...progress,
      [skillId]: {
        ...existing,
        completedStages: stages,
        assessmentScore: score,
        lastAttemptAt: now,
        completed: score >= 100 || existing.completed,
        lastUpdated: now,
      },
    };
    setProgress(updatedProgress);
    saveProgress(updatedProgress);

    const attempt: AssessmentAttempt = {
      id: `${Date.now()}`,
      skillId,
      skillTitle,
      score,
      correctCount,
      totalCount,
      timestamp: now,
    };
    const nextAssessments = [attempt, ...assessments];
    setAssessments(nextAssessments);
    saveAssessments(nextAssessments);

    setActivities(
      appendActivity({
        title: `Assessment: ${skillTitle} — ${correctCount}/${totalCount} (${score}%)`,
        type: 'assessment',
      })
    );
  };

  const handleSaveReflection = (skillId: string, skillTitle: string, note: string) => {
    const existing = ensureProgress(skillId);
    const stages = existing.completedStages.includes('REFLECT')
      ? existing.completedStages
      : [...existing.completedStages, 'REFLECT' as LearningCycleStage];

    const updated: Record<string, SkillProgress> = {
      ...progress,
      [skillId]: {
        ...existing,
        completedStages: stages,
        reflectionNote: note,
        lastUpdated: new Date().toISOString(),
      },
    };
    setProgress(updated);
    saveProgress(updated);
    setActivities(
      appendActivity({ title: `Saved reflection on ${skillTitle}`, type: 'reflection' })
    );
  };

  const handleSubmitModuleProject = (skill: SkillModule, note: string) => {
    const existing = ensureProgress(skill.id);
    const stages = existing.completedStages.includes('CREATE')
      ? existing.completedStages
      : [...existing.completedStages, 'CREATE' as LearningCycleStage];

    const updated: Record<string, SkillProgress> = {
      ...progress,
      [skill.id]: {
        ...existing,
        completedStages: stages,
        projectSubmitted: true,
        projectNote: note,
        lastUpdated: new Date().toISOString(),
      },
    };
    setProgress(updated);
    saveProgress(updated);

    const project: PortfolioProject = {
      id: `${Date.now()}`,
      title: skill.createBrief.title,
      world: skill.world,
      description: note,
      artifactType: 'Module Project',
      verificationType: 'Simulated',
      status: 'Completed',
      createdAt: new Date().toISOString(),
    };
    const nextProjects = [project, ...projects];
    setProjects(nextProjects);
    saveProjects(nextProjects);
    setActivities(
      appendActivity({ title: `Saved project: ${skill.createBrief.title}`, type: 'project' })
    );
  };

  const handleLogLabOutcome = (payload: {
    title: string;
    artifactType: PortfolioProject['artifactType'];
    status?: PortfolioProject['status'];
    metricsSummary?: string;
    challengeName?: string;
    imageDataUrl?: string;
    runRecord?: Omit<SimulationRunRecord, 'id' | 'timestamp'>;
  }) => {
    const now = new Date().toISOString();
    const newProj: PortfolioProject = {
      id: `${Date.now()}`,
      title: payload.title,
      world: payload.artifactType === 'Creative Sketch' ? 'creative' : 'engineering',
      description: payload.title,
      artifactType: payload.artifactType,
      verificationType: 'Simulated',
      status: payload.status,
      metricsSummary: payload.metricsSummary,
      challengeName: payload.challengeName,
      imageDataUrl: payload.imageDataUrl,
      createdAt: now,
    };
    const nextProjects = [newProj, ...projects];
    setProjects(nextProjects);
    saveProjects(nextProjects);

    if (payload.runRecord) {
      const nextRuns: SimulationRunRecord[] = [
        {
          ...payload.runRecord,
          id: `${Date.now()}-run`,
          timestamp: now,
        },
        ...simulationRuns,
      ];
      setSimulationRuns(nextRuns);
      saveSimulationRuns(nextRuns);
    }

    setActivities(appendActivity({ title: payload.title, type: 'simulation' }));
  };

  const handleAskTutorFromLab = (snapshot: SimulationContextSnapshot) => {
    setTutorHandoff({
      skillTitle: `${snapshot.labName} — ${snapshot.challengeTitle}`,
      stage: snapshot.errorsDetected.length > 0 ? 'TROUBLESHOOT' : 'PRACTISE',
      simulationContext: snapshot,
    });
    handleNavigate('companion');
  };

  const handleDeleteArtwork = (id: string) => {
    const next = projects.filter((p) => p.id !== id);
    setProjects(next);
    saveProjects(next);
  };

  const handleSaveForgeState = (next: ForgeProjectState) => {
    const updated = { ...forgeStates, [next.projectId]: next };
    setForgeStates(updated);
    saveForgeStates(updated);
  };

  const handleUpdateInstrumentProgress = (next: InstrumentProgress) => {
    const updated = { ...instrumentProgress, [next.instrumentId]: next };
    setInstrumentProgress(updated);
    saveInstrumentProgress(updated);
  };

  const handleClearAllData = () => {
    clearAllLocalData();
    setProfile(null);
    setProgress({});
    setAssessments([]);
    setProjects([]);
    setSimulationRuns([]);
    setForgeStates({});
    setInstrumentProgress({});
    setActivities([]);
    setSelectedSkill(null);
    handleNavigate('landing');
  };

  const savedDrawings = projects.filter((p) => p.artifactType === 'Creative Sketch');

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-100 flex flex-col">
      <Navbar currentPage={page} onNavigate={handleNavigate} profile={profile} />

      <main className="flex-1">
        {page === 'landing' && (
          <LandingPage
            onStartLearning={() => handleNavigate(profile ? 'dashboard' : 'onboarding')}
            onExploreWorld={handleExploreWorld}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'onboarding' && (
          <OnboardingPage initialProfile={profile} onSaveProfile={handleSaveProfile} />
        )}

        {page === 'dashboard' && (
          <DashboardPage
            profile={profile}
            progress={progress}
            assessments={assessments}
            simulationRuns={simulationRuns}
            projects={projects}
            forgeStates={forgeStates}
            activities={activities}
            onNavigate={handleNavigate}
            onSelectSkill={handleSelectSkill}
            onExploreWorld={handleExploreWorld}
            onLaunchLab={handleLaunchLab}
          />
        )}

        {page === 'missions' && (
          <MissionControlPage
            simulationRuns={simulationRuns}
            onLaunchMission={handleLaunchLab}
            onSelectSkill={handleSelectSkill}
            onAskInstructor={(mission) => {
              setTutorHandoff({
                skillId: mission.linkedSkillIds[0],
                skillTitle: `${mission.code}: ${mission.title}`,
                stage: 'PRACTISE',
                note: `Mission brief: ${mission.problemStatement}`,
              });
              handleNavigate('companion');
            }}
          />
        )}

        {page === 'instruments' && (
          <InstrumentExplorerPage
            instrumentProgress={instrumentProgress}
            onUpdateProgress={handleUpdateInstrumentProgress}
            onOpenLab={(simId) => handleLaunchLab(simId)}
          />
        )}

        {page === 'forge' && (
          <ProjectForgePage
            forgeStates={forgeStates}
            onSaveForgeState={handleSaveForgeState}
            onLaunchSimulation={handleLaunchLab}
            onSelectSkill={handleSelectSkill}
          />
        )}

        {page === 'vision' && (
          <VisionWorkspacePage
            profile={profile}
            onSelectSkill={handleSelectSkill}
            onLogActivity={(title) =>
              setActivities(appendActivity({ title, type: 'ai-tutor' }))
            }
          />
        )}

        {page === 'explore' && (
          <ExplorePage
            key={worldFilter}
            initialWorld={worldFilter}
            progress={progress}
            onSelectSkill={handleSelectSkill}
          />
        )}

        {page === 'skill-detail' && selectedSkill && (
          <SkillDetailPage
            skill={selectedSkill}
            progress={progress[selectedSkill.id]}
            onBack={() => handleNavigate('explore')}
            onToggleStage={handleToggleStage}
            onCompleteAssessment={handleCompleteAssessment}
            onSaveReflection={handleSaveReflection}
            onSubmitProject={handleSubmitModuleProject}
            onOpenLab={(simId) => handleLaunchLab(simId)}
            onAskTutor={(ctx) => {
              setTutorHandoff(ctx);
              handleNavigate('companion');
            }}
          />
        )}

        {page === 'labs' && (
          <LabsPage
            key={`${activeLab}-${activeChallengeId || 'default'}-${reopenArtworkUrl ? 'edit' : 'fresh'}`}
            initialLab={activeLab}
            initialChallengeId={activeChallengeId}
            initialArtworkUrl={reopenArtworkUrl}
            savedDrawings={savedDrawings}
            onLogLabOutcome={handleLogLabOutcome}
            onDeleteArtwork={handleDeleteArtwork}
            onAskTutorFromLab={handleAskTutorFromLab}
          />
        )}

        {page === 'companion' && (
          <CompanionPage
            profile={profile}
            handoff={tutorHandoff}
            simulationRuns={simulationRuns}
            onLogTutorUse={(summary) =>
              setActivities(appendActivity({ title: summary, type: 'ai-tutor' }))
            }
          />
        )}

        {page === 'portfolio' && (
          <PortfolioPage
            progress={progress}
            assessments={assessments}
            projects={projects}
            simulationRuns={simulationRuns}
            activities={activities}
            onNavigate={handleNavigate}
            onSelectSkill={handleSelectSkill}
            onReopenArtwork={(url) => {
              setReopenArtworkUrl(url);
              setActiveLab('drawing');
              handleNavigate('labs');
            }}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
