import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar, type NotificationItem } from './components/Navbar';
import { ALL_COURSES } from './data/courses';
import { CompanionPage } from './pages/CompanionPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorePage } from './pages/ExplorePage';
import { InstrumentExplorerPage } from './pages/InstrumentExplorerPage';
import { LabsPage } from './pages/LabsPage';
import { LandingPage } from './pages/LandingPage';
import { MissionControlPage } from './pages/MissionControlPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProgressPage } from './pages/ProgressPage';
import { ProjectForgePage } from './pages/ProjectForgePage';
import { SettingsPage } from './pages/SettingsPage';
import { SkillDetailPage } from './pages/SkillDetailPage';
import { VisionWorkspacePage } from './pages/VisionWorkspacePage';
import {
  deleteAllUserCloudData,
  deleteNoteFromCloud,
  deleteProjectFromCloud,
  deleteSimulationSessionFromCloud,
  loadAllCloudData,
  saveActivityToCloud,
  saveAssessmentRecordToCloud,
  saveConversationToCloud,
  saveCourseProgressToCloud,
  saveForgeStateToCloud,
  saveInstrumentProgressToCloud,
  saveNoteToCloud,
  saveProfileToCloud,
  saveProjectToCloud,
  saveSimulationRunToCloud,
  saveSimulationSessionToCloud,
  saveSkillProgressToCloud,
  type SyncState,
} from './services/cloudSync';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './services/firebase';
import {
  appendActivity,
  clearAllLocalData,
  loadActivities,
  loadAssessments,
  loadConversations,
  loadCourseProgress,
  loadDiagnostics,
  loadForgeStates,
  loadInstrumentProgress,
  loadNotes,
  loadProfile,
  loadProgress,
  loadProjects,
  loadSimulationRuns,
  loadSimulationSessions,
  saveAssessments,
  saveCourseProgress,
  saveDiagnostics,
  saveForgeStates,
  saveInstrumentProgress,
  saveNotes,
  saveProfile,
  saveProgress,
  saveProjects,
  saveSimulationRuns,
  saveSimulationSessions,
} from './services/storage';
import type {
  SimulationContextSnapshot,
  SimulationRunRecord,
  SimulationSessionRecord,
} from './simulation/types';
import type {
  ActivityItem,
  AssessmentAttempt,
  CourseProgress,
  DiagnosticAttempt,
  ForgeProjectState,
  InstrumentProgress,
  LearnerProfile,
  LearningCycleStage,
  LearningNote,
  PageId,
  PortfolioProject,
  SimulationId,
  SkillModule,
  SkillProgress,
  TutorConversation,
  TutorHandoffContext,
  WorldId,
} from './types/skillverse';

function AppInner() {
  const [page, setPage] = useState<PageId>(() => (loadProfile() ? 'dashboard' : 'landing'));
  const [profile, setProfile] = useState<LearnerProfile | null>(() => loadProfile());
  const [progress, setProgress] = useState<Record<string, SkillProgress>>(() => loadProgress());
  const [courseProgress, setCourseProgress] = useState<Record<string, CourseProgress>>(() =>
    loadCourseProgress()
  );
  const [diagnostics, setDiagnostics] = useState<DiagnosticAttempt[]>(() => loadDiagnostics());
  const [notes, setNotes] = useState<LearningNote[]>(() => loadNotes());
  const [assessments, setAssessments] = useState<AssessmentAttempt[]>(() => loadAssessments());
  const [projects, setProjects] = useState<PortfolioProject[]>(() => loadProjects());
  const [simulationRuns, setSimulationRuns] = useState<SimulationRunRecord[]>(() =>
    loadSimulationRuns()
  );
  const [simulationSessions, setSimulationSessions] = useState<SimulationSessionRecord[]>(() =>
    loadSimulationSessions()
  );
  const [conversations, setConversations] = useState<TutorConversation[]>(() =>
    loadConversations()
  );
  const [forgeStates, setForgeStates] = useState<Record<string, ForgeProjectState>>(() =>
    loadForgeStates()
  );
  const [instrumentProgress, setInstrumentProgress] = useState<Record<string, InstrumentProgress>>(
    () => loadInstrumentProgress()
  );
  const [activities, setActivities] = useState<ActivityItem[]>(() => loadActivities());
  const [worldFilter, setWorldFilter] = useState<WorldId | 'all'>('all');
  const [selectedSkill, setSelectedSkill] = useState<SkillModule | null>(null);
  const [activeLab, setActiveLab] = useState<SimulationId>('pcr');
  const [activeChallengeId, setActiveChallengeId] = useState<string | undefined>(undefined);
  const [reopenSession, setReopenSession] = useState<SimulationSessionRecord | null>(null);
  const [reopenArtworkUrl, setReopenArtworkUrl] = useState<string | null>(null);
  const [tutorHandoff, setTutorHandoff] = useState<TutorHandoffContext | null>(null);

  // Firebase Auth & Sync state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('local-only');
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setSyncState('local-only');
        setLastSyncError(null);
        return;
      }
      setSyncState('syncing');
      setLastSyncError(null);
      try {
        const cloud = await loadAllCloudData(user.uid);
        if (cloud.profile) {
          setProfile(cloud.profile);
          saveProfile(cloud.profile);
        }
        if (Object.keys(cloud.progress).length > 0) {
          setProgress(cloud.progress);
          saveProgress(cloud.progress);
        }
        if (Object.keys(cloud.courseProgress).length > 0) {
          setCourseProgress(cloud.courseProgress);
          saveCourseProgress(cloud.courseProgress);
        }
        if (cloud.simulationSessions.length > 0) {
          setSimulationSessions(cloud.simulationSessions);
          saveSimulationSessions(cloud.simulationSessions);
        }
        if (cloud.simulationRuns.length > 0) {
          setSimulationRuns(cloud.simulationRuns);
          saveSimulationRuns(cloud.simulationRuns);
        }
        if (cloud.assessments.length > 0) {
          setAssessments(cloud.assessments);
          saveAssessments(cloud.assessments);
        }
        if (cloud.diagnostics.length > 0) {
          setDiagnostics(cloud.diagnostics);
          saveDiagnostics(cloud.diagnostics);
        }
        if (cloud.conversations.length > 0) {
          setConversations(cloud.conversations);
        }
        if (cloud.notes.length > 0) {
          setNotes(cloud.notes);
          saveNotes(cloud.notes);
        }
        if (cloud.projects.length > 0) {
          setProjects((prev) => {
            const localImgMap = new Map(
              prev.filter((p) => p.imageDataUrl).map((p) => [p.id, p.imageDataUrl])
            );
            const merged = cloud.projects.map((p) => ({
              ...p,
              imageDataUrl: localImgMap.get(p.id),
            }));
            saveProjects(merged);
            return merged;
          });
        }
        if (Object.keys(cloud.forgeStates).length > 0) {
          setForgeStates(cloud.forgeStates);
          saveForgeStates(cloud.forgeStates);
        }
        if (Object.keys(cloud.instrumentProgress).length > 0) {
          setInstrumentProgress(cloud.instrumentProgress);
          saveInstrumentProgress(cloud.instrumentProgress);
        }
        if (cloud.activities.length > 0) {
          setActivities(cloud.activities);
        }
        setSyncState('synced');
      } catch (err) {
        setSyncState('error');
        setLastSyncError(
          err instanceof Error
            ? 'Could not sync with cloud right now. Local changes are kept on this device.'
            : 'Cloud sync unavailable.'
        );
      }
    });
    return unsub;
  }, []);

  const syncTask = (fn: (uid: string) => Promise<void>) => {
    const uid = authUser?.uid;
    if (!uid) return;
    setSyncState('syncing');
    setLastSyncError(null);
    fn(uid)
      .then(() => setSyncState('synced'))
      .catch(() => {
        setSyncState('error');
        setLastSyncError('A cloud save failed. Check your connection; your work is saved locally.');
      });
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      setSyncState('error');
      setLastSyncError(
        err instanceof Error ? `Sign-in failed: ${err.message}` : 'Google sign-in was cancelled.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setSyncState('local-only');
  };

  const extraCourseOptions = useMemo(
    () => ALL_COURSES.map((c) => ({ id: c.id, title: c.title, subField: c.subField })),
    []
  );

  // Genuine, non-manipulative notifications derived from actual learner state
  const notifications = useMemo<NotificationItem[]>(() => {
    if (profile?.notificationsEnabled === false) return [];
    const list: NotificationItem[] = [];
    if (syncState === 'error' && lastSyncError) {
      list.push({
        id: 'sync-error',
        title: 'Cloud sync needs attention',
        detail: lastSyncError,
        actionPage: 'settings',
        tone: 'warning',
      });
    }
    if (simulationSessions.length > 0) {
      const latest = simulationSessions[0];
      list.push({
        id: `session-${latest.id}`,
        title: 'Resume your last session',
        detail: `${latest.title} (${latest.summary})`,
        actionPage: 'progress',
        tone: 'info',
      });
    }
    const lowAssessment = assessments.find((a) => a.score < 70);
    if (lowAssessment) {
      list.push({
        id: `assess-${lowAssessment.id}`,
        title: `Review opportunity: ${lowAssessment.skillTitle}`,
        detail: `Last score was ${lowAssessment.score}%. Revisit concepts calmly in My Progress.`,
        actionPage: 'progress',
        tone: 'warning',
      });
    }
    return list;
  }, [profile?.notificationsEnabled, syncState, lastSyncError, simulationSessions, assessments]);

  const handleNavigate = (nextPage: PageId) => {
    if (nextPage === 'companion') {
      setConversations(loadConversations());
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const recordActivity = (title: string, type: ActivityItem['type']) => {
    const updated = appendActivity({ title, type });
    setActivities(updated);
    if (updated[0]) {
      syncTask((uid) => saveActivityToCloud(uid, updated[0]));
    }
  };

  const handleSaveProfile = (
    next: LearnerProfile,
    initialDiagnostics?: DiagnosticAttempt[],
    navigateAfter = true
  ) => {
    setProfile(next);
    saveProfile(next);
    syncTask((uid) => saveProfileToCloud(uid, next, authUser?.email));
    if (initialDiagnostics && initialDiagnostics.length > 0) {
      const merged = [...initialDiagnostics, ...diagnostics];
      setDiagnostics(merged);
      saveDiagnostics(merged);
      initialDiagnostics.forEach((d) =>
        syncTask((uid) =>
          saveAssessmentRecordToCloud(uid, {
            id: d.id,
            kind: 'diagnostic',
            skillId: d.courseId,
            skillTitle: d.courseTitle,
            score: d.score,
            correctCount: d.correctCount,
            totalCount: d.totalCount,
            passed: d.passed,
            weakTopics: d.weakTopics,
          })
        )
      );
    }
    recordActivity(`Updated profile (${next.discipline} · ${next.level})`, 'profile');
    if (navigateAfter) handleNavigate('dashboard');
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
    setReopenSession(null);
    setActiveLab(simId);
    setActiveChallengeId(challengeId);
    handleNavigate('labs');
  };

  const handleReopenSession = (session: SimulationSessionRecord) => {
    setReopenArtworkUrl(null);
    setReopenSession(session);
    setActiveLab(session.labId);
    setActiveChallengeId(session.challengeId || undefined);
    handleNavigate('labs');
  };

  const handleSaveSession = (session: SimulationSessionRecord) => {
    const next = [session, ...simulationSessions.filter((s) => s.id !== session.id)].slice(0, 40);
    setSimulationSessions(next);
    saveSimulationSessions(next);
    syncTask((uid) => saveSimulationSessionToCloud(uid, session));
    recordActivity(`Saved simulation session: ${session.title}`, 'simulation');
  };

  const handleDeleteSession = (id: string) => {
    const next = simulationSessions.filter((s) => s.id !== id);
    setSimulationSessions(next);
    saveSimulationSessions(next);
    syncTask((uid) => deleteSimulationSessionFromCloud(uid, id));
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

    const entry: SkillProgress = {
      ...existing,
      completedStages,
      lastUpdated: new Date().toISOString(),
    };
    const updated = { ...progress, [skillId]: entry };
    setProgress(updated);
    saveProgress(updated);
    syncTask((uid) => saveSkillProgressToCloud(uid, entry));
  };

  const handleUpdateCourseProgress = (next: CourseProgress) => {
    const updated = { ...courseProgress, [next.courseId]: next };
    setCourseProgress(updated);
    saveCourseProgress(updated);
    syncTask((uid) => saveCourseProgressToCloud(uid, next));
  };

  const handleSaveDiagnostic = (attempt: DiagnosticAttempt) => {
    const next = [attempt, ...diagnostics];
    setDiagnostics(next);
    saveDiagnostics(next);
    syncTask((uid) =>
      saveAssessmentRecordToCloud(uid, {
        id: attempt.id,
        kind: 'diagnostic',
        skillId: attempt.courseId,
        skillTitle: attempt.courseTitle,
        score: attempt.score,
        correctCount: attempt.correctCount,
        totalCount: attempt.totalCount,
        passed: attempt.passed,
        weakTopics: attempt.weakTopics,
      })
    );
    recordActivity(`Diagnostic: ${attempt.courseTitle} — ${attempt.score}%`, 'diagnostic');
  };

  const handleAddNote = (payload: {
    title: string;
    content: string;
    courseId?: string;
    courseTitle?: string;
    source?: LearningNote['source'];
  }) => {
    const entry: LearningNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: payload.title,
      content: payload.content,
      courseId: payload.courseId,
      courseTitle: payload.courseTitle,
      source: payload.source || 'manual',
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...notes];
    setNotes(next);
    saveNotes(next);
    syncTask((uid) => saveNoteToCloud(uid, entry));
    recordActivity(`Saved note: ${payload.title}`, 'note');
  };

  const handleDeleteNote = (noteId: string) => {
    const next = notes.filter((n) => n.id !== noteId);
    setNotes(next);
    saveNotes(next);
    syncTask((uid) => deleteNoteFromCloud(uid, noteId));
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

    const entry: SkillProgress = {
      ...existing,
      completedStages: stages,
      assessmentScore: score,
      lastAttemptAt: now,
      completed: score >= 100 || existing.completed,
      lastUpdated: now,
    };
    const updatedProgress = { ...progress, [skillId]: entry };
    setProgress(updatedProgress);
    saveProgress(updatedProgress);
    syncTask((uid) => saveSkillProgressToCloud(uid, entry));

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
    syncTask((uid) =>
      saveAssessmentRecordToCloud(uid, {
        id: attempt.id,
        kind: 'assessment',
        skillId,
        skillTitle,
        score,
        correctCount,
        totalCount,
      })
    );
    recordActivity(`Assessment: ${skillTitle} — ${correctCount}/${totalCount} (${score}%)`, 'assessment');
  };

  const handleSaveReflection = (skillId: string, skillTitle: string, note: string) => {
    const existing = ensureProgress(skillId);
    const stages = existing.completedStages.includes('REFLECT')
      ? existing.completedStages
      : [...existing.completedStages, 'REFLECT' as LearningCycleStage];

    const entry: SkillProgress = {
      ...existing,
      completedStages: stages,
      reflectionNote: note,
      lastUpdated: new Date().toISOString(),
    };
    const updated = { ...progress, [skillId]: entry };
    setProgress(updated);
    saveProgress(updated);
    syncTask((uid) => saveSkillProgressToCloud(uid, entry));
    recordActivity(`Saved reflection on ${skillTitle}`, 'reflection');
  };

  const handleSubmitModuleProject = (skill: SkillModule, note: string) => {
    const existing = ensureProgress(skill.id);
    const stages = existing.completedStages.includes('CREATE')
      ? existing.completedStages
      : [...existing.completedStages, 'CREATE' as LearningCycleStage];

    const entry: SkillProgress = {
      ...existing,
      completedStages: stages,
      projectSubmitted: true,
      projectNote: note,
      lastUpdated: new Date().toISOString(),
    };
    const updated = { ...progress, [skill.id]: entry };
    setProgress(updated);
    saveProgress(updated);
    syncTask((uid) => saveSkillProgressToCloud(uid, entry));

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
    syncTask((uid) => saveProjectToCloud(uid, project));
    recordActivity(`Saved project: ${skill.createBrief.title}`, 'project');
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
    const isCreative =
      payload.artifactType === 'Creative Sketch' ||
      payload.artifactType === 'Video Edit Plan' ||
      payload.artifactType === 'Design Layout' ||
      payload.artifactType === 'Photography Study' ||
      payload.artifactType === 'Content Storyboard';
    const newProj: PortfolioProject = {
      id: `${Date.now()}`,
      title: payload.title,
      world: isCreative ? 'creative' : 'engineering',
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
    syncTask((uid) => saveProjectToCloud(uid, newProj));

    if (payload.runRecord) {
      const fullRun: SimulationRunRecord = {
        ...payload.runRecord,
        id: `${Date.now()}-run`,
        timestamp: now,
      };
      const nextRuns = [fullRun, ...simulationRuns];
      setSimulationRuns(nextRuns);
      saveSimulationRuns(nextRuns);
      syncTask((uid) => saveSimulationRunToCloud(uid, fullRun));
    }

    recordActivity(payload.title, 'simulation');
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
    syncTask((uid) => deleteProjectFromCloud(uid, id));
  };

  const handleSaveForgeState = (next: ForgeProjectState) => {
    const updated = { ...forgeStates, [next.projectId]: next };
    setForgeStates(updated);
    saveForgeStates(updated);
    syncTask((uid) => saveForgeStateToCloud(uid, next));
  };

  const handleUpdateInstrumentProgress = (next: InstrumentProgress) => {
    const updated = { ...instrumentProgress, [next.instrumentId]: next };
    setInstrumentProgress(updated);
    saveInstrumentProgress(updated);
    syncTask((uid) => saveInstrumentProgressToCloud(uid, next));
  };

  const handleClearAllData = async () => {
    const uid = authUser?.uid;
    if (uid) {
      try {
        await deleteAllUserCloudData(uid);
      } catch {
        // Proceed clearing local state and report
        setLastSyncError('Cloud deletion encountered an error; please try again while signed in.');
      }
    }
    clearAllLocalData();
    setProfile(null);
    setProgress({});
    setCourseProgress({});
    setDiagnostics([]);
    setNotes([]);
    setAssessments([]);
    setProjects([]);
    setSimulationRuns([]);
    setSimulationSessions([]);
    setConversations([]);
    setForgeStates({});
    setInstrumentProgress({});
    setActivities([]);
    setSelectedSkill(null);
    setReopenSession(null);
    handleNavigate('landing');
  };

  const savedDrawings = projects.filter((p) => p.artifactType === 'Creative Sketch');

  return (
    <div
      className={`min-h-screen bg-[#070B19] text-slate-100 flex flex-col ${
        profile?.textSize === 'large' ? 'text-[17px]' : ''
      } ${profile?.reducedMotion ? 'motion-reduce' : ''}`}
    >
      <Navbar
        currentPage={page}
        onNavigate={handleNavigate}
        profile={profile}
        authUser={authUser}
        syncState={syncState}
        notifications={notifications}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {page === 'landing' && (
          <LandingPage
            onStartLearning={() => handleNavigate(profile ? 'dashboard' : 'onboarding')}
            onExploreWorld={handleExploreWorld}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'onboarding' && (
          <OnboardingPage
            initialProfile={profile}
            onSaveProfile={(p, diags) => handleSaveProfile(p, diags, true)}
          />
        )}

        {page === 'dashboard' && (
          <DashboardPage
            profile={profile}
            progress={progress}
            courseProgress={courseProgress}
            assessments={assessments}
            diagnostics={diagnostics}
            notes={notes}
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
            onLogActivity={(title) => recordActivity(title, 'ai-tutor')}
          />
        )}

        {page === 'explore' && (
          <ExplorePage
            key={worldFilter}
            initialWorld={worldFilter}
            profile={profile}
            progress={progress}
            courseProgress={courseProgress}
            assessments={assessments}
            diagnostics={diagnostics}
            onSelectSkill={handleSelectSkill}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'skill-detail' && selectedSkill && (
          <SkillDetailPage
            key={selectedSkill.id}
            skill={selectedSkill}
            progress={progress[selectedSkill.id]}
            courseProgress={courseProgress[selectedSkill.id]}
            notes={notes}
            onBack={() => handleNavigate('explore')}
            onToggleStage={handleToggleStage}
            onUpdateCourseProgress={handleUpdateCourseProgress}
            onSaveDiagnostic={handleSaveDiagnostic}
            onAddNote={(n) => handleAddNote({ ...n, source: 'manual' })}
            onDeleteNote={handleDeleteNote}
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
            key={`${activeLab}-${activeChallengeId || 'default'}-${reopenSession?.id || (reopenArtworkUrl ? 'edit' : 'fresh')}`}
            initialLab={activeLab}
            initialChallengeId={activeChallengeId}
            initialArtworkUrl={reopenArtworkUrl}
            initialSession={reopenSession}
            savedSessions={simulationSessions}
            onSaveSession={handleSaveSession}
            onDeleteSession={handleDeleteSession}
            savedDrawings={savedDrawings}
            onLogLabOutcome={handleLogLabOutcome}
            onDeleteArtwork={handleDeleteArtwork}
            onAskTutorFromLab={handleAskTutorFromLab}
            onNavigate={handleNavigate}
          />
        )}

        {page === 'companion' && (
          <CompanionPage
            profile={profile}
            handoff={tutorHandoff}
            simulationRuns={simulationRuns}
            extraCourseOptions={extraCourseOptions}
            onLogTutorUse={(summary) => recordActivity(summary, 'ai-tutor')}
            onExportNote={(note) => handleAddNote({ ...note, source: 'tutor-export' })}
            onSyncConversations={(nextConvs) => {
              setConversations(nextConvs);
              if (nextConvs[0] && nextConvs[0].messages.length > 0) {
                syncTask((uid) => saveConversationToCloud(uid, nextConvs[0]));
              }
            }}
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
            onClearAllData={() => void handleClearAllData()}
          />
        )}

        {page === 'progress' && (
          <ProgressPage
            progress={progress}
            courseProgress={courseProgress}
            assessments={assessments}
            diagnostics={diagnostics}
            simulationRuns={simulationRuns}
            simulationSessions={simulationSessions}
            projects={projects}
            conversations={conversations}
            notes={notes}
            activities={activities}
            onNavigate={handleNavigate}
            onReopenSession={handleReopenSession}
            onDeleteSession={handleDeleteSession}
          />
        )}

        {page === 'settings' && (
          <SettingsPage
            profile={profile}
            authUser={authUser}
            syncState={syncState}
            lastSyncError={lastSyncError}
            onSaveProfile={(next) => handleSaveProfile(next, undefined, false)}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onDeleteAllData={() => void handleClearAllData()}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
