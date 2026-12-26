import React, { useMemo, useState } from 'react';
import { ArrowRight, Compass, Hammer } from 'lucide-react';
import { SKILL_CATALOG, WORLDS_META } from '../data/catalog';
import { FORGE_PROJECTS, SKILL_PREREQUISITES } from '../data/expansion';
import type { SimulationRunRecord } from '../simulation/types';
import type {
  AssessmentAttempt,
  ForgeProjectState,
  PortfolioProject,
  SkillModule,
  SkillProgress,
  WorldId,
} from '../types/skillverse';

interface SkillUniverseMapProps {
  progress: Record<string, SkillProgress>;
  assessments: AssessmentAttempt[];
  simulationRuns?: SimulationRunRecord[];
  projects?: PortfolioProject[];
  forgeStates?: Record<string, ForgeProjectState>;
  onSelectSkill: (skill: SkillModule) => void;
  onOpenForge?: () => void;
}

type NodeStatus = 'unexplored' | 'explored' | 'practised' | 'assessed' | 'completed';

interface NodePos {
  id: string;
  x: number;
  y: number;
  shortLabel: string;
}

const NODE_POSITIONS: Record<string, NodePos> = {
  // World 1 — Engineering & Technical
  'biotech-pcr': { id: 'biotech-pcr', x: 165, y: 120, shortLabel: 'PCR Lab' },
  'chem-reactor': { id: 'chem-reactor', x: 95, y: 205, shortLabel: 'Reactors' },
  'ece-breadboard': { id: 'ece-breadboard', x: 255, y: 190, shortLabel: 'Breadboard' },
  'mech-cad-cnc': { id: 'mech-cad-cnc', x: 155, y: 295, shortLabel: 'CAD & CNC' },
  'civil-structural': { id: 'civil-structural', x: 85, y: 375, shortLabel: 'Structural' },
  'cs-cyber-cloud': { id: 'cs-cyber-cloud', x: 295, y: 95, shortLabel: 'Cyber & Cloud' },

  // World 2 — AI & Future Skills
  'ai-genai-literacy': { id: 'ai-genai-literacy', x: 560, y: 95, shortLabel: 'GenAI Literacy' },
  'ai-digital-twins': { id: 'ai-digital-twins', x: 665, y: 175, shortLabel: 'Digital Twins' },
  'ai-product-dev': { id: 'ai-product-dev', x: 755, y: 255, shortLabel: 'Product Dev' },

  // World 3 — Interdisciplinary Fusion
  'inter-biosensors': { id: 'inter-biosensors', x: 390, y: 220, shortLabel: 'Biosensors' },
  'inter-comp-bio': { id: 'inter-comp-bio', x: 430, y: 125, shortLabel: 'Comp Bio' },
  'inter-smart-farming': { id: 'inter-smart-farming', x: 415, y: 318, shortLabel: 'Smart Farming' },
  'inter-intelligent-mfg': { id: 'inter-intelligent-mfg', x: 515, y: 265, shortLabel: 'Smart Mfg' },

  // World 4 — Creative & Human
  'creative-sketching': { id: 'creative-sketching', x: 615, y: 375, shortLabel: 'Drawing Studio' },
  'creative-storytelling': { id: 'creative-storytelling', x: 745, y: 355, shortLabel: 'Storytelling' },
  'creative-sound-photo': { id: 'creative-sound-photo', x: 725, y: 425, shortLabel: 'Photo & Sound' },
};

const INTERDISCIPLINARY_EDGES: Array<[string, string]> = [
  ['biotech-pcr', 'inter-biosensors'],
  ['biotech-pcr', 'inter-comp-bio'],
  ['biotech-pcr', 'chem-reactor'],
  ['ece-breadboard', 'inter-biosensors'],
  ['ece-breadboard', 'inter-smart-farming'],
  ['ece-breadboard', 'ai-digital-twins'],
  ['mech-cad-cnc', 'inter-intelligent-mfg'],
  ['mech-cad-cnc', 'civil-structural'],
  ['mech-cad-cnc', 'creative-sketching'],
  ['cs-cyber-cloud', 'ai-genai-literacy'],
  ['cs-cyber-cloud', 'ai-digital-twins'],
  ['ai-genai-literacy', 'inter-comp-bio'],
  ['ai-genai-literacy', 'inter-intelligent-mfg'],
  ['ai-digital-twins', 'inter-intelligent-mfg'],
  ['ai-product-dev', 'creative-storytelling'],
  ['ai-product-dev', 'creative-sketching'],
  ['inter-smart-farming', 'creative-storytelling'],
  ['creative-sketching', 'creative-sound-photo'],
];

const WORLD_ACCENT_HEX: Record<WorldId, string> = {
  engineering: '#22D3EE',
  'ai-future': '#A78BFA',
  interdisciplinary: '#60A5FA',
  creative: '#34D399',
};

const STATUS_STYLE: Record<NodeStatus, { label: string; badgeClass: string; ringColor: string }> = {
  unexplored: {
    label: 'Unexplored',
    badgeClass: 'text-slate-400 border-slate-700 bg-slate-900/70',
    ringColor: '#334155',
  },
  explored: {
    label: 'Explored',
    badgeClass: 'text-sky-300 border-sky-500/40 bg-sky-500/10',
    ringColor: '#38BDF8',
  },
  practised: {
    label: 'Practised',
    badgeClass: 'text-cyan-300 border-cyan-500/50 bg-cyan-500/10',
    ringColor: '#22D3EE',
  },
  assessed: {
    label: 'Assessed',
    badgeClass: 'text-violet-300 border-violet-500/50 bg-violet-500/10',
    ringColor: '#A78BFA',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'text-emerald-300 border-emerald-500/60 bg-emerald-500/15',
    ringColor: '#34D399',
  },
};

const WORLD_LABELS: Array<{ world: WorldId; x: number; y: number; text: string }> = [
  { world: 'engineering', x: 70, y: 42, text: 'ENGINEERING & TECHNICAL' },
  { world: 'interdisciplinary', x: 350, y: 42, text: 'INTERDISCIPLINARY FUSION' },
  { world: 'ai-future', x: 590, y: 42, text: 'AI & FUTURE SKILLS' },
  { world: 'creative', x: 595, y: 325, text: 'CREATIVE & HUMAN' },
];

export const SkillUniverseMap: React.FC<SkillUniverseMapProps> = ({
  progress,
  assessments,
  simulationRuns = [],
  projects = [],
  forgeStates = {},
  onSelectSkill,
  onOpenForge,
}) => {
  const [worldFilter, setWorldFilter] = useState<WorldId | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>('inter-biosensors');

  const nodeStatuses = useMemo(() => {
    const map: Record<string, NodeStatus> = {};
    const assessedSkillIds = new Set(assessments.map((a) => a.skillId));
    const ranLabIds = new Set<string>(simulationRuns.map((r) => r.labId));
    const hasDrawingProject = projects.some((p) => p.artifactType === 'Creative Sketch');

    for (const skill of SKILL_CATALOG) {
      const p = progress[skill.id];
      const stages = p?.completedStages || [];
      if (p?.completed) {
        map[skill.id] = 'completed';
      } else if (assessedSkillIds.has(skill.id) || stages.includes('ASSESS')) {
        map[skill.id] = 'assessed';
      } else if (
        stages.includes('PRACTISE') ||
        stages.includes('TROUBLESHOOT') ||
        stages.includes('CREATE') ||
        (skill.simulationId && ranLabIds.has(skill.simulationId)) ||
        (skill.id === 'creative-sketching' && hasDrawingProject)
      ) {
        map[skill.id] = 'practised';
      } else if (stages.length > 0) {
        map[skill.id] = 'explored';
      } else {
        map[skill.id] = 'unexplored';
      }
    }
    return map;
  }, [progress, assessments, simulationRuns, projects]);

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    const unexploredByWorld: Record<WorldId, number> = {
      engineering: 0,
      'ai-future': 0,
      interdisciplinary: 0,
      creative: 0,
    };
    for (const skill of SKILL_CATALOG) {
      const st = nodeStatuses[skill.id];
      if (st === 'unexplored') unexploredByWorld[skill.world] += 1;
      else active += 1;
      if (st === 'completed') completed += 1;
    }
    const nextWorld = (Object.entries(unexploredByWorld).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      'engineering') as WorldId;
    const completedSims = new Set(simulationRuns.filter((r) => r.passed).map((r) => r.challengeId)).size;
    const completedForge = Object.values(forgeStates).filter((f) => f.status === 'Completed').length;
    const creativeCount = projects.filter((p) => p.artifactType === 'Creative Sketch').length;
    const realWorldCount = projects.filter((p) => p.verificationType === 'Verified Real-World').length;
    return {
      active,
      completed,
      completedSims,
      completedForge,
      creativeCount,
      realWorldCount,
      nextWorld,
      nextCount: unexploredByWorld[nextWorld],
    };
  }, [nodeStatuses, simulationRuns, forgeStates, projects]);

  const selectedSkill =
    SKILL_CATALOG.find((s) => s.id === selectedId) || SKILL_CATALOG[0];
  const selectedStatus = nodeStatuses[selectedSkill.id] || 'unexplored';
  const selectedStatusStyle = STATUS_STYLE[selectedStatus];
  const prereqIds = SKILL_PREREQUISITES[selectedSkill.id] || [];
  const relatedProjects = FORGE_PROJECTS.filter((fp) =>
    fp.requiredSkillIds.includes(selectedSkill.id)
  );

  return (
    <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">
              Personal Skill Universe & Skill Graph
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Visualizing prerequisites, interdisciplinary links, creative explorations, and Project
            Forge applications — simulated progress is tracked separately from real-world credentials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#070B19] border border-slate-800 text-[11px]">
          {(['all', 'engineering', 'ai-future', 'interdisciplinary', 'creative'] as const).map(
            (w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWorldFilter(w)}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
                  worldFilter === w
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {w === 'all' ? 'All Worlds' : WORLDS_META[w].shortTitle}
              </button>
            )
          )}
        </div>
      </div>

      {/* Growth snapshot strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-[11px] font-mono tabular-nums">
        <div className="rounded-lg border border-slate-800 bg-[#070B19] px-3 py-2">
          <p className="font-sans text-slate-500">Under development</p>
          <p className="text-base font-semibold text-cyan-300">{counts.active}/{SKILL_CATALOG.length}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#070B19] px-3 py-2">
          <p className="font-sans text-slate-500">Sims passed (Sim)</p>
          <p className="text-base font-semibold text-emerald-300">{counts.completedSims}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#070B19] px-3 py-2">
          <p className="font-sans text-slate-500">Forge projects</p>
          <p className="text-base font-semibold text-violet-300">{counts.completedForge}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#070B19] px-3 py-2">
          <p className="font-sans text-slate-500">Creative pieces</p>
          <p className="text-base font-semibold text-emerald-300">{counts.creativeCount}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#070B19] px-3 py-2 col-span-2 sm:col-span-1">
          <p className="font-sans text-slate-500">Verified real-world</p>
          <p className="text-base font-semibold text-slate-200">{counts.realWorldCount}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 rounded-lg border border-slate-800/90 bg-[#070B19] overflow-hidden">
          <svg
            viewBox="0 0 860 465"
            className="w-full h-auto block"
            role="img"
            aria-label="Interactive Skill Graph mapping disciplines, prerequisites, and interdisciplinary links"
          >
            <ellipse cx="185" cy="225" rx="150" ry="185" fill="#22D3EE" fillOpacity="0.025" stroke="#22D3EE" strokeOpacity="0.12" strokeDasharray="4 6" />
            <ellipse cx="440" cy="210" rx="115" ry="145" fill="#60A5FA" fillOpacity="0.025" stroke="#60A5FA" strokeOpacity="0.14" strokeDasharray="4 6" />
            <ellipse cx="660" cy="170" rx="145" ry="125" fill="#A78BFA" fillOpacity="0.025" stroke="#A78BFA" strokeOpacity="0.12" strokeDasharray="4 6" />
            <ellipse cx="685" cy="380" rx="135" ry="70" fill="#34D399" fillOpacity="0.03" stroke="#34D399" strokeOpacity="0.14" strokeDasharray="4 6" />

            {WORLD_LABELS.map((lbl) => (
              <text
                key={lbl.world}
                x={lbl.x}
                y={lbl.y}
                fill={WORLD_ACCENT_HEX[lbl.world]}
                fillOpacity="0.65"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                letterSpacing="1.2"
              >
                {lbl.text}
              </text>
            ))}

            {INTERDISCIPLINARY_EDGES.map(([fromId, toId]) => {
              const a = NODE_POSITIONS[fromId];
              const b = NODE_POSITIONS[toId];
              if (!a || !b) return null;
              const fromActive = nodeStatuses[fromId] !== 'unexplored';
              const toActive = nodeStatuses[toId] !== 'unexplored';
              const connectedToSelected = selectedId === fromId || selectedId === toId;
              const skillA = SKILL_CATALOG.find((s) => s.id === fromId);
              const skillB = SKILL_CATALOG.find((s) => s.id === toId);
              const dimmed =
                worldFilter !== 'all' &&
                skillA?.world !== worldFilter &&
                skillB?.world !== worldFilter;

              return (
                <line
                  key={`${fromId}-${toId}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={
                    connectedToSelected
                      ? '#22D3EE'
                      : fromActive && toActive
                        ? '#34D399'
                        : '#334155'
                  }
                  strokeOpacity={dimmed ? 0.12 : connectedToSelected ? 0.9 : fromActive || toActive ? 0.55 : 0.4}
                  strokeWidth={connectedToSelected ? 2 : 1.2}
                />
              );
            })}

            {SKILL_CATALOG.map((skill) => {
              const pos = NODE_POSITIONS[skill.id];
              if (!pos) return null;
              const status = nodeStatuses[skill.id];
              const accent = WORLD_ACCENT_HEX[skill.world];
              const ringColor = status === 'unexplored' ? '#334155' : STATUS_STYLE[status].ringColor;
              const isSelected = selectedId === skill.id;
              const dimmed = worldFilter !== 'all' && skill.world !== worldFilter;
              const filled =
                status === 'completed' || status === 'assessed' || status === 'practised';

              return (
                <g
                  key={skill.id}
                  onClick={() => setSelectedId(skill.id)}
                  style={{ cursor: 'pointer', opacity: dimmed ? 0.28 : 1 }}
                >
                  {isSelected && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={20}
                      fill={accent}
                      fillOpacity="0.14"
                      stroke={accent}
                      strokeOpacity="0.7"
                      strokeWidth="1.5"
                    />
                  )}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isSelected ? 11.5 : 9.5}
                    fill={filled ? ringColor : '#0C1224'}
                    stroke={status === 'unexplored' ? accent : ringColor}
                    strokeOpacity={status === 'unexplored' ? 0.55 : 1}
                    strokeWidth={isSelected ? 2.5 : 2}
                  />
                  {status === 'completed' && (
                    <circle cx={pos.x} cy={pos.y} r={3.5} fill="#070B19" />
                  )}
                  {status === 'explored' && (
                    <circle cx={pos.x} cy={pos.y} r={3} fill={ringColor} />
                  )}
                  <text
                    x={pos.x}
                    y={pos.y + 23}
                    textAnchor="middle"
                    fill={isSelected ? '#F8FAFC' : '#CBD5E1'}
                    fontSize="10.5"
                    fontFamily="Inter, system-ui, sans-serif"
                    fontWeight={isSelected ? 600 : 400}
                  >
                    {pos.shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Details: Prerequisites, Connections, Project Applications */}
        <div className="lg:col-span-4 rounded-lg border border-slate-800/90 bg-[#070B19] p-4 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={WORLDS_META[selectedSkill.world].accentText}>
                {WORLDS_META[selectedSkill.world].title}
              </span>
              <span className={`px-2 py-0.5 rounded border font-medium ${selectedStatusStyle.badgeClass}`}>
                {selectedStatusStyle.label}
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white leading-snug">
                {selectedSkill.title}
              </h3>
              <p className="text-slate-400 leading-relaxed">{selectedSkill.summary}</p>
            </div>

            {/* Prerequisites */}
            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <p className="text-[11px] text-slate-500">Skill prerequisites</p>
              {prereqIds.length === 0 ? (
                <p className="text-[11px] text-emerald-300">Entry-level foundation (no prior modules required).</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {prereqIds.map((pid) => {
                    const p = SKILL_CATALOG.find((s) => s.id === pid);
                    if (!p) return null;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => setSelectedId(pid)}
                        className="px-2 py-1 rounded border border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-200 cursor-pointer"
                      >
                        {NODE_POSITIONS[pid]?.shortLabel || p.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Related Skills */}
            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <p className="text-[11px] text-slate-500">Connected skills</p>
              <div className="flex flex-wrap gap-1.5">
                {INTERDISCIPLINARY_EDGES.filter(
                  ([a, b]) => a === selectedSkill.id || b === selectedSkill.id
                ).map(([a, b]) => {
                  const otherId = a === selectedSkill.id ? b : a;
                  const other = SKILL_CATALOG.find((s) => s.id === otherId);
                  if (!other) return null;
                  return (
                    <button
                      key={other.id}
                      type="button"
                      onClick={() => setSelectedId(other.id)}
                      className="px-2 py-1 rounded border border-slate-800 bg-[#0C1224] hover:border-cyan-400/50 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                    >
                      {NODE_POSITIONS[other.id]?.shortLabel || other.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Project Forge Applications */}
            {relatedProjects.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                  <Hammer className="w-3 h-3 text-violet-300" /> Project applications
                </p>
                <div className="space-y-1">
                  {relatedProjects.map((rp) => (
                    <button
                      key={rp.id}
                      type="button"
                      onClick={() => onOpenForge?.()}
                      className="w-full text-left px-2.5 py-1.5 rounded border border-slate-800 bg-[#0C1224] hover:border-violet-400/50 text-[11px] text-violet-200 flex items-center justify-between cursor-pointer"
                    >
                      <span>{rp.title}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectSkill(selectedSkill)}
            className="w-full px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            Open module
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-400 pt-1">
        {(Object.keys(STATUS_STYLE) as NodeStatus[]).map((st) => (
          <span key={st} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full border"
              style={{
                backgroundColor:
                  st === 'unexplored' || st === 'explored'
                    ? '#0C1224'
                    : STATUS_STYLE[st].ringColor,
                borderColor: STATUS_STYLE[st].ringColor,
              }}
            />
            {STATUS_STYLE[st].label}
          </span>
        ))}
        <span className="text-slate-500 sm:ml-auto">
          Next suggested frontier:{' '}
          <strong className={WORLDS_META[counts.nextWorld].accentText}>
            {WORLDS_META[counts.nextWorld].shortTitle}
          </strong>{' '}
          ({counts.nextCount} unexplored)
        </span>
      </div>
    </section>
  );
};
