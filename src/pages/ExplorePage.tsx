import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { LEARNING_STAGES, SKILL_CATALOG, WORLDS_META } from '../data/catalog';
import type { SkillModule, SkillProgress, WorldId } from '../types/skillverse';

interface ExplorePageProps {
  initialWorld?: WorldId | 'all';
  progress: Record<string, SkillProgress>;
  onSelectSkill: (skill: SkillModule) => void;
}

const WORLD_TABS: Array<{ id: WorldId | 'all'; label: string }> = [
  { id: 'all', label: 'All Worlds' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'ai-future', label: 'AI & Future' },
  { id: 'interdisciplinary', label: 'Interdisciplinary' },
  { id: 'creative', label: 'Creative' },
];

export const ExplorePage: React.FC<ExplorePageProps> = ({
  initialWorld = 'all',
  progress,
  onSelectSkill,
}) => {
  const [query, setQuery] = useState('');
  const [worldFilter, setWorldFilter] = useState<WorldId | 'all'>(initialWorld);
  const [difficulty, setDifficulty] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>(
    'all'
  );
  const [onlySimLabs, setOnlySimLabs] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SKILL_CATALOG.filter((skill) => {
      if (worldFilter !== 'all' && skill.world !== worldFilter) return false;
      if (difficulty !== 'all' && skill.difficulty !== difficulty) return false;
      if (onlySimLabs && !skill.simulationId) return false;
      if (q) {
        const hay = `${skill.title} ${skill.subField} ${skill.summary} ${skill.applications.join(
          ' '
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, worldFilter, difficulty, onlySimLabs]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-slate-800/80 pb-6">
        <h1 className="text-3xl font-bold text-white tracking-tight">Explore skills</h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Search across engineering fundamentals, AI-era capabilities, interdisciplinary fusions, and
          creative arts—all following the same seven-stage practical cycle.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0C1224] border border-slate-800 w-fit max-w-full overflow-x-auto">
          {WORLD_TABS.map((tab) => {
            const active = worldFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorldFilter(tab.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search PCR, breadboard, CAD, biosensors, sketching..."
              className="w-full rounded-lg bg-[#0C1224] border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              aria-label="Filter by difficulty"
              className="w-full rounded-lg bg-[#0C1224] border border-slate-800 px-3.5 py-2.5 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="all">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlySimLabs}
                onChange={(e) => setOnlySimLabs(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>With 2D lab only</span>
            </label>
            <span className="font-mono text-slate-500 tabular-nums">{filtered.length} shown</span>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-12 text-center space-y-3">
          <p className="text-sm text-slate-300">No modules match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setWorldFilter('all');
              setDifficulty('all');
              setOnlySimLabs(false);
            }}
            className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((skill) => {
            const meta = WORLDS_META[skill.world];
            const prog = progress[skill.id];
            const doneCount = prog?.completedStages.length || 0;
            const pct = Math.round((doneCount / LEARNING_STAGES.length) * 100);

            return (
              <article
                key={skill.id}
                className={`rounded-xl border border-slate-800 bg-[#0C1224] p-6 flex flex-col justify-between space-y-5 transition-colors ${meta.borderHover}`}
              >
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-400">
                    <span className={meta.accentText}>{meta.shortTitle}</span> · {skill.subField} ·{' '}
                    {skill.difficulty}
                  </p>
                  <h2 className="text-lg font-semibold text-white leading-snug">{skill.title}</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">{skill.summary}</p>
                  <ul className="space-y-1 pt-2 text-xs text-slate-300">
                    {skill.objectives.slice(0, 2).map((obj, idx) => (
                      <li key={idx} className="leading-snug">
                        · {obj}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-xs">
                  <span className="text-slate-400 font-mono tabular-nums">
                    {skill.durationHours}h
                    {skill.simulationId ? ' · 2D Lab' : ''}
                    {prog?.completed ? ' · Completed' : pct > 0 ? ` · ${pct}%` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectSkill(skill)}
                    className="font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap cursor-pointer"
                  >
                    Open module
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
