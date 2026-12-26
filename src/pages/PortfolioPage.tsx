import React, { useState } from 'react';
import { CheckCircle2, Download } from 'lucide-react';
import { LEARNING_STAGES, SKILL_CATALOG, WORLDS_META } from '../data/catalog';
import type {
  ActivityItem,
  AssessmentAttempt,
  PageId,
  PortfolioProject,
  SkillModule,
  SkillProgress,
} from '../types/skillverse';

import type { SimulationRunRecord } from '../simulation/types';

interface PortfolioPageProps {
  progress: Record<string, SkillProgress>;
  assessments: AssessmentAttempt[];
  projects: PortfolioProject[];
  simulationRuns: SimulationRunRecord[];
  activities: ActivityItem[];
  onNavigate: (page: PageId) => void;
  onSelectSkill: (skill: SkillModule) => void;
  onReopenArtwork: (imageDataUrl: string) => void;
  onClearAllData: () => void;
}

export const PortfolioPage: React.FC<PortfolioPageProps> = ({
  progress,
  assessments,
  projects,
  simulationRuns,
  activities,
  onNavigate,
  onSelectSkill,
  onReopenArtwork,
  onClearAllData,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const uniqueAttempted = new Set(simulationRuns.map((r) => r.challengeId)).size;
  const uniquePassed = new Set(simulationRuns.filter((r) => r.passed).map((r) => r.challengeId)).size;
  const troubleshootingSolved = simulationRuns.filter((r) => r.troubleshootingSolved === true).length;
  const totalErrorsEncountered = simulationRuns.reduce((acc, r) => acc + r.errorsCount, 0);
  const totalMinutes = Math.round(simulationRuns.reduce((acc, r) => acc + r.timeSpentSeconds, 0) / 60);

  const completedSkills = SKILL_CATALOG.filter((s) => progress[s.id]?.completed);
  const ongoingSkills = SKILL_CATALOG.filter(
    (s) =>
      progress[s.id] && !progress[s.id].completed && progress[s.id].completedStages.length > 0
  );
  const reflections = SKILL_CATALOG.filter((s) => Boolean(progress[s.id]?.reflectionNote));
  const simulatedProjects = projects.filter((p) => p.verificationType !== 'Verified Real-World');
  const verifiedRealWorld = projects.filter((p) => p.verificationType === 'Verified Real-World');

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      storageNotice: 'Exported from browser-local Skillverse storage.',
      progress,
      assessments,
      simulationRuns,
      projects: projects.map((p) => ({
        ...p,
        imageDataUrl: p.imageDataUrl ? '[embedded-png-omitted-in-json]' : undefined,
      })),
      activities,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillverse-portfolio-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-white tracking-tight">My learning & portfolio</h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Simulated browser progress and verified real-world practical experience are kept
            distinctly separated for honesty. Data is stored locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 rounded-lg border border-slate-800 hover:border-rose-500/50 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
            >
              Reset local data
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-rose-300">Clear everything?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-400 text-rose-200 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1 rounded border border-slate-700 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Simulated vs Verified Real-World Notice */}
      <div className="grid md:grid-cols-2 gap-6 border-b border-slate-800/80 pb-10">
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-cyan-300">
              Simulated & digital achievements
            </h2>
            <p className="text-xs text-slate-400">
              Earned inside Skillverse virtual labs, concept assessments, and module projects.
            </p>
          </div>
          {completedSkills.length === 0 && simulatedProjects.length === 0 ? (
            <p className="text-xs text-slate-500">
              Complete a module assessment, lab simulation, or sketch to record simulated
              achievements here.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/80 border-y border-slate-800/80">
              {completedSkills.map((skill) => (
                <li
                  key={skill.id}
                  className="py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onSelectSkill(skill)}
                    className="flex items-center gap-2 text-left text-white hover:text-cyan-300 font-medium cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{skill.title}</span>
                  </button>
                  <span className="font-mono text-emerald-300 tabular-nums shrink-0">
                    {progress[skill.id]?.assessmentScore ?? 100}% · Simulated
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-200">
              Verified real-world practical experience
            </h2>
            <p className="text-xs text-slate-400">
              Supervised physical lab runs, hardware builds, or instructor-verified deliverables.
            </p>
          </div>
          {verifiedRealWorld.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 text-xs text-slate-400 leading-relaxed">
              No verified real-world entries recorded yet. Digital simulations build preparation
              and intuition, and are never counted as verified wet-lab or physical hardware
              certification.
            </div>
          ) : (
            <ul className="divide-y divide-slate-800/80 border-y border-slate-800/80 text-xs">
              {verifiedRealWorld.map((item) => (
                <li key={item.id} className="py-3 text-slate-200">
                  {item.title}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Virtual Simulation Performance (Separate from verified real-world experience) */}
      <section className="space-y-5 border-b border-slate-800/80 pb-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-white">Virtual simulation performance</h2>
            <p className="text-xs text-slate-400">
              Recorded from deterministic evaluations inside Skillverse 2D virtual labs (simulated only).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('labs')}
            className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
          >
            Launch Simulation Labs
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 rounded-xl border border-slate-800 bg-[#0C1224] p-4 font-mono tabular-nums text-xs">
          <div>
            <p className="font-sans text-[11px] text-slate-500">Challenges attempted</p>
            <p className="text-xl font-semibold text-white">{uniqueAttempted}</p>
          </div>
          <div>
            <p className="font-sans text-[11px] text-slate-500">Challenges passed</p>
            <p className="text-xl font-semibold text-emerald-300">{uniquePassed}</p>
          </div>
          <div>
            <p className="font-sans text-[11px] text-slate-500">Faults diagnosed</p>
            <p className="text-xl font-semibold text-cyan-300">{troubleshootingSolved}</p>
          </div>
          <div>
            <p className="font-sans text-[11px] text-slate-500">Errors encountered</p>
            <p className="text-xl font-semibold text-amber-300">{totalErrorsEncountered}</p>
          </div>
          <div>
            <p className="font-sans text-[11px] text-slate-500">Practice time</p>
            <p className="text-xl font-semibold text-violet-300">{totalMinutes} min</p>
          </div>
        </div>

        {simulationRuns.length > 0 && (
          <ul className="divide-y divide-slate-800/80 border-y border-slate-800/80 text-xs">
            {simulationRuns.slice(0, 10).map((run) => (
              <li
                key={run.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-slate-100 font-medium truncate">
                    {run.labId.toUpperCase()} · {run.challengeTitle}{' '}
                    <span className="text-slate-500 font-normal">({run.difficulty})</span>
                  </p>
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {run.metricsSummary} · {Math.max(1, Math.round(run.timeSpentSeconds / 60))}m
                    {run.troubleshootingSolved === true ? ' · Diagnosis verified' : ''}
                  </p>
                </div>
                <span
                  className={`font-mono tabular-nums shrink-0 ${
                    run.passed ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {run.score}% · {run.passed ? 'Passed' : 'Revise'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Ongoing Paths & Assessment History */}
      <div className="grid md:grid-cols-2 gap-10 border-b border-slate-800/80 pb-10">
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Ongoing learning paths</h2>
          {ongoingSkills.length === 0 ? (
            <p className="text-xs text-slate-400">
              Mark stages complete inside any module to track ongoing progress.
            </p>
          ) : (
            <ul className="space-y-4">
              {ongoingSkills.map((skill) => {
                const done = progress[skill.id]?.completedStages.length || 0;
                const pct = Math.round((done / LEARNING_STAGES.length) * 100);
                return (
                  <li key={skill.id} className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectSkill(skill)}
                        className="text-slate-200 hover:text-cyan-300 font-medium cursor-pointer"
                      >
                        {skill.title}
                      </button>
                      <span className="font-mono text-cyan-300 tabular-nums">
                        {done}/{LEARNING_STAGES.length} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Assessment history</h2>
          {assessments.length === 0 ? (
            <p className="text-xs text-slate-400">No assessment attempts recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-800/80 border-y border-slate-800/80 text-xs">
              {assessments.slice(0, 8).map((a) => (
                <li key={a.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-slate-200 font-medium truncate">{a.skillTitle}</p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {new Date(a.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`font-mono tabular-nums shrink-0 ${
                      a.score >= 80 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {a.correctCount}/{a.totalCount} ({a.score}%)
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Saved Simulation Outcomes, Projects & Creative Work */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-semibold text-white">
            Projects, simulation outcomes & creative work
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('labs')}
            className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
          >
            Open Simulation Labs
          </button>
        </div>

        {simulatedProjects.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-10 text-center text-xs text-slate-400">
            Run a PCR simulation, verify a breadboard circuit, save a Creative Studio drawing, or
            record a module project to build your portfolio.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {simulatedProjects.map((proj) => (
              <article
                key={proj.id}
                className="rounded-xl border border-slate-800 bg-[#0C1224] overflow-hidden flex flex-col justify-between"
              >
                {proj.imageDataUrl && (
                  <img
                    src={proj.imageDataUrl}
                    alt={proj.title}
                    className="w-full aspect-[2/1] object-cover bg-[#090F22] border-b border-slate-800"
                  />
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-xs text-slate-400">
                      <span className={WORLDS_META[proj.world].accentText}>
                        {proj.artifactType}
                      </span>
                      {proj.status ? ` · ${proj.status}` : ''} ·{' '}
                      {new Date(proj.createdAt).toLocaleDateString()}
                    </p>
                    <h3 className="text-sm font-semibold text-white">{proj.title}</h3>
                    {proj.metricsSummary && (
                      <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                        {proj.metricsSummary}
                      </p>
                    )}
                    {proj.artifactType === 'Module Project' && (
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                        {proj.description}
                      </p>
                    )}
                  </div>
                  {proj.imageDataUrl && (
                    <button
                      type="button"
                      onClick={() => onReopenArtwork(proj.imageDataUrl!)}
                      className="text-xs text-cyan-300 hover:underline font-medium text-left pt-2 border-t border-slate-800/70 cursor-pointer"
                    >
                      Reopen in Creative Studio
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Reflections */}
      {reflections.length > 0 && (
        <section className="space-y-4 border-t border-slate-800/80 pt-10">
          <h2 className="text-xl font-semibold text-white">Learning reflections</h2>
          <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
            {reflections.map((skill) => (
              <div key={skill.id} className="py-4 space-y-1">
                <button
                  type="button"
                  onClick={() => onSelectSkill(skill)}
                  className="text-sm font-semibold text-cyan-300 hover:underline cursor-pointer"
                >
                  {skill.title}
                </button>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {progress[skill.id]?.reflectionNote}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* History */}
      <section className="space-y-4 border-t border-slate-800/80 pt-10">
        <h2 className="text-xl font-semibold text-white">Learning history</h2>
        {activities.length === 0 ? (
          <p className="text-xs text-slate-400">Your activity log is empty.</p>
        ) : (
          <ul className="divide-y divide-slate-800/80 border-y border-slate-800/80 text-xs">
            {activities.map((item) => (
              <li
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="text-slate-200">{item.title}</span>
                <span className="font-mono text-slate-500 tabular-nums shrink-0">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
