import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SkillUniverseMap } from '../components/SkillUniverseMap';
import { ALL_COURSES, UNIVERSAL_STAGES, courseToSkillModule, findCourseById } from '../data/courses';
import { INDIAN_LANGUAGES } from '../data/catalog';
import { recommendCoursesForLearner } from '../services/recommendationEngine';
import type { SimulationRunRecord } from '../simulation/types';
import type {
  ActivityItem,
  AssessmentAttempt,
  CourseProgress,
  DiagnosticAttempt,
  ForgeProjectState,
  LearnerProfile,
  LearningNote,
  PageId,
  PortfolioProject,
  SimulationId,
  SkillModule,
  SkillProgress,
  WorldId,
} from '../types/skillverse';

interface DashboardPageProps {
  profile: LearnerProfile | null;
  progress: Record<string, SkillProgress>;
  courseProgress?: Record<string, CourseProgress>;
  assessments: AssessmentAttempt[];
  diagnostics?: DiagnosticAttempt[];
  notes?: LearningNote[];
  simulationRuns?: SimulationRunRecord[];
  projects?: PortfolioProject[];
  forgeStates?: Record<string, ForgeProjectState>;
  activities: ActivityItem[];
  onNavigate: (page: PageId) => void;
  onSelectSkill: (skill: SkillModule) => void;
  onExploreWorld: (world: WorldId) => void;
  onLaunchLab?: (simId: SimulationId, challengeId?: string) => void;
}

type DashTab = 'now' | 'roadmap' | 'analytics';

export const DashboardPage: React.FC<DashboardPageProps> = ({
  profile,
  progress,
  courseProgress = {},
  assessments,
  diagnostics = [],
  notes = [],
  simulationRuns = [],
  projects = [],
  forgeStates = {},
  activities,
  onNavigate,
  onSelectSkill,
  onExploreWorld,
  onLaunchLab,
}) => {
  const [tab, setTab] = useState<DashTab>('now');

  const recommendations = useMemo(
    () =>
      profile
        ? recommendCoursesForLearner({
            profile,
            progress,
            courseProgress,
            assessments,
            diagnostics,
            limit: 6,
          })
        : [],
    [profile, progress, courseProgress, assessments, diagnostics]
  );

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-5">
        <h1 className="text-3xl font-bold text-white tracking-tight">
          Personalize your learning path first
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          Skillverse adapts your courses, labs, and separate text and audio tutor languages from
          your own profile—saved locally in this browser.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="px-6 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-semibold cursor-pointer"
          >
            Start Setup
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-5 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium cursor-pointer"
          >
            Browse Courses
          </button>
        </div>
      </div>
    );
  }

  // Ongoing courses from either new 12-stage progress or legacy 7-stage progress
  const activeEntries = ALL_COURSES.map((course) => {
    const cp = courseProgress[course.id];
    const lp = progress[course.id];
    const completedCount = cp
      ? cp.completedStageIds.length + cp.skippedStageIds.length
      : lp
        ? lp.completedStages.length
        : 0;
    const total = cp ? 12 : 7;
    const pct = Math.min(100, Math.round((completedCount / total) * 100));
    const isCompleted = cp ? cp.completedStageIds.length >= 10 : Boolean(lp?.completed);
    const inProgress = completedCount > 0 && !isCompleted;
    const currentStageTitle = cp
      ? UNIVERSAL_STAGES.find((s) => s.id === cp.currentStageId)?.label || 'Foundations'
      : 'Continue module';
    return { course, pct, isCompleted, inProgress, currentStageTitle };
  });

  const ongoingCourses = activeEntries.filter((e) => e.inProgress);
  const completedCourses = activeEntries.filter((e) => e.isCompleted);

  const primaryFocus = ongoingCourses[0]?.course || recommendations[0]?.course || ALL_COURSES[0];
  const primaryFocusReason = ongoingCourses[0]
    ? `Currently at ${ongoingCourses[0].currentStageTitle} (${ongoingCourses[0].pct}% complete)`
    : recommendations[0]?.reasons[0] || primaryFocus.summary;
  const nextRecommended = recommendations.find((r) => r.course.id !== primaryFocus.id) || recommendations[0];

  const avgAssessmentScore =
    assessments.length > 0
      ? Math.round(assessments.reduce((a, b) => a + b.score, 0) / assessments.length)
      : null;

  const weakAreas = assessments
    .filter((a) => a.score < 70)
    .slice(0, 3);

  const textLangLabel =
    INDIAN_LANGUAGES.find((l) => l.code === (profile.textLanguageCode || profile.languageCode))
      ?.label || profile.languageLabel;
  const audioLangLabel =
    INDIAN_LANGUAGES.find((l) => l.code === (profile.audioLanguageCode || profile.languageCode))
      ?.label || profile.languageLabel;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      {/* Calm Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            {profile.role} · {profile.discipline} · {profile.level} · {profile.dailyMinutes} min/day
          </p>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Welcome back, {profile.name}
          </h1>
        </div>

        {/* Progressive Layer Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B1122] border border-slate-800 w-fit">
          {(
            [
              { id: 'now', label: 'Focus' },
              { id: 'roadmap', label: 'Roadmap' },
              { id: 'analytics', label: 'Progress' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                tab === item.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* LAYER 1: Focused 4-Question Home */}
      {tab === 'now' && (
        <div className="space-y-8">
          {/* Primary Focus Block — Answers 1 & 2 with ONE primary CTA */}
          <section className="rounded-2xl border border-slate-800 bg-[#0B1122] p-8 sm:p-10 space-y-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs text-cyan-300 font-medium">
                {ongoingCourses[0] ? '1. What I am learning' : '1. Recommended place to start'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-snug">
                {primaryFocus.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">{primaryFocusReason}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onSelectSkill(courseToSkillModule(primaryFocus))}
                className="px-6 py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {ongoingCourses[0] ? 'Continue lesson' : 'Start course'}
                <ArrowRight className="w-4 h-4" />
              </button>
              {primaryFocus.simulationId && onLaunchLab && (
                <button
                  type="button"
                  onClick={() => onLaunchLab(primaryFocus.simulationId!)}
                  className="text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Open practice studio
                </button>
              )}
            </div>
          </section>

          {/* Answers 3 & 4 side by side with generous whitespace */}
          <div className="grid md:grid-cols-2 gap-8 pt-2">
            <section className="space-y-3 border-t border-slate-800/80 pt-5">
              <p className="text-xs text-slate-400 font-medium">3. What comes next</p>
              {nextRecommended ? (
                <>
                  <h3 className="text-lg font-semibold text-white">{nextRecommended.course.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {nextRecommended.reasons[0]} · ~{nextRecommended.estimatedDays} days at{' '}
                    {profile.dailyMinutes} min/day
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectSkill(courseToSkillModule(nextRecommended.course))}
                    className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 pt-1 cursor-pointer"
                  >
                    Preview course <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-400">Browse all courses to pick your next track.</p>
              )}
            </section>

            <section className="space-y-3 border-t border-slate-800/80 pt-5">
              <p className="text-xs text-slate-400 font-medium">4. How to get help</p>
              <h3 className="text-lg font-semibold text-white">Ask your multilingual AI Tutor</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Written text in {textLangLabel} · Spoken audio in {audioLangLabel}. Switch teaching
                modes, check answers, or save helpful explanations to your notes.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('companion')}
                  className="font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  Open AI Tutor
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('onboarding')}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Change languages or goals
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* LAYER 3: Roadmap & Personalized Courses */}
      {tab === 'roadmap' && (
        <div className="space-y-10">
          {ongoingCourses.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-white">Ongoing courses</h2>
              <div className="divide-y divide-slate-800 border-y border-slate-800">
                {ongoingCourses.map(({ course, pct, currentStageTitle }) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => onSelectSkill(courseToSkillModule(course))}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-900/40 px-2 transition-colors cursor-pointer"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-white">{course.title}</p>
                      <p className="text-xs text-slate-400">
                        {course.category} · Current stage: {currentStageTitle}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-cyan-300 tabular-nums shrink-0">
                      {pct}%
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <h2 className="text-lg font-semibold text-white">Recommended for your profile</h2>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Browse all {ALL_COURSES.length} courses
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recommendations.map((rec) => (
                <button
                  key={rec.course.id}
                  type="button"
                  onClick={() => onSelectSkill(courseToSkillModule(rec.course))}
                  className="text-left rounded-xl border border-slate-800 bg-[#0B1122] hover:border-cyan-400/50 p-5 space-y-2.5 transition-colors cursor-pointer"
                >
                  <p className="text-xs text-slate-400">
                    {rec.course.category} · {rec.course.difficulty} · ~{rec.estimatedDays}d
                  </p>
                  <h3 className="text-base font-semibold text-white leading-snug">
                    {rec.course.title}
                  </h3>
                  <p className="text-xs text-cyan-300/90 leading-relaxed">{rec.reasons[0]}</p>
                  <p className="text-[11px] text-slate-500 pt-1">
                    {rec.prerequisiteStatus === 'skipped-via-diagnostic'
                      ? 'Foundations skipped via diagnostic'
                      : rec.prerequisiteStatus === 'needs-prereq'
                        ? `Suggested first: ${rec.missingPrerequisites[0]}`
                        : 'Ready to start'}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3 border-t border-slate-800/80 pt-6">
            <h2 className="text-sm font-semibold text-slate-300">Explore learning worlds</h2>
            <div className="flex flex-wrap gap-6 text-xs">
              {(
                [
                  { id: 'engineering', label: 'Engineering & Technical' },
                  { id: 'ai-future', label: 'AI, Automation & Web' },
                  { id: 'interdisciplinary', label: 'Interdisciplinary' },
                  { id: 'creative', label: 'Creative & Content' },
                ] as const
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onExploreWorld(w.id)}
                  className="text-slate-300 hover:text-cyan-300 cursor-pointer"
                >
                  {w.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate('missions')}
                className="text-slate-300 hover:text-cyan-300 cursor-pointer"
              >
                Mission Control
              </button>
            </div>
          </section>
        </div>
      )}

      {/* LAYER 4: Progress, Weak Areas & Analytics */}
      {tab === 'analytics' && (
        <div className="space-y-10">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-b border-slate-800/80 pb-8">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Courses completed</p>
              <p className="text-3xl font-semibold text-white font-mono tabular-nums">
                {completedCourses.length}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">In progress</p>
              <p className="text-3xl font-semibold text-cyan-300 font-mono tabular-nums">
                {ongoingCourses.length}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Assessment average</p>
              <p className="text-3xl font-semibold text-emerald-300 font-mono tabular-nums">
                {avgAssessmentScore !== null ? `${avgAssessmentScore}%` : '—'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Saved notes</p>
              <p className="text-3xl font-semibold text-violet-300 font-mono tabular-nums">
                {notes.length}
              </p>
            </div>
          </div>

          {weakAreas.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-white">Areas to review</h2>
              <div className="divide-y divide-slate-800 border-y border-slate-800">
                {weakAreas.map((w) => {
                  const found = findCourseById(w.skillId);
                  return (
                    <div key={w.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="text-slate-100 font-medium">{w.skillTitle}</p>
                        <p className="text-amber-300 font-mono tabular-nums">{w.score}% last attempt</p>
                      </div>
                      {found && (
                        <button
                          type="button"
                          onClick={() => onSelectSkill(courseToSkillModule(found))}
                          className="text-cyan-300 hover:underline cursor-pointer"
                        >
                          Review course
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <SkillUniverseMap
            progress={progress}
            assessments={assessments}
            simulationRuns={simulationRuns}
            projects={projects}
            forgeStates={forgeStates}
            onSelectSkill={onSelectSkill}
            onOpenForge={() => onNavigate('forge')}
          />

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">Recent activity</h2>
            {activities.length === 0 ? (
              <p className="text-xs text-slate-400">No recorded activities yet.</p>
            ) : (
              <ul className="divide-y divide-slate-800/80 border-y border-slate-800/80">
                {activities.slice(0, 6).map((item) => (
                  <li key={item.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <span className="text-slate-200 inline-flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      {item.title}
                    </span>
                    <span className="text-slate-500 font-mono tabular-nums shrink-0">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
