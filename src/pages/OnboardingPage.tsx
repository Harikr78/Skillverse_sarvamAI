import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { INDIAN_LANGUAGES, RESOURCE_OPTIONS } from '../data/catalog';
import type { LanguageCode, LearnerProfile } from '../types/skillverse';

interface OnboardingPageProps {
  initialProfile: LearnerProfile | null;
  onSaveProfile: (profile: LearnerProfile) => void;
}

const DISCIPLINES = [
  'Mechanical Engineering',
  'Computer Science & AI',
  'Electrical & Electronics',
  'Biotechnology',
  'Civil Engineering',
  'Chemical Engineering',
  'Interdisciplinary / Other',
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
  const [knownText, setKnownText] = useState((initialProfile?.knownSkills || []).join(', '));
  const [targetText, setTargetText] = useState((initialProfile?.targetSkills || []).join(', '));
  const [interestsText, setInterestsText] = useState((initialProfile?.interests || []).join(', '));
  const [languageCode, setLanguageCode] = useState<LanguageCode>(
    initialProfile?.languageCode || 'en-IN'
  );
  const [dailyMinutes, setDailyMinutes] = useState(initialProfile?.dailyMinutes || 30);
  const [labAccess, setLabAccess] = useState<LearnerProfile['labAccess']>(
    initialProfile?.labAccess || 'No Physical Lab Access'
  );
  const [availableResources, setAvailableResources] = useState<string[]>(
    initialProfile?.availableResources || ['Laptop / Desktop browser']
  );
  const [error, setError] = useState('');

  const splitCommaList = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

  const toggleResource = (resource: string) => {
    setAvailableResources((prev) =>
      prev.includes(resource) ? prev.filter((r) => r !== resource) : [...prev, resource]
    );
  };

  const handleNext = () => {
    if (step === 1 && !name.trim()) {
      setError('Enter your display name to continue.');
      return;
    }
    setError('');
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter your display name to create your profile.');
      setStep(1);
      return;
    }

    const langObj =
      INDIAN_LANGUAGES.find((l) => l.code === languageCode) || INDIAN_LANGUAGES[0];

    onSaveProfile({
      name: name.trim(),
      discipline,
      role,
      level,
      knownSkills: splitCommaList(knownText),
      targetSkills: splitCommaList(targetText),
      interests: splitCommaList(interestsText),
      languageCode,
      languageLabel: langObj.label,
      dailyMinutes,
      labAccess,
      availableResources:
        availableResources.length > 0 ? availableResources : ['Laptop / Desktop browser'],
      createdAt: initialProfile?.createdAt || new Date().toISOString(),
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 space-y-8">
      <div className="space-y-1.5 border-b border-slate-800/80 pb-5">
        <p className="text-xs font-mono text-cyan-300 tabular-nums">
          Step {step} of 3 · Saved in your browser
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {initialProfile ? 'Update your learner profile' : 'Create your learner profile'}
        </h1>
        <p className="text-sm text-slate-400">
          Skillverse builds your dashboard, recommended path, and Sarvam AI tutor context directly
          from what you enter here.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex flex-wrap items-center gap-6 text-xs">
        {[
          { num: 1, label: 'Background' },
          { num: 2, label: 'Goals & Interests' },
          { num: 3, label: 'Language & Resources' },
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

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-800 bg-[#0C1224] p-6 sm:p-8 space-y-6"
      >
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <label className="block space-y-2 text-sm">
              <span className="text-slate-200 font-medium">Name or preferred display name *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter your name"
                autoComplete="name"
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-5">
              <label className="block space-y-2 text-sm">
                <span className="text-slate-200 font-medium">Engineering discipline</span>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white focus:border-cyan-400 focus:outline-none"
                >
                  {DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2 text-sm">
                <span className="text-slate-200 font-medium">Current status</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as LearnerProfile['role'])}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="Student">Student</option>
                  <option value="Working Engineer">Working Engineer</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="text-sm text-slate-200 font-medium block">
                Current learning proficiency
              </span>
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
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <label className="block space-y-2 text-sm">
              <span className="text-slate-200 font-medium">
                Skills you already know (comma-separated)
              </span>
              <input
                type="text"
                value={knownText}
                onChange={(e) => setKnownText(e.target.value)}
                placeholder="e.g., Basic circuits, Python, Engineering drawing"
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            <label className="block space-y-2 text-sm">
              <span className="text-slate-200 font-medium">
                Skills you want to acquire (comma-separated)
              </span>
              <input
                type="text"
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                placeholder="e.g., PCR workflows, Breadboard sensors, Digital twins"
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            <label className="block space-y-2 text-sm">
              <span className="text-slate-200 font-medium">
                Career goals and personal creative interests
              </span>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="e.g., Biosensors, Smart farming, Sketching, Photography"
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-5">
              <label className="block space-y-2 text-sm">
                <span className="text-slate-200 font-medium">Preferred Indian language</span>
                <select
                  value={languageCode}
                  onChange={(e) => setLanguageCode(e.target.value as LanguageCode)}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white focus:border-cyan-400 focus:outline-none"
                >
                  {INDIAN_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label} — {lang.nativeName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2 text-sm">
                <span className="text-slate-200 font-medium">Physical lab access</span>
                <select
                  value={labAccess}
                  onChange={(e) => setLabAccess(e.target.value as LearnerProfile['labAccess'])}
                  className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="No Physical Lab Access">No Physical Lab Access</option>
                  <option value="Partial Equipment">Partial Equipment</option>
                  <option value="Full Lab Access">Full Lab Access</option>
                </select>
              </label>
            </div>

            <label className="block space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-200 font-medium">Daily learning goal</span>
                <span className="font-mono text-xs text-cyan-300 tabular-nums">
                  {dailyMinutes} min / day
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={120}
                step={15}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full accent-cyan-400 mt-1"
              />
            </label>

            <div className="space-y-2.5">
              <span className="text-sm text-slate-200 font-medium block">
                Available learning resources
              </span>
              <div className="grid sm:grid-cols-2 gap-2">
                {RESOURCE_OPTIONS.map((res) => {
                  const checked = availableResources.includes(res);
                  return (
                    <label
                      key={res}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-100'
                          : 'border-slate-800 bg-[#070B19] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleResource(res)}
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

        <div className="flex items-center justify-between pt-5 border-t border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
            >
              Continue
            </button>
          ) : (
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save Profile & Open Dashboard
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
