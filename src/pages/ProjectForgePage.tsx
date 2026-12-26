import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FlaskConical,
  Hammer,
  Plus,
  Wrench,
} from 'lucide-react';
import { SKILL_CATALOG, WORLDS_META } from '../data/catalog';
import { FORGE_PROJECTS, type ForgeProjectBlueprint } from '../data/expansion';
import type {
  ForgeProjectState,
  SimulationId,
  SkillModule,
} from '../types/skillverse';

interface ProjectForgePageProps {
  forgeStates: Record<string, ForgeProjectState>;
  onSaveForgeState: (next: ForgeProjectState) => void;
  onLaunchSimulation: (labId: SimulationId, challengeId: string) => void;
  onSelectSkill: (skill: SkillModule) => void;
}

function getDefaultState(project: ForgeProjectBlueprint): ForgeProjectState {
  return {
    projectId: project.id,
    selectedSolutionId: project.candidateSolutions[0].id,
    completedChecklistIds: [],
    prototypeNotes: '',
    decisions: [],
    failures: [],
    status: 'Exploring',
    updatedAt: new Date().toISOString(),
  };
}

export const ProjectForgePage: React.FC<ProjectForgePageProps> = ({
  forgeStates,
  onSaveForgeState,
  onLaunchSimulation,
  onSelectSkill,
}) => {
  const [selectedId, setSelectedId] = useState<string>(FORGE_PROJECTS[0].id);
  const [decisionTitle, setDecisionTitle] = useState('');
  const [decisionRationale, setDecisionRationale] = useState('');
  const [failureDesc, setFailureDesc] = useState('');
  const [improvementDesc, setImprovementDesc] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const project = FORGE_PROJECTS.find((p) => p.id === selectedId) || FORGE_PROJECTS[0];
  const state: ForgeProjectState = forgeStates[project.id] || getDefaultState(project);

  const updateState = (patch: Partial<ForgeProjectState>) => {
    const next: ForgeProjectState = {
      ...state,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    onSaveForgeState(next);
  };

  const toggleCheck = (id: string) => {
    const exists = state.completedChecklistIds.includes(id);
    const nextIds = exists
      ? state.completedChecklistIds.filter((x) => x !== id)
      : [...state.completedChecklistIds, id];
    const nextStatus: ForgeProjectState['status'] =
      nextIds.length === project.prototypeChecklist.length
        ? 'Completed'
        : nextIds.length > 0
          ? 'Prototyping'
          : 'Exploring';
    updateState({ completedChecklistIds: nextIds, status: nextStatus });
  };

  const handleAddDecision = () => {
    if (!decisionTitle.trim()) return;
    updateState({
      decisions: [
        {
          id: `${Date.now()}`,
          title: decisionTitle.trim(),
          rationale: decisionRationale.trim() || 'Documented design choice.',
          timestamp: new Date().toISOString(),
        },
        ...state.decisions,
      ],
      status: state.status === 'Exploring' ? 'Prototyping' : state.status,
    });
    setDecisionTitle('');
    setDecisionRationale('');
  };

  const handleAddFailure = () => {
    if (!failureDesc.trim()) return;
    updateState({
      failures: [
        {
          id: `${Date.now()}`,
          failure: failureDesc.trim(),
          improvement: improvementDesc.trim() || 'Pending follow-up test.',
          timestamp: new Date().toISOString(),
        },
        ...state.failures,
      ],
    });
    setFailureDesc('');
    setImprovementDesc('');
  };

  const handleExportReport = () => {
    const sol =
      project.candidateSolutions.find((s) => s.id === state.selectedSolutionId) ||
      project.candidateSolutions[0];
    const now = new Date().toISOString();
    const lines = [
      `# Skillverse Project Forge Report`,
      `Project: ${project.title}`,
      `Domain: ${project.domain}`,
      `Status: ${state.status} (Simulated / Prototype Planning)`,
      `Generated: ${new Date(now).toLocaleString()}`,
      ``,
      `## Problem Statement`,
      project.problemStatement,
      ``,
      `## Selected Architecture`,
      `${sol.name} — ${sol.architecture}`,
      `Tradeoff: ${sol.tradeoff}`,
      ``,
      `## Prototype Checklist (${state.completedChecklistIds.length}/${project.prototypeChecklist.length})`,
      ...project.prototypeChecklist.map(
        (c) => `- [${state.completedChecklistIds.includes(c.id) ? 'x' : ' '}] ${c.label}`
      ),
      ``,
      `## Prototype Notes`,
      state.prototypeNotes || '(No notes recorded yet.)',
      ``,
      `## Engineering Decisions (${state.decisions.length})`,
      ...(state.decisions.length > 0
        ? state.decisions.map((d) => `- ${d.title}: ${d.rationale}`)
        : ['- None recorded yet.']),
      ``,
      `## Failures & Improvements (${state.failures.length})`,
      ...(state.failures.length > 0
        ? state.failures.map((f) => `- Failure: ${f.failure} | Improvement: ${f.improvement}`)
        : ['- None recorded yet.']),
      ``,
      `Note: This report reflects browser-local virtual project design work—not verified physical fabrication.`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
    updateState({ reportGeneratedAt: now });
    setStatusNote(`Exported Markdown report for "${project.title}".`);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-9 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono text-violet-300">
            <Hammer className="w-4 h-4" />
            <span>VIRTUAL PROJECT FORGE</span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Build interdisciplinary engineering projects
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Move from problem statement to documented prototype: compare solution tradeoffs, link
            required skills, run actual virtual labs, record engineering decisions and failures, and
            export a structured project report.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportReport}
          className="px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Generate Project Report (.md)
        </button>
      </header>

      {statusNote && <p className="text-xs text-emerald-300">{statusNote}</p>}

      {/* Project Selector */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {FORGE_PROJECTS.map((p) => {
          const active = p.id === project.id;
          const st = forgeStates[p.id];
          const done = st?.completedChecklistIds.length || 0;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedId(p.id);
                setStatusNote(null);
              }}
              className={`text-left rounded-xl border p-4 space-y-2 cursor-pointer transition-colors ${
                active
                  ? 'border-cyan-400 bg-[#0E1730]'
                  : 'border-slate-800 bg-[#0C1224] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className={WORLDS_META[p.world].accentText}>{p.domain}</span>
                <span className="text-slate-400 tabular-nums">
                  {done}/{p.prototypeChecklist.length}
                </span>
              </div>
              <h2 className="text-sm font-semibold text-white leading-snug">{p.title}</h2>
              <p className="text-[11px] text-slate-400 line-clamp-2">{p.summary}</p>
            </button>
          );
        })}
      </div>

      {/* Active Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Problem & Solutions */}
          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-white">{project.title}</h2>
                <span className="text-xs font-mono text-cyan-300">{state.status}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{project.problemStatement}</p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <h3 className="text-xs font-semibold text-white">Explore candidate solutions</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {project.candidateSolutions.map((sol) => {
                  const chosen = state.selectedSolutionId === sol.id;
                  return (
                    <button
                      key={sol.id}
                      type="button"
                      onClick={() => updateState({ selectedSolutionId: sol.id })}
                      className={`text-left rounded-lg border p-3.5 space-y-1.5 cursor-pointer transition-colors ${
                        chosen
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : 'border-slate-800 bg-[#070B19] hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-semibold text-white">{sol.name}</p>
                      <p className="text-[11px] text-cyan-200/90">{sol.architecture}</p>
                      <p className="text-[11px] text-slate-400">Tradeoff: {sol.tradeoff}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Required Skills & Linked Simulations */}
            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80 text-xs">
              <div className="space-y-2">
                <p className="font-semibold text-white inline-flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-violet-300" /> Required skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {project.requiredSkillIds.map((sid) => {
                    const sk = SKILL_CATALOG.find((s) => s.id === sid);
                    if (!sk) return null;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onSelectSkill(sk)}
                        className="px-2.5 py-1 rounded border border-slate-800 bg-[#070B19] hover:border-cyan-400/50 text-[11px] text-slate-200 hover:text-cyan-300 cursor-pointer"
                      >
                        {sk.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-white inline-flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-cyan-300" /> Run simulations
                </p>
                <div className="flex flex-col gap-1.5">
                  {project.linkedSimulations.map((sim) => (
                    <button
                      key={`${sim.labId}-${sim.challengeId}`}
                      type="button"
                      onClick={() => onLaunchSimulation(sim.labId, sim.challengeId)}
                      className="px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-[11px] font-medium text-cyan-200 inline-flex items-center justify-between cursor-pointer"
                    >
                      <span>{sim.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Prototype Checklist & Design Notes */}
          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white">Prototype build checklist</h3>
              <span className="font-mono text-slate-400 tabular-nums">
                {state.completedChecklistIds.length}/{project.prototypeChecklist.length} complete
              </span>
            </div>
            <div className="space-y-1.5">
              {project.prototypeChecklist.map((item) => {
                const done = state.completedChecklistIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    className={`w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-200'
                        : 'border-slate-800 bg-[#070B19] text-slate-300'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${done ? 'text-emerald-400' : 'text-slate-600'}`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-2">
              <label className="font-semibold text-white block">Prototype notes & architecture sketch notes</label>
              <textarea
                rows={3}
                value={state.prototypeNotes}
                onChange={(e) => updateState({ prototypeNotes: e.target.value })}
                placeholder="Document wiring values, assay volumes, material choices, or observed simulation numbers..."
                className="w-full rounded-lg bg-[#070B19] border border-slate-800 p-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Right: Decisions Log + Failure & Improvement Journal */}
        <aside className="lg:col-span-5 space-y-5 text-xs">
          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
            <h3 className="font-semibold text-white">Engineering decision log</h3>
            <div className="space-y-2">
              <input
                type="text"
                value={decisionTitle}
                onChange={(e) => setDecisionTitle(e.target.value)}
                placeholder="Decision (e.g., Selected 2×10 kΩ divider)"
                className="w-full rounded-lg bg-[#070B19] border border-slate-800 px-3 py-2 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <input
                type="text"
                value={decisionRationale}
                onChange={(e) => setDecisionRationale(e.target.value)}
                placeholder="Rationale / tradeoff..."
                className="w-full rounded-lg bg-[#070B19] border border-slate-800 px-3 py-2 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddDecision}
                className="px-3.5 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Record decision
              </button>
            </div>
            {state.decisions.length > 0 && (
              <ul className="divide-y divide-slate-800/80 border-t border-slate-800/80 pt-2">
                {state.decisions.map((d) => (
                  <li key={d.id} className="py-2 space-y-0.5">
                    <p className="font-semibold text-slate-100">{d.title}</p>
                    <p className="text-slate-400">{d.rationale}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
            <h3 className="font-semibold text-amber-300">Failures & improvements journal</h3>
            <div className="space-y-2">
              <input
                type="text"
                value={failureDesc}
                onChange={(e) => setFailureDesc(e.target.value)}
                placeholder="Observed failure (e.g., Blank gel at 72 °C anneal)"
                className="w-full rounded-lg bg-[#070B19] border border-slate-800 px-3 py-2 text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={improvementDesc}
                onChange={(e) => setImprovementDesc(e.target.value)}
                placeholder="Corrective improvement..."
                className="w-full rounded-lg bg-[#070B19] border border-slate-800 px-3 py-2 text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddFailure}
                className="px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Log failure & fix
              </button>
            </div>
            {state.failures.length > 0 && (
              <ul className="divide-y divide-slate-800/80 border-t border-slate-800/80 pt-2">
                {state.failures.map((f) => (
                  <li key={f.id} className="py-2 space-y-0.5">
                    <p className="text-rose-300 font-medium">Failure: {f.failure}</p>
                    <p className="text-emerald-300">Improvement: {f.improvement}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="text-[11px] text-slate-500 leading-relaxed px-1">
            Deliverable target: {project.suggestedDeliverable} All Project Forge records are saved
            locally in your browser and marked separate from verified physical lab work.
          </p>
        </aside>
      </div>
    </div>
  );
};
