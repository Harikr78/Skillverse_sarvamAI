import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { INDIAN_LANGUAGES, RESOURCE_OPTIONS } from '../data/catalog';
import { ONBOARDING_DIAGNOSTIC_QUESTIONS } from '../data/courses';
import { recommendCoursesForLearner } from '../services/recommendationEngine';
import type {
  DiagnosticAttempt,
  LanguageCode,
  LearnerObjective,
  LearnerProfile,
  LearningPreference,
} from '../types/skillverse';

interface OnboardingPageProps {
  initialProfile: LearnerProfile | null;
  onSaveProfile: (profile: LearnerProfile, initialDiagnostics?: DiagnosticAttempt[]) => void;
}

const DISCIPLINES = [
  'Mechanical Engineering',
  'Computer Science & AI',
  'Electrical & Electronics',
  'Biotechnology',
  'Civil Engineering',
  'Chemical Engineering',
  'Design / Creative Media',
  'Business / Content / Freelancing',
  'Interdisciplinary / Other',
];

const OBJECTIVE_OPTIONS: Array<{ id: LearnerObjective; label: string }> = [
  { id: 'career', label: 'Job / Career growth' },
  { id: 'freelancing', label: 'Freelancing & income' },
  { id: 'creative', label: 'Creative expression' },
  { id: 'entrepreneurship', label: 'Building a startup/product' },
  { id: 'research', label: 'Research & labs' },
  { id: 'academics', label: 'Academic mastery' },
];

const LEARNING_PREFS: Array<{ id: LearningPreference; label: string }> = [
  { id: 'simulations', label: 'Interactive labs' },
  { id: 'projects', label: 'Real-world projects' },
  { id: 'step-by-step', label: 'Step-by-step lessons' },
  { id: 'audio-first', label: 'Audio explanations' },
  { id: 'reading', label: 'Concise reading' },
];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  initialProfile,
  onSaveProfile,
}) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(initialProfile?.name || '');
  const [discipline, setDiscipline] = useState(initialProfile?.discipline || DISCIPLINES[0]);
  const [role, setRole] = useState<LearnerProfile['role']>(initialProfile?.role || 'Student');
  const [level, setLevel] = useState<LearnerProfile['level']>(initialProfile?.level || 'Beginner');
  const [educationBackground, setEducationBackground] = useState(
    initialProfile?.educationBackground || ''
  );

  // Step 2: Goals, resources, decoupled text & audio languages
  const [objectives, setObjectives] = useState<LearnerObjective[]>(
    initialProfile?.objectives || ['career']
  );
  const [knownText, setKnownText] = useState((initialProfile?.knownSkills || []).join(', '));
  const [targetText, setTargetText] = useState((initialProfile?.targetSkills || []).join(', '));
  const [interestsText, setInterestsText] = useState((initialProfile?.interests || []).join(', '));
  const [softwareText, setSoftwareText] = useState(
    (initialProfile?.softwareExperience || []).join(', ')
  );
  const [textLanguageCode, setTextLanguageCode] = useState<LanguageCode>(
    initialProfile?.textLanguageCode || initialProfile?.languageCode || 'en-IN'
  );
  const [audioLanguageCode, setAudioLanguageCode] = useState<LanguageCode>(
    initialProfile?.audioLanguageCode || initialProfile?.languageCode || 'en-IN'
  );
  const [dailyMinutes, setDailyMinutes] = useState(initialProfile?.dailyMinutes || 30);
  const [labAccess, setLabAccess] = useState<LearnerProfile['labAccess']>(
    initialProfile?.labAccess || 'No Physical Lab Access'
  );
  const [budgetPreference, setBudgetPreference] = useState<'free-only' | 'mixed'>(
    initialProfile?.budgetPreference || 'free-only'
  );
  const [learningPreferences, setLearningPreferences] = useState<LearningPreference[]>(
    initialProfile?.learningPreferences || ['simulations', 'step-by-step']
  );
  const [availableResources, setAvailableResources] = useState<string[]>(
    initialProfile?.availableResources || ['Laptop / Desktop browser']
  );

  // Step 3: Optional Diagnostic Check
  const [diagAnswers, setDiagAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState('');

  const splitCommaList = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

  const toggleItem = <T,>(list: T[], val: T, setter: (next: T[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const draftProfile: LearnerProfile = useMemo(() => {
    const langObj =
      INDIAN_LANGUAGES.find((l) => l.code === textLanguageCode) || INDIAN_LANGUAGES[0];
    return {
      name: name.trim() || 'Learner',
      discipline,
      role,
      level,
      educationBackground: educationBackground.trim(),
      softwareExperience: splitCommaList(softwareText),
      objectives,
      knownSkills: splitCommaList(knownText),
      targetSkills: splitCommaList(targetText),
      interests: splitCommaList(interestsText),
      languageCode: textLanguageCode,
      languageLabel: langObj.label,
      textLanguageCode,
      audioLanguageCode,
      budgetPreference,
      learningPreferences,
      dailyMinutes,
      labAccess,
      availableResources:
        availableResources.length > 0 ? availableResources : ['Laptop / Desktop browser'],
      createdAt: initialProfile?.createdAt || new Date().toISOString(),
    };
  }, [
    name,
    discipline,
    role,
    level,
    educationBackground,
    softwareText,
    objectives,
    knownText,
    targetText,
    interestsText,
    textLanguageCode,
    audioLanguageCode,
    budgetPreference,
    learningPreferences,
    dailyMinutes,
    labAccess,
    availableResources,
    initialProfile?.createdAt,
  ]);

  const builtDiagnostics: DiagnosticAttempt[] = useMemo(() => {
    const now = new Date().toISOString();
    return ONBOARDING_DIAGNOSTIC_QUESTIONS.filter((q) => diagAnswers[q.id] !== undefined).map(
      (q) => {
        const passed = diagAnswers[q.id] === q.correctIndex;
        return {
          id: `diag-${q.id}-${Date.now()}`,
          courseId: q.courseIdHint,
          courseTitle: q.area,
          score: passed ? 100 : 0,
          correctCount: passed ? 1 : 0,
          totalCount: 1,
          passed,
          weakTopics: passed ? [] : [q.area],
          timestamp: now,
        };
      }
    );
  }, [diagAnswers]);

  const previewRecs = useMemo(
    () =>
      recommendCoursesForLearner({
        profile: draftProfile,
        diagnostics: builtDiagnostics,
        limit: 4,
      }),
    [draftProfile, builtDiagnostics]
  );

  const handleNext = () => {
    if (step === 1 && !name.trim()) {
      setError('Enter your display name to continue.');
      return;
    }
    setError('');
    setStep((s) => Math.min(4, s + 1));
  };

  const handleFinish = () => {
    if (!name.trim()) {
      setError('Enter your display name first.');
      setStep(1);
      return;
    }
    onSaveProfile(draftProfile, builtDiagnostics.length > 0 ? builtDiagnostics : undefined);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <div className="space-y-1.5 border-b border-slate-800/80 pb-5">
        <p className="text-xs font-mono text-cyan-300 tabular-nums">
          Step {step} of 4 · Saved locally in this browser
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {initialProfile ? 'Update your profile & preferences' : 'Personalize your learning path'}
        </h1>
        <p className="text-sm text-slate-400">
          Short setup that adapts recommendations, course entry level, and your separate text and
          audio tutor languages. Edit anytime.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap items-center gap-6 text-xs">
        {[
          { num: 1, label: 'Essentials' },
          { num: 2, label: 'Goals & Languages' },
          { num: 3, label: 'Diagnostic (Optional)' },
          { num: 4, label: 'Your Path' },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => {
              if (item.num > 1 && !name.trim()) {
                setError('Enter your display name first.');
                return;
              }
              setError('');
              setStep(item.num);
            }}
            className={`pb-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              step === item.num
                ? 'border-cyan-400 text-white font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            0{item.num}. {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#0B1122] p-6 sm:p-8 space-y-6">
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <label className="block space-y-2 text-sm">
              <span className="text-slate-200 font-medium">Display name *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter your name"
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-5">
              <label className="block space-y-2 text-sm">
                <span className="text-slate-200 font-medium">Primary background</span>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white"
                >
                  {DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2 text-sm">
                <span className="text-slate-200 font-medium">Current role</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as LearnerProfile['role'])}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white"
                >
                  <option value="Student">Student</option>
                  <option value="Working Engineer">Working Engineer</option>
                  <option value="Creator / Freelancer">Creator / Freelancer</option>
                  <option value="Career Switcher">Career Switcher</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-sm text-slate-200 font-medium block">Overall experience level</span>
              <div className="grid grid-cols-3 gap-2 p-1 rounded-lg bg-[#070B19] border border-slate-800">
                {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      level === lvl
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-2 text-sm">
              <span className="text-slate-300 font-medium">Education / field note (optional)</span>
              <input
                type="text"
                value={educationBackground}
                onChange={(e) => setEducationBackground(e.target.value)}
                placeholder="e.g., 2nd year B.Tech, Self-taught video editor"
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white placeholder:text-slate-500"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            {/* Independent Text & Audio Language Selectors */}
            <div className="grid sm:grid-cols-2 gap-4 pb-5 border-b border-slate-800">
              <label className="block space-y-1.5 text-sm">
                <span className="text-cyan-300 font-medium">AI Tutor written text language</span>
                <select
                  value={textLanguageCode}
                  onChange={(e) => setTextLanguageCode(e.target.value as LanguageCode)}
                  className="w-full rounded-lg bg-[#070B19] border border-cyan-500/40 px-3.5 py-2.5 text-white"
                >
                  {INDIAN_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label} — {lang.nativeName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="text-emerald-300 font-medium">AI Tutor spoken audio language</span>
                <select
                  value={audioLanguageCode}
                  onChange={(e) => setAudioLanguageCode(e.target.value as LanguageCode)}
                  className="w-full rounded-lg bg-[#070B19] border border-emerald-500/40 px-3.5 py-2.5 text-white"
                >
                  {INDIAN_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label} — {lang.nativeName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-sm text-slate-200 font-medium block">Main objectives</span>
              <div className="flex flex-wrap gap-2">
                {OBJECTIVE_OPTIONS.map((obj) => {
                  const active = objectives.includes(obj.id);
                  return (
                    <button
                      key={obj.id}
                      type="button"
                      onClick={() => toggleItem(objectives, obj.id, setObjectives)}
                      className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                          : 'border-slate-800 bg-[#070B19] text-slate-400 hover:text-white'
                      }`}
                    >
                      {obj.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <label className="block space-y-1.5">
                <span className="text-slate-200 font-medium">Skills to learn next</span>
                <input
                  type="text"
                  value={targetText}
                  onChange={(e) => setTargetText(e.target.value)}
                  placeholder="e.g., video editing, PCR, web dev"
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-white placeholder:text-slate-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-slate-200 font-medium">Skills you already know</span>
                <input
                  type="text"
                  value={knownText}
                  onChange={(e) => setKnownText(e.target.value)}
                  placeholder="e.g., Python, basic circuits, Canva"
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-white placeholder:text-slate-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-slate-200 font-medium">Interests & creative topics</span>
                <input
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  placeholder="e.g., YouTube, drawing, biosensors"
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-white placeholder:text-slate-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-slate-200 font-medium">Software experience</span>
                <input
                  type="text"
                  value={softwareText}
                  onChange={(e) => setSoftwareText(e.target.value)}
                  placeholder="e.g., Figma, DaVinci, VS Code"
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-white placeholder:text-slate-500"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              <label className="space-y-1.5">
                <span className="text-slate-300 font-medium">Daily time goal</span>
                <select
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-white"
                >
                  {[15, 30, 45, 60, 90, 120].map((m) => (
                    <option key={m} value={m}>
                      {m} min / day
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="text-slate-300 font-medium">Physical lab access</span>
                <select
                  value={labAccess}
                  onChange={(e) => setLabAccess(e.target.value as LearnerProfile['labAccess'])}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-white"
                >
                  <option value="No Physical Lab Access">No Physical Lab Access</option>
                  <option value="Partial Equipment">Partial Equipment</option>
                  <option value="Full Lab Access">Full Lab Access</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="text-slate-300 font-medium">Tool budget</span>
                <select
                  value={budgetPreference}
                  onChange={(e) => setBudgetPreference(e.target.value as 'free-only' | 'mixed')}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-white"
                >
                  <option value="free-only">Prioritize free tools</option>
                  <option value="mixed">Free & paid tools</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-xs text-slate-300 font-medium block">Preferred learning style</span>
              <div className="flex flex-wrap gap-2">
                {LEARNING_PREFS.map((p) => {
                  const active = learningPreferences.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleItem(learningPreferences, p.id, setLearningPreferences)}
                      className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                          : 'border-slate-800 bg-[#070B19] text-slate-400 hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs text-slate-300 font-medium block">Devices & resources available</span>
              <div className="grid sm:grid-cols-2 gap-2">
                {RESOURCE_OPTIONS.map((res) => {
                  const checked = availableResources.includes(res);
                  return (
                    <label
                      key={res}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                        checked
                          ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-100'
                          : 'border-slate-800 bg-[#070B19] text-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(availableResources, res, setAvailableResources)}
                        className="accent-cyan-400"
                      />
                      <span>{res}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-white">Optional diagnostic check</h2>
              <p className="text-xs text-slate-400">
                Answer any questions you recognize so Skillverse can detect gaps and let you skip
                prerequisites you already understand. You can also skip this step anytime.
              </p>
            </div>

            <div className="space-y-4">
              {ONBOARDING_DIAGNOSTIC_QUESTIONS.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-lg border border-slate-800 bg-[#070B19] space-y-2.5 text-xs"
                >
                  <p className="text-cyan-300 font-medium">{q.area}</p>
                  <p className="text-sm text-white">{q.prompt}</p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, idx) => (
                      <label
                        key={opt}
                        className={`flex items-start gap-2.5 p-2.5 rounded-md border cursor-pointer ${
                          diagAnswers[q.id] === idx
                            ? 'border-cyan-400 bg-cyan-500/10 text-white'
                            : 'border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={diagAnswers[q.id] === idx}
                          onChange={() =>
                            setDiagAnswers((prev) => ({ ...prev, [q.id]: idx }))
                          }
                          className="mt-0.5 accent-cyan-400"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-white">Your starting recommendations</h2>
              <p className="text-xs text-slate-400">
                Calculated from your objectives, background, daily pace ({dailyMinutes} min/day),
                and {builtDiagnostics.length} diagnostic response
                {builtDiagnostics.length === 1 ? '' : 's'}.
              </p>
            </div>

            <div className="divide-y divide-slate-800 border-y border-slate-800">
              {previewRecs.map((r) => (
                <div key={r.course.id} className="py-4 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {r.course.category} · {r.course.difficulty} · ~{r.estimatedDays} days at your
                      pace
                    </span>
                    <span className="font-mono text-cyan-300">
                      {r.prerequisiteStatus === 'skipped-via-diagnostic'
                        ? 'Prereqs skipped'
                        : r.prerequisiteStatus === 'needs-prereq'
                          ? 'Prereq suggested'
                          : 'Ready to start'}
                    </span>
                  </div>
                  <p className="text-base font-semibold text-white">{r.course.title}</p>
                  <p className="text-xs text-slate-300">{r.reasons.join(' · ')}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-5 border-t border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              {step === 3 ? 'See my recommendations' : 'Continue'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save & Start Learning
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
