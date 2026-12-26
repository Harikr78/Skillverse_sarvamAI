import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lightbulb,
  Play,
  Target,
  Wrench,
} from 'lucide-react';
import { SKILL_CATALOG, WORLDS_META } from '../data/catalog';
import { MISSIONS_CATALOG, type MissionBrief } from '../data/expansion';
import type { SimulationRunRecord } from '../simulation/types';
import type { SimulationId, SkillModule } from '../types/skillverse';

interface MissionControlPageProps {
  simulationRuns: SimulationRunRecord[];
  onLaunchMission: (labId: SimulationId, challengeId: string) => void;
  onSelectSkill: (skill: SkillModule) => void;
  onAskInstructor: (mission: MissionBrief) => void;
}

const DOMAIN_FILTERS = ['All', 'Biotechnology', 'Electronics', 'Interdisciplinary', 'Creative Design'] as const;

export const MissionControlPage: React.FC<MissionControlPageProps> = ({
  simulationRuns,
  onLaunchMission,
  onSelectSkill,
  onAskInstructor,
}) => {
  const [domainFilter, setDomainFilter] = useState<(typeof DOMAIN_FILTERS)[number]>('All');
  const [selectedId, setSelectedId] = useState<string>(MISSIONS_CATALOG[0].id);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, number[]>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, number>>({});
  const [showReport, setShowReport] = useState(false);

  const visibleMissions = useMemo(
    () =>
      domainFilter === 'All'
        ? MISSIONS_CATALOG
        : MISSIONS_CATALOG.filter((m) => m.domain === domainFilter),
    [domainFilter]
  );

  const activeMission =
    visibleMissions.find((m) => m.id === selectedId) || visibleMissions[0] || MISSIONS_CATALOG[0];

  const matchingRuns = simulationRuns.filter(
    (r) => r.challengeId === activeMission.linkedChallengeId
  );
  const passedRun = matchingRuns.find((r) => r.passed) || null;
  const latestRun = matchingRuns[0] || null;
  const doneTaskIndices = checkedTasks[activeMission.id] || [];
  const hintCount = revealedHints[activeMission.id] || 0;

  const toggleTask = (idx: number) => {
    setCheckedTasks((prev) => {
      const cur = prev[activeMission.id] || [];
      const next = cur.includes(idx) ? cur.filter((i) => i !== idx) : [...cur, idx];
      return { ...prev, [activeMission.id]: next };
    });
  };

  const completedMissionCount = MISSIONS_CATALOG.filter((m) =>
    simulationRuns.some((r) => r.challengeId === m.linkedChallengeId && r.passed)
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-9 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
            <Target className="w-4 h-4" />
            <span>MISSION CONTROL</span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Executable engineering missions
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Every mission runs inside a real interactive Skillverse virtual laboratory—no passive
            text-only quizzes. Review constraints, launch the live workspace, diagnose failures, and
            inspect your recorded mission report.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
          <span className="px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0C1224] text-slate-300">
            Simulated passed:{' '}
            <strong className="text-emerald-300">
              {completedMissionCount}/{MISSIONS_CATALOG.length}
            </strong>
          </span>
        </div>
      </header>

      {/* Domain filter strip */}
      <div className="flex flex-wrap items-center gap-2">
        {DOMAIN_FILTERS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDomainFilter(d)}
            className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
              domainFilter === d
                ? 'border-cyan-400 bg-cyan-500/10 text-white'
                : 'border-slate-800 bg-[#0C1224] text-slate-400 hover:text-slate-200'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Mission Selector */}
        <aside className="lg:col-span-4 space-y-2.5">
          {visibleMissions.map((m) => {
            const active = m.id === activeMission.id;
            const passed = simulationRuns.some(
              (r) => r.challengeId === m.linkedChallengeId && r.passed
            );
            const attempted = simulationRuns.some((r) => r.challengeId === m.linkedChallengeId);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedId(m.id);
                  setShowReport(false);
                }}
                className={`w-full text-left rounded-xl border p-4 space-y-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-cyan-400 bg-[#0E1730]'
                    : 'border-slate-800 bg-[#0C1224] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className={WORLDS_META[m.world].accentText}>
                    {m.code} · {m.domain}
                  </span>
                  {passed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Passed
                    </span>
                  ) : attempted ? (
                    <span className="text-amber-300">Attempted</span>
                  ) : (
                    <span className="text-slate-500">{m.difficulty}</span>
                  )}
                </div>
                <h2 className="text-sm font-semibold text-white leading-snug">{m.title}</h2>
                <p className="text-[11px] text-slate-400 line-clamp-2">{m.problemStatement}</p>
              </button>
            );
          })}
        </aside>

        {/* Main Mission Briefing & Report */}
        <main className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0C1224] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
            <div className="space-y-1.5">
              <p className="text-xs font-mono text-cyan-300">
                {activeMission.code} · {activeMission.domain} · {activeMission.difficulty} · ~
                {activeMission.estimatedMinutes} min
              </p>
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {activeMission.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {activeMission.problemStatement}
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onLaunchMission(activeMission.linkedLabId, activeMission.linkedChallengeId)
                }
                className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Execute in {activeMission.linkedLabId.toUpperCase()} Lab
              </button>
              <button
                type="button"
                onClick={() => onAskInstructor(activeMission)}
                className="px-4 py-2 rounded-lg border border-slate-700 hover:border-indigo-400/60 text-xs text-slate-200 whitespace-nowrap cursor-pointer"
              >
                Brief AI Lab Instructor
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 text-xs">
            <section className="space-y-2">
              <h3 className="font-semibold text-white">Learning objectives</h3>
              <ul className="space-y-1.5 text-slate-300 list-disc pl-4 leading-relaxed">
                {activeMission.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="font-semibold text-white">Constraints & safety</h3>
              <ul className="space-y-1.5 text-amber-200/90 list-disc pl-4 leading-relaxed">
                {activeMission.constraints.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* Available Tools */}
          <section className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <Wrench className="w-3.5 h-3.5 text-cyan-300" />
              Available virtual tools & components
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeMission.tools.map((tool) => (
                <span
                  key={tool}
                  className="px-2.5 py-1 rounded-md border border-slate-800 bg-[#070B19] text-slate-300"
                >
                  {tool}
                </span>
              ))}
            </div>
          </section>

          {/* Interactive Tasks Checklist */}
          <section className="space-y-2.5 pt-2 border-t border-slate-800/80 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <ClipboardCheck className="w-3.5 h-3.5 text-emerald-300" />
                Interactive execution checklist
              </span>
              <span className="font-mono text-slate-400 tabular-nums">
                {doneTaskIndices.length}/{activeMission.tasks.length} checked
              </span>
            </div>
            <div className="space-y-1.5">
              {activeMission.tasks.map((task, idx) => {
                const done = doneTaskIndices.includes(idx);
                return (
                  <button
                    key={task}
                    type="button"
                    onClick={() => toggleTask(idx)}
                    className={`w-full text-left rounded-lg border px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-200'
                        : 'border-slate-800 bg-[#070B19] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 mt-0.5 shrink-0 ${done ? 'text-emerald-400' : 'text-slate-600'}`}
                    />
                    <span className={done ? 'line-through opacity-80' : ''}>{task}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Failure Scenarios & Success Conditions */}
          <div className="grid md:grid-cols-2 gap-5 pt-2 border-t border-slate-800/80 text-xs">
            <section className="space-y-2">
              <h3 className="font-semibold text-rose-300 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Expected failure scenarios
              </h3>
              <ul className="space-y-2">
                {activeMission.failureScenarios.map((f) => (
                  <li key={f.scenario} className="rounded-lg border border-slate-800 bg-[#070B19] p-3">
                    <p className="font-medium text-slate-100">{f.scenario}</p>
                    <p className="text-slate-400 mt-0.5">{f.consequence}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Success conditions
              </h3>
              <ul className="space-y-1.5 text-slate-300 list-disc pl-4 leading-relaxed">
                {activeMission.successConditions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>

              {/* Progressive Hints */}
              <div className="pt-3 space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setRevealedHints((prev) => ({
                      ...prev,
                      [activeMission.id]: Math.min(
                        activeMission.hints.length,
                        (prev[activeMission.id] || 0) + 1
                      ),
                    }))
                  }
                  disabled={hintCount >= activeMission.hints.length}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 text-amber-200 hover:border-amber-400/60 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {hintCount >= activeMission.hints.length
                    ? 'All hints revealed'
                    : `Reveal hint (${hintCount}/${activeMission.hints.length})`}
                </button>
                {activeMission.hints.slice(0, hintCount).map((h, i) => (
                  <p
                    key={h}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-amber-100"
                  >
                    Hint {i + 1}: {h}
                  </p>
                ))}
              </div>
            </section>
          </div>

          {/* Final Mission Report */}
          <section className="pt-4 border-t border-slate-800/80 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-semibold text-white">
                <FileText className="w-4 h-4 text-cyan-300" />
                Final mission report (simulated evidence)
              </div>
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-cyan-300 cursor-pointer"
              >
                {showReport ? 'Hide report' : 'Inspect report'}
              </button>
            </div>

            {showReport && (
              <div className="rounded-lg border border-slate-800 bg-[#070B19] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-300 font-medium">
                    Focus: {activeMission.reportFocus}
                  </span>
                  <span className="font-mono text-slate-400">
                    Runs recorded: {matchingRuns.length}
                  </span>
                </div>
                {latestRun ? (
                  <div className="space-y-1.5 text-slate-300 border-t border-slate-800/80 pt-3">
                    <p>
                      Verification status:{' '}
                      <strong className={passedRun ? 'text-emerald-300' : 'text-amber-300'}>
                        {passedRun ? 'PASSED (Simulated)' : 'Needs revision (Simulated)'}
                      </strong>
                    </p>
                    <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                      Latest score: {latestRun.score}% · Errors: {latestRun.errorsCount} ·{' '}
                      {latestRun.metricsSummary}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Honesty notice: Digital lab reports confirm simulated reasoning inside
                      Skillverse and do not substitute for supervised physical lab certification.
                    </p>
                  </div>
                ) : (
                  <p className="text-slate-400 border-t border-slate-800/80 pt-3">
                    No simulation runs recorded for this mission yet. Click “Execute in{' '}
                    {activeMission.linkedLabId.toUpperCase()} Lab”, complete the procedure, and
                    click Evaluate to populate this report automatically.
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {activeMission.linkedSkillIds.map((sid) => {
                    const sk = SKILL_CATALOG.find((s) => s.id === sid);
                    if (!sk) return null;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onSelectSkill(sk)}
                        className="px-2.5 py-1 rounded border border-slate-800 hover:border-cyan-400/50 text-cyan-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {sk.title}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};
