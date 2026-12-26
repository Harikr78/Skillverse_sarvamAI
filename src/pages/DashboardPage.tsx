import React from 'react';
import { ArrowRight, CheckCircle2, Target } from 'lucide-react';
import { SkillUniverseMap } from '../components/SkillUniverseMap';
import {
  LEARNING_STAGES,
  SKILL_CATALOG,
  STAGE_LABELS,
  WORLDS_META,
} from '../data/catalog';
import type { SimulationRunRecord } from '../simulation/types';
import type {
  ActivityItem,
  AssessmentAttempt,
  ForgeProjectState,
  LearnerProfile,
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
  assessments: AssessmentAttempt[];
  simulationRuns?: SimulationRunRecord[];
  projects?: PortfolioProject[];
  forgeStates?: Record<string, ForgeProjectState>;
  activities: ActivityItem[];
  onNavigate: (page: PageId) => void;
  onSelectSkill: (skill: SkillModule) => void;
  onExploreWorld: (world: WorldId) => void;
  onLaunchLab?: (simId: SimulationId, challengeId?: string) => void;
}

const WORLD_ORDER: WorldId[] = ['engineering', 'ai-future', 'interdisciplinary', 'creative'];

const PRACTICAL_MISSIONS: Array<{
  code: string;
  title: string;
  subtitle: string;
  labId: SimulationId;
  challengeId: string;
  accentClass: string;
}> = [
  {
    code: 'Mission 01',
    title: 'Amplify a 500 bp DNA target',
    subtitle: 'PCR Lab · Assemble mix & run 30 thermal cycles',
    labId: 'pcr',
    challengeId: 'pcr-standard-500',
    accentClass: 'text-cyan-300',
  },
  {
    code: 'Mission 02',
    title: 'Build a safe 5 V LED circuit',
    subtitle: 'Breadboard · Current-limiting resistor & Ohm’s law',
    labId: 'electronics',
    challengeId: 'elec-led-basic',
    accentClass: 'text-sky-300',
  },
  {
    code: 'Mission 03',
    title: 'Diagnose a faulty LED circuit',
    subtitle: 'Breadboard · Measure with multimeter & flip polarity',
    labId: 'electronics',
    challengeId: 'elec-fault-troubleshoot',
    accentClass: 'text-amber-300',
  },
  {
    code: 'Mission 04',
    title: 'Build a 5 V voltage divider',
    subtitle: 'Breadboard · Verify 2.50 V midpoint node',
    labId: 'electronics',
    challengeId: 'elec-voltage-divider',
    accentClass: 'text-violet-300',
  },
  {
    code: 'Mission 05',
    title: 'Create an isometric illustration',
    subtitle: 'Creative Studio · 3 layers & optional focus timer',
    labId: 'drawing',
    challengeId: 'draw-isometric',
    accentClass: 'text-emerald-300',
  },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  profile,
  progress,
  assessments,
  simulationRuns = [],
  projects = [],
  forgeStates = {},
  activities,
  onNavigate,
  onSelectSkill,
  onExploreWorld,
  onLaunchLab,
}) => {
  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center space-y-5">
        <h1 className="text-3xl font-bold text-white tracking-tight">
          Create your learner profile first
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          Skillverse builds your personalized dashboard, skill recommendations, next action, and
          multilingual Sarvam AI tutor context from your onboarding profile—never hardcoded sample
          accounts.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="px-6 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-semibold cursor-pointer"
          >
            Start Onboarding
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-5 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium cursor-pointer"
          >
            Browse Skills First
          </button>
        </div>
      </div>
    );
  }

  // Score recommendations strictly from actual learner profile fields
  const disciplineWord = profile.discipline.toLowerCase().split(/\s+/)[0] || '';
  const goalTokens = [...profile.targetSkills, ...profile.interests]
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);

  const recommended = SKILL_CATALOG.filter((s) => !progress[s.id]?.completed)
    .map((skill) => {
      let score = 0;
      const reasons: string[] = [];
      const hay = `${skill.title} ${skill.subField} ${skill.summary} ${skill.applications.join(
        ' '
      )}`.toLowerCase();

      const matchedToken = goalTokens.find((t) => hay.includes(t));
      if (matchedToken) {
        score += 4;
        reasons.push(`Matches your interest in "${matchedToken}"`);
      }
      if (disciplineWord && hay.includes(disciplineWord)) {
        score += 2;
        reasons.push(`Connects with ${profile.discipline}`);
      }
      if (profile.labAccess === 'No Physical Lab Access' && skill.simulationId) {
        score += 3;
        reasons.push('Interactive 2D lab replaces missing physical equipment');
      }
      if (skill.difficulty === profile.level) {
        score += 1;
      }

      return {
        skill,
        score,
        reason:
          reasons[0] ||
          (skill.world === 'creative'
            ? 'Broadens creative balance alongside technical study'
            : `Suited for ${profile.level.toLowerCase()} level`),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const inProgressSkills = SKILL_CATALOG.filter((s) => {
    const p = progress[s.id];
    return p && p.completedStages.length > 0 && !p.completed;
  });

  const completedSkills = SKILL_CATALOG.filter((s) => progress[s.id]?.completed);

  const avgAssessmentScore =
    assessments.length > 0
      ? Math.round(assessments.reduce((acc, a) => acc + a.score, 0) / assessments.length)
      : null;

  // Meaningful Next Recommended Action
  const resumeCandidate = inProgressSkills[0];
  const nextStage = resumeCandidate
    ? LEARNING_STAGES.find(
        (st) => !(progress[resumeCandidate.id]?.completedStages || []).includes(st)
      ) || 'REFLECT'
    : null;
  const topRecommendation = recommended[0]?.skill || SKILL_CATALOG[0];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Welcome & Profile Summary */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-800/80 pb-6">
        <div className="space-y-2">
          <p className="text-xs text-cyan-300 font-medium">
            {profile.role} · {profile.discipline} · {profile.level}
          </p>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Welcome, {profile.name}
          </h1>
          <p className="text-xs text-slate-400">
            Language: {profile.languageLabel} · Daily goal: {profile.dailyMinutes} min · Lab access:{' '}
            {profile.labAccess}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 whitespace-nowrap cursor-pointer"
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => onNavigate('companion')}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            Ask AI Companion
          </button>
        </div>
      </section>

      {/* Next Recommended Action */}
      <section className="rounded-xl border border-cyan-500/35 bg-[#0C1429] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-300">Next recommended action</p>
          {resumeCandidate && nextStage ? (
            <>
              <h2 className="text-lg font-semibold text-white">
                Continue “{resumeCandidate.title}” — Stage: {STAGE_LABELS[nextStage]}
              </h2>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                {resumeCandidate.stages[nextStage]}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-white">
                Start “{topRecommendation.title}”
              </h2>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                {recommended[0]?.reason || topRecommendation.summary}
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectSkill(resumeCandidate || topRecommendation)}
          className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {resumeCandidate ? 'Resume module' : 'Open module'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Real Progress Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-b border-slate-800/80 pb-8">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">Completed modules</p>
          <p className="text-3xl font-semibold text-white font-mono tabular-nums">
            {completedSkills.length}
            <span className="text-sm text-slate-500 ml-1.5">/ {SKILL_CATALOG.length}</span>
          </p>
        </div>
        <div className="space-y-1 lg:border-l lg:border-slate-800/80 lg:pl-6">
          <p className="text-xs text-slate-400">Ongoing paths</p>
          <p className="text-3xl font-semibold text-cyan-300 font-mono tabular-nums">
            {inProgressSkills.length}
          </p>
        </div>
        <div className="space-y-1 lg:border-l lg:border-slate-800/80 lg:pl-6">
          <p className="text-xs text-slate-400">Assessment average</p>
          <p className="text-3xl font-semibold text-emerald-300 font-mono tabular-nums">
            {avgAssessmentScore !== null ? `${avgAssessmentScore}%` : '—'}
          </p>
        </div>
        <div className="space-y-1 lg:border-l lg:border-slate-800/80 lg:pl-6">
          <p className="text-xs text-slate-400">Recorded activities</p>
          <p className="text-3xl font-semibold text-violet-300 font-mono tabular-nums">
            {activities.length}
          </p>
        </div>
      </section>

      {/* Learner Context & Resources */}
      <section className="grid md:grid-cols-3 gap-6 border-b border-slate-800/80 pb-8 text-xs">
        <div className="space-y-1.5">
          <p className="font-semibold text-slate-200">Target skills & interests</p>
          <p className="text-slate-400 leading-relaxed">
            {[...profile.targetSkills, ...profile.interests].length > 0
              ? [...profile.targetSkills, ...profile.interests].join(' · ')
              : 'Not specified yet — edit your profile to sharpen recommendations.'}
          </p>
        </div>
        <div className="space-y-1.5">
          <p className="font-semibold text-slate-200">Known foundations</p>
          <p className="text-slate-400 leading-relaxed">
            {profile.knownSkills.length > 0
              ? profile.knownSkills.join(' · ')
              : 'No prior skills listed yet.'}
          </p>
        </div>
        <div className="space-y-1.5">
          <p className="font-semibold text-slate-200">Available learning resources</p>
          <p className="text-slate-400 leading-relaxed">
            {profile.availableResources.join(' · ')}
          </p>
        </div>
      </section>

      {/* Practical Missions */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-cyan-300" />
            <h2 className="text-xl font-semibold text-white">Practical missions</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('labs')}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            All labs
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {PRACTICAL_MISSIONS.map((m) => {
            const passed = simulationRuns.some(
              (r) => r.challengeId === m.challengeId && r.passed
            );
            return (
              <button
                key={m.challengeId}
                type="button"
                onClick={() =>
                  onLaunchLab ? onLaunchLab(m.labId, m.challengeId) : onNavigate('labs')
                }
                className={`text-left rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                  passed
                    ? 'border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-400/70'
                    : 'border-slate-800 bg-[#0C1224] hover:border-cyan-400/50'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className={m.accentClass}>{m.code}</span>
                    {passed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <h3 className="text-sm font-semibold text-white leading-snug">{m.title}</h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{m.subtitle}</p>
                </div>
                <span className="text-[11px] font-medium text-cyan-300 inline-flex items-center gap-1">
                  {passed ? 'Run again' : 'Launch mission'}
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Personal Skill Universe & Skill Graph */}
      <SkillUniverseMap
        progress={progress}
        assessments={assessments}
        simulationRuns={simulationRuns}
        projects={projects}
        forgeStates={forgeStates}
        onSelectSkill={onSelectSkill}
        onOpenForge={() => onNavigate('forge')}
      />

      {/* Main Content Split */}
      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          {/* Ongoing Paths */}
          {inProgressSkills.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-white">Ongoing learning paths</h2>
              <div className="space-y-3">
                {inProgressSkills.map((skill) => {
                  const done = progress[skill.id]?.completedStages.length || 0;
                  const pct = Math.round((done / LEARNING_STAGES.length) * 100);
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => onSelectSkill(skill)}
                      className="w-full text-left rounded-xl border border-slate-800 bg-[#0C1224] hover:border-cyan-400/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer"
                    >
                      <div className="space-y-1">
                        <p className="text-xs text-slate-400">
                          {WORLDS_META[skill.world].title} · {skill.subField}
                        </p>
                        <h3 className="text-base font-semibold text-white">{skill.title}</h3>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="w-28 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-cyan-400" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="font-mono text-xs text-cyan-300 tabular-nums w-9 text-right">
                          {pct}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Personalized Recommendations */}
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-xl font-semibold text-white">Recommended from your profile</h2>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                Explore all
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              {recommended.map(({ skill, reason }) => {
                const meta = WORLDS_META[skill.world];
                const prog = progress[skill.id];
                const pct = prog
                  ? Math.round((prog.completedStages.length / LEARNING_STAGES.length) * 100)
                  : 0;
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => onSelectSkill(skill)}
                    className={`text-left rounded-xl border border-slate-800 bg-[#0C1224] p-5 flex flex-col justify-between space-y-4 transition-colors cursor-pointer ${meta.borderHover}`}
                  >
                    <div className="space-y-2">
                      <p className="text-xs text-slate-400">
                        <span className={meta.accentText}>{meta.shortTitle}</span> ·{' '}
                        {skill.subField} · {skill.durationHours}h
                      </p>
                      <h3 className="text-base font-semibold text-white">{skill.title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{skill.summary}</p>
                      <p className="text-[11px] text-cyan-300/90 pt-1">{reason}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
                      <span className="text-slate-400">
                        {skill.simulationId ? 'Includes 2D lab' : skill.difficulty}
                      </span>
                      <span className="text-cyan-300 font-medium font-mono tabular-nums">
                        {pct > 0 ? `${pct}%` : 'Start'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Four Worlds */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Four learning worlds</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {WORLD_ORDER.map((id) => {
                const meta = WORLDS_META[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onExploreWorld(id)}
                    className={`text-left rounded-xl border border-slate-800 bg-[#0C1224] p-4 transition-colors cursor-pointer ${meta.borderHover}`}
                  >
                    <div className={`text-sm font-semibold ${meta.accentText}`}>{meta.title}</div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{meta.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Rail */}
        <aside className="lg:col-span-4 space-y-5">
          <h2 className="text-xl font-semibold text-white">Recent activity</h2>
          {activities.length === 0 ? (
            <div className="border-t border-slate-800/80 pt-5 text-xs text-slate-400 leading-relaxed space-y-3">
              <p>
                No activity recorded yet. Complete a PCR thermal run, verify a breadboard circuit,
                save a drawing, or take an assessment to track progress here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('labs')}
                className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
              >
                Open Simulation Labs
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-800/80 border-t border-slate-800/80">
              {activities.slice(0, 8).map((item) => (
                <li key={item.id} className="py-3.5 space-y-1">
                  <p className="text-xs text-slate-200 leading-snug">{item.title}</p>
                  <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {new Date(item.timestamp).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
};
