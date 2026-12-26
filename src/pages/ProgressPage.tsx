import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  FlaskConical,
  MessageSquare,
  Play,
  Trash2,
} from 'lucide-react';
import { ALL_COURSES } from '../data/courses';
import type { SimulationRunRecord, SimulationSessionRecord } from '../simulation/types';
import type {
  ActivityItem,
  AssessmentAttempt,
  CourseProgress,
  DiagnosticAttempt,
  LearningNote,
  PageId,
  PortfolioProject,
  SkillProgress,
  TutorConversation,
} from '../types/skillverse';

interface ProgressPageProps {
  progress: Record<string, SkillProgress>;
  courseProgress: Record<string, CourseProgress>;
  assessments: AssessmentAttempt[];
  diagnostics: DiagnosticAttempt[];
  simulationRuns: SimulationRunRecord[];
  simulationSessions: SimulationSessionRecord[];
  projects: PortfolioProject[];
  conversations: TutorConversation[];
  notes: LearningNote[];
  activities: ActivityItem[];
  onNavigate: (page: PageId) => void;
  onReopenSession: (session: SimulationSessionRecord) => void;
  onDeleteSession: (id: string) => void;
}

function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  progress,
  courseProgress,
  assessments,
  diagnostics,
  simulationRuns,
  simulationSessions,
  projects,
  conversations,
  notes,
  activities,
  onNavigate,
  onReopenSession,
  onDeleteSession,
}) => {
  const stats = useMemo(() => {
    const completedCourses = Object.values(courseProgress).filter(
      (cp) => cp.completedStageIds.length >= 10
    ).length;
    const completedSkills = Object.values(progress).filter((p) => p.completed).length;
    const activeCourses = Object.values(courseProgress).filter(
      (cp) => cp.completedStageIds.length > 0 && cp.completedStageIds.length < 10
    ).length;

    const measuredLabSec =
      simulationRuns.reduce((sum, r) => sum + (Number(r.timeSpentSeconds) || 0), 0) +
      simulationSessions.reduce((sum, s) => sum + (Number(s.elapsedSeconds) || 0), 0);

    const avgAssessment =
      assessments.length > 0
        ? Math.round(assessments.reduce((s, a) => s + a.score, 0) / assessments.length)
        : null;

    const weakAreas = assessments
      .filter((a) => a.score < 70)
      .slice(0, 5)
      .map((a) => ({ title: a.skillTitle, score: a.score }));

    return {
      completedCourses,
      completedSkills,
      activeCourses,
      measuredLabSec,
      avgAssessment,
      weakAreas,
    };
  }, [progress, courseProgress, assessments, simulationRuns, simulationSessions]);

  const milestones = useMemo(() => {
    const list: Array<{ label: string; achieved: boolean; detail: string }> = [
      {
        label: 'First Experiment',
        achieved: simulationRuns.length >= 1 || simulationSessions.length >= 1,
        detail: 'Complete or save your first virtual simulation.',
      },
      {
        label: 'First Assessment',
        achieved: assessments.length >= 1 || diagnostics.length >= 1,
        detail: 'Check understanding with a diagnostic or module quiz.',
      },
      {
        label: 'Portfolio Builder',
        achieved: projects.length >= 1,
        detail: 'Save a simulated run, sketch, or project artifact.',
      },
      {
        label: 'Note Taker',
        achieved: notes.length >= 1 || conversations.length >= 1,
        detail: 'Save a study note or AI Tutor conversation.',
      },
    ];
    return list;
  }, [simulationRuns.length, simulationSessions.length, assessments.length, diagnostics.length, projects.length, notes.length, conversations.length]);

  const isFresh =
    simulationRuns.length === 0 &&
    simulationSessions.length === 0 &&
    assessments.length === 0 &&
    Object.keys(courseProgress).length === 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-1.5 border-b border-slate-800/80 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">My Progress</h1>
        <p className="text-sm text-slate-400">
          {isFresh
            ? 'Your learning journey starts here. Track courses, saved sessions, assessments, and measured practice time.'
            : 'An honest snapshot of your completed work, paused simulations, and areas to strengthen.'}
        </p>
      </div>

      {/* Measured Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
            Courses completed
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-white">
            {stats.completedCourses + stats.completedSkills}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">
              / {ALL_COURSES.length}
            </span>
          </p>
          <p className="text-[11px] text-slate-500">{stats.activeCourses} in progress</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-300" />
            Measured lab time
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-white">
            {formatDuration(stats.measuredLabSec)}
          </p>
          <p className="text-[11px] text-slate-500">Tracked while labs are running</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-cyan-300" />
            Practice runs
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-white">
            {simulationRuns.length}
          </p>
          <p className="text-[11px] text-slate-500">
            {simulationSessions.length} saved session{simulationSessions.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-1">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-cyan-300" />
            Avg assessment
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-white">
            {stats.avgAssessment !== null ? `${stats.avgAssessment}%` : '—'}
          </p>
          <p className="text-[11px] text-slate-500">
            {assessments.length} quiz{assessments.length === 1 ? '' : 'zes'} · {diagnostics.length}{' '}
            diagnostic{diagnostics.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Saved Resumable Simulation Sessions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">Saved Simulation Sessions</h2>
          <button
            type="button"
            onClick={() => onNavigate('labs')}
            className="text-xs text-cyan-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Open Practice Studio <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {simulationSessions.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              No saved sessions yet. Save any in-progress PCR experiment or breadboard layout to
              resume it later.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('labs')}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold shrink-0 cursor-pointer"
            >
              Begin your first experiment
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {simulationSessions.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-cyan-300 uppercase">
                      {s.labId}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {new Date(s.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-white">{s.title}</p>
                  <p className="text-xs text-slate-400 font-mono">{s.summary}</p>
                </div>
                <div className="flex items-center gap-3 pt-1 border-t border-slate-800/80 text-xs">
                  <button
                    type="button"
                    onClick={() => onReopenSession(s)}
                    className="text-cyan-300 hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Resume session
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    className="text-slate-500 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Practice History & Weak Areas */}
        <div className="lg:col-span-7 space-y-6">
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">Recent Practice Runs</h2>
            {simulationRuns.length === 0 ? (
              <p className="text-xs text-slate-400 rounded-xl border border-slate-800 bg-[#0C1224] p-4">
                Completed evaluations from PCR and Breadboard labs will appear here.
              </p>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-[#0C1224] divide-y divide-slate-800/80">
                {simulationRuns.slice(0, 8).map((r) => (
                  <div key={r.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-white font-medium truncate">{r.challengeTitle}</p>
                      <p className="text-slate-400 text-[11px] font-mono">
                        {r.labId.toUpperCase()} · {r.status} · {formatDuration(r.timeSpentSeconds)}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        r.passed ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {r.score}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">Areas to Revisit</h2>
            {stats.weakAreas.length === 0 ? (
              <p className="text-xs text-slate-400 rounded-xl border border-slate-800 bg-[#0C1224] p-4">
                No weak areas flagged yet. Assessments scored below 70% appear here so you can
                review them calmly.
              </p>
            ) : (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 divide-y divide-slate-800/80">
                {stats.weakAreas.map((w, idx) => (
                  <div key={idx} className="p-3.5 flex items-center justify-between text-xs">
                    <span className="text-slate-200">{w.title}</span>
                    <span className="font-mono text-amber-300">{w.score}%</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Milestones, Conversations & Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">Learning Milestones</h2>
            <div className="rounded-xl border border-slate-800 bg-[#0C1224] divide-y divide-slate-800/80">
              {milestones.map((m) => (
                <div key={m.label} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className={`font-medium ${m.achieved ? 'text-emerald-300' : 'text-slate-200'}`}>
                      {m.achieved ? '✓ ' : ''}
                      {m.label}
                    </p>
                    <p className="text-slate-400 mt-0.5">{m.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Saved Tutor Chats & Notes</h2>
              <button
                type="button"
                onClick={() => onNavigate('companion')}
                className="text-xs text-cyan-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3 h-3" /> AI Tutor
              </button>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-2 text-xs">
              <p className="text-slate-300">
                <strong className="text-white font-mono">{conversations.length}</strong> saved AI
                Tutor conversation{conversations.length === 1 ? '' : 's'}
              </p>
              <p className="text-slate-300">
                <strong className="text-white font-mono">{notes.length}</strong> saved study note
                {notes.length === 1 ? '' : 's'}
              </p>
              <p className="text-slate-300">
                <strong className="text-white font-mono">{projects.length}</strong> portfolio
                artifact{projects.length === 1 ? '' : 's'}
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">Recent Activity</h2>
            <div className="rounded-xl border border-slate-800 bg-[#0C1224] divide-y divide-slate-800/80 max-h-64 overflow-y-auto">
              {activities.length === 0 ? (
                <p className="p-4 text-xs text-slate-400">Your activity log will build as you learn.</p>
              ) : (
                activities.slice(0, 12).map((a) => (
                  <div key={a.id} className="p-3 text-xs space-y-0.5">
                    <p className="text-slate-200">{a.title}</p>
                    <p className="text-[10px] text-slate-500">
                      {new Date(a.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
