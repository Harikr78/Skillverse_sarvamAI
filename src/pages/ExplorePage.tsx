import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ALL_COURSES, courseToSkillModule } from '../data/courses';
import { recommendCoursesForLearner } from '../services/recommendationEngine';
import type {
  AssessmentAttempt,
  CourseCategory,
  CourseProgress,
  DiagnosticAttempt,
  LearnerProfile,
  PageId,
  SkillModule,
  SkillProgress,
  WorldId,
} from '../types/skillverse';

interface ExplorePageProps {
  initialWorld?: WorldId | 'all';
  profile?: LearnerProfile | null;
  progress: Record<string, SkillProgress>;
  courseProgress?: Record<string, CourseProgress>;
  assessments?: AssessmentAttempt[];
  diagnostics?: DiagnosticAttempt[];
  onSelectSkill: (skill: SkillModule) => void;
  onNavigate?: (page: PageId) => void;
}

const CATEGORY_TABS: Array<{ id: CourseCategory | 'all' | 'recommended'; label: string }> = [
  { id: 'all', label: 'All Courses' },
  { id: 'recommended', label: 'For You' },
  { id: 'Engineering', label: 'Engineering' },
  { id: 'AI & Future', label: 'AI & Future' },
  { id: 'Interdisciplinary', label: 'Interdisciplinary' },
  { id: 'Visual & Creative', label: 'Creative' },
  { id: 'Content Creation', label: 'Content' },
  { id: 'Freelancing & Income', label: 'Freelancing' },
];

export const ExplorePage: React.FC<ExplorePageProps> = ({
  initialWorld = 'all',
  profile = null,
  progress,
  courseProgress = {},
  assessments = [],
  diagnostics = [],
  onSelectSkill,
  onNavigate,
}) => {
  const initialCat: CourseCategory | 'all' | 'recommended' =
    initialWorld === 'engineering'
      ? 'Engineering'
      : initialWorld === 'ai-future'
        ? 'AI & Future'
        : initialWorld === 'interdisciplinary'
          ? 'Interdisciplinary'
          : initialWorld === 'creative'
            ? 'Visual & Creative'
            : 'all';

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<CourseCategory | 'all' | 'recommended'>(initialCat);
  const [difficulty, setDifficulty] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>(
    'all'
  );
  const [onlyInteractive, setOnlyInteractive] = useState(false);

  const recMap = useMemo(() => {
    if (!profile) return new Map();
    const recs = recommendCoursesForLearner({
      profile,
      progress,
      courseProgress,
      assessments,
      diagnostics,
      limit: ALL_COURSES.length,
    });
    return new Map(recs.map((r) => [r.course.id, r]));
  }, [profile, progress, courseProgress, assessments, diagnostics]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = ALL_COURSES.filter((c) => {
      if (catFilter !== 'all' && catFilter !== 'recommended' && c.category !== catFilter) {
        return false;
      }
      if (difficulty !== 'all' && c.difficulty !== difficulty) return false;
      if (onlyInteractive && !c.simulationId) return false;
      if (q) {
        const hay = `${c.title} ${c.category} ${c.subField} ${c.summary} ${c.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (catFilter === 'recommended' && profile) {
      list = [...list].sort(
        (a, b) => (recMap.get(b.id)?.score ?? -99) - (recMap.get(a.id)?.score ?? -99)
      );
    }
    return list;
  }, [query, catFilter, difficulty, onlyInteractive, profile, recMap]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold text-white tracking-tight">Course Library</h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Every course follows the same 12-stage curriculum—from foundations and tools to
            troubleshooting, real projects, and freelance or professional workflows.
          </p>
        </div>

        {onNavigate && (
          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
            <button type="button" onClick={() => onNavigate('missions')} className="hover:text-cyan-300 cursor-pointer">Missions</button>
            <button type="button" onClick={() => onNavigate('instruments')} className="hover:text-cyan-300 cursor-pointer">Instruments</button>
            <button type="button" onClick={() => onNavigate('forge')} className="hover:text-cyan-300 cursor-pointer">Project Forge</button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B1122] border border-slate-800 w-fit max-w-full overflow-x-auto">
          {CATEGORY_TABS.map((tab) => {
            const active = catFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCatFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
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
              placeholder="Search PCR, video editing, typography, photography, SEO, freelancing..."
              className="w-full rounded-lg bg-[#0B1122] border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              aria-label="Filter by difficulty"
              className="w-full rounded-lg bg-[#0B1122] border border-slate-800 px-3.5 py-2.5 text-sm text-slate-200"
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
                checked={onlyInteractive}
                onChange={(e) => setOnlyInteractive(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>With lab / studio</span>
            </label>
            <span className="font-mono text-slate-500 tabular-nums">{filtered.length} courses</span>
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0B1122] p-12 text-center space-y-3">
          <p className="text-sm text-slate-300">No courses match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCatFilter('all');
              setDifficulty('all');
              setOnlyInteractive(false);
            }}
            className="text-xs font-medium text-cyan-300 hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((course) => {
            const rec = recMap.get(course.id);
            const cp = courseProgress[course.id];
            const doneCount = cp ? cp.completedStageIds.length : 0;
            const legacyPct = progress[course.id]?.completedStages.length
              ? Math.round((progress[course.id].completedStages.length / 7) * 100)
              : 0;
            const pct = cp ? Math.round((doneCount / 12) * 100) : legacyPct;

            return (
              <article
                key={course.id}
                className="rounded-xl border border-slate-800 bg-[#0B1122] hover:border-cyan-400/50 p-6 flex flex-col justify-between space-y-4 transition-colors"
              >
                <div className="space-y-2">
                  <p className="text-xs text-slate-400">
                    {course.category} · {course.difficulty} · {course.durationHours}h
                  </p>
                  <h2 className="text-lg font-semibold text-white leading-snug">{course.title}</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">{course.summary}</p>
                  {rec && catFilter === 'recommended' && (
                    <p className="text-[11px] text-cyan-300 pt-1">{rec.reasons[0]}</p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-xs">
                  <span className="text-slate-400 font-mono tabular-nums">
                    {course.simulationId ? 'Interactive studio' : '12 stages'}
                    {pct > 0 ? ` · ${pct}%` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectSkill(courseToSkillModule(course))}
                    className="font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap cursor-pointer"
                  >
                    Open course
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
