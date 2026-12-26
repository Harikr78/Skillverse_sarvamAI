import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Loader2,
  LogIn,
  LogOut,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { BULBUL_SPEAKERS, INDIAN_LANGUAGES, RESOURCE_OPTIONS } from '../data/catalog';
import type { SyncState } from '../services/cloudSync';
import { exportAllWorkspaceJson } from '../services/storage';
import type {
  LanguageCode,
  LearnerObjective,
  LearnerProfile,
  LearningPreference,
} from '../types/skillverse';

interface SettingsPageProps {
  profile: LearnerProfile | null;
  authUser: User | null;
  syncState: SyncState;
  lastSyncError?: string | null;
  onSaveProfile: (next: LearnerProfile) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onDeleteAllData: () => void;
}

type SettingsTab = 'profile' | 'preferences' | 'account';

const OBJECTIVE_OPTIONS: Array<{ id: LearnerObjective; label: string }> = [
  { id: 'career', label: 'Career growth' },
  { id: 'research', label: 'Research depth' },
  { id: 'freelancing', label: 'Freelancing / income' },
  { id: 'entrepreneurship', label: 'Building a venture' },
  { id: 'creative', label: 'Creative expression' },
  { id: 'academics', label: 'Academic mastery' },
];

const PREF_OPTIONS: Array<{ id: LearningPreference; label: string }> = [
  { id: 'simulations', label: 'Interactive simulations' },
  { id: 'step-by-step', label: 'Step-by-step guidance' },
  { id: 'projects', label: 'Project-based builds' },
  { id: 'audio-first', label: 'Audio explanations first' },
  { id: 'reading', label: 'Concise reading notes' },
];

const DEVICE_OPTIONS = ['Laptop / Desktop', 'Tablet', 'Smartphone', 'External Monitor'];

const DEFAULT_DRAFT: LearnerProfile = {
  name: '',
  discipline: 'Mechanical Engineering',
  role: 'Student',
  level: 'Beginner',
  knownSkills: [],
  targetSkills: [],
  interests: [],
  languageCode: 'en-IN',
  languageLabel: 'English (India)',
  textLanguageCode: 'en-IN',
  audioLanguageCode: 'en-IN',
  preferredPlaybackRate: 1,
  educationBackground: '',
  softwareExperience: [],
  objectives: [],
  devices: ['Laptop / Desktop'],
  budgetPreference: 'free-only',
  learningPreferences: ['simulations'],
  dailyMinutes: 30,
  labAccess: 'No Physical Lab Access',
  availableResources: ['Laptop / Desktop browser'],
  explanationLevel: 'balanced',
  reducedMotion: false,
  textSize: 'normal',
  notificationsEnabled: true,
};

function csvToList(s: string): string[] {
  return s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 40);
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  profile,
  authUser,
  syncState,
  lastSyncError,
  onSaveProfile,
  onSignIn,
  onSignOut,
  onDeleteAllData,
}) => {
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [draft, setDraft] = useState<LearnerProfile>(() => ({
    ...DEFAULT_DRAFT,
    ...(profile || {}),
    name: profile?.name || authUser?.displayName || '',
  }));
  const [knownText, setKnownText] = useState((profile?.knownSkills || []).join(', '));
  const [targetText, setTargetText] = useState((profile?.targetSkills || []).join(', '));
  const [interestsText, setInterestsText] = useState((profile?.interests || []).join(', '));
  const [softwareText, setSoftwareText] = useState((profile?.softwareExperience || []).join(', '));
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const toggleArr = <T extends string>(arr: T[] | undefined, value: T): T[] => {
    const cur = arr || [];
    return cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
  };

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const langMeta =
      INDIAN_LANGUAGES.find((l) => l.code === (draft.textLanguageCode || draft.languageCode)) ||
      INDIAN_LANGUAGES[0];
    const next: LearnerProfile = {
      ...draft,
      name: draft.name.trim() || authUser?.displayName || 'Learner',
      languageCode: langMeta.code,
      languageLabel: langMeta.label,
      knownSkills: csvToList(knownText),
      targetSkills: csvToList(targetText),
      interests: csvToList(interestsText),
      softwareExperience: csvToList(softwareText),
      createdAt: profile?.createdAt || new Date().toISOString(),
    };
    onSaveProfile(next);
    setSavedNotice('Changes saved.');
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleExport = () => {
    const json = exportAllWorkspaceJson({
      accountEmail: authUser?.email || null,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillverse-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1.5 border-b border-slate-800/80 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Profile & Settings
        </h1>
        <p className="text-sm text-slate-400">
          Update your background, learning preferences, language settings, and account sync.
        </p>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#0C1224] border border-slate-800 w-fit">
        {(
          [
            { id: 'profile', label: 'Learner Profile' },
            { id: 'preferences', label: 'Learning & Accessibility' },
            { id: 'account', label: 'Account & Data' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              tab === t.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleSave} className="space-y-6 rounded-xl border border-slate-800 bg-[#0C1224] p-5 sm:p-6 text-xs">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Display name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Your name"
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Engineering discipline / field</span>
              <input
                type="text"
                value={draft.discipline}
                onChange={(e) => setDraft({ ...draft, discipline: e.target.value })}
                placeholder="e.g., Biotechnology, ECE, Mechanical"
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Education background</span>
              <input
                type="text"
                value={draft.educationBackground || ''}
                onChange={(e) => setDraft({ ...draft, educationBackground: e.target.value })}
                placeholder="e.g., B.Tech 3rd Year, Self-taught, M.Sc"
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Current role</span>
              <select
                value={draft.role}
                onChange={(e) => setDraft({ ...draft, role: e.target.value as LearnerProfile['role'] })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              >
                <option value="Student">Student</option>
                <option value="Working Engineer">Working Engineer</option>
                <option value="Creator / Freelancer">Creator / Freelancer</option>
                <option value="Career Switcher">Career Switcher</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Experience level</span>
              <select
                value={draft.level}
                onChange={(e) => setDraft({ ...draft, level: e.target.value as LearnerProfile['level'] })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Physical lab / equipment access</span>
              <select
                value={draft.labAccess}
                onChange={(e) =>
                  setDraft({ ...draft, labAccess: e.target.value as LearnerProfile['labAccess'] })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              >
                <option value="No Physical Lab Access">No Physical Lab Access</option>
                <option value="Partial Equipment">Partial Equipment</option>
                <option value="Full Lab Access">Full Lab Access</option>
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Known skills (comma separated)</span>
              <input
                type="text"
                value={knownText}
                onChange={(e) => setKnownText(e.target.value)}
                placeholder="Python, CAD, Soldering"
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Target skills (comma separated)</span>
              <input
                type="text"
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                placeholder="PCR, ESP32, UI design"
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Interests (comma separated)</span>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Biosensors, Robotics, Photography"
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Software experience</span>
              <input
                type="text"
                value={softwareText}
                onChange={(e) => setSoftwareText(e.target.value)}
                placeholder="VS Code, Blender, KiCad, Figma"
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-slate-300 font-medium block">Goals & Objectives</span>
            <div className="flex flex-wrap gap-2">
              {OBJECTIVE_OPTIONS.map((obj) => {
                const active = draft.objectives?.includes(obj.id);
                return (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, objectives: toggleArr(draft.objectives, obj.id) })
                    }
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-700 bg-[#070B19] text-slate-300'
                    }`}
                  >
                    {obj.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-slate-300 font-medium block">Devices & Available Resources</span>
            <div className="flex flex-wrap gap-2">
              {DEVICE_OPTIONS.map((d) => {
                const active = draft.devices?.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDraft({ ...draft, devices: toggleArr(draft.devices, d) })}
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                      active
                        ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-800 bg-[#070B19] text-slate-400'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {RESOURCE_OPTIONS.map((r) => {
                const active = draft.availableResources.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        availableResources: toggleArr(draft.availableResources, r),
                      })
                    }
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-500/10 text-cyan-200'
                        : 'border-slate-800 bg-[#070B19] text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4 pt-2 border-t border-slate-800">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold cursor-pointer"
            >
              Save profile
            </button>
            {savedNotice && (
              <span className="text-emerald-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> {savedNotice}
              </span>
            )}
          </div>
        </form>
      )}

      {tab === 'preferences' && (
        <form onSubmit={handleSave} className="space-y-6 rounded-xl border border-slate-800 bg-[#0C1224] p-5 sm:p-6 text-xs">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Written / text language</span>
              <select
                value={draft.textLanguageCode || draft.languageCode}
                onChange={(e) =>
                  setDraft({ ...draft, textLanguageCode: e.target.value as LanguageCode })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              >
                {INDIAN_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.nativeName})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Spoken audio language (independent)</span>
              <select
                value={draft.audioLanguageCode || draft.languageCode}
                onChange={(e) =>
                  setDraft({ ...draft, audioLanguageCode: e.target.value as LanguageCode })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              >
                {INDIAN_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.nativeName})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">Preferred voice</span>
              <select
                value={draft.preferredVoice || BULBUL_SPEAKERS[0].id}
                onChange={(e) => setDraft({ ...draft, preferredVoice: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              >
                {BULBUL_SPEAKERS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-300 font-medium">AI Tutor explanation depth</span>
              <select
                value={draft.explanationLevel || 'balanced'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    explanationLevel: e.target.value as LearnerProfile['explanationLevel'],
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              >
                <option value="simple">Simple & intuitive</option>
                <option value="balanced">Balanced (concept + practice)</option>
                <option value="technical">Deep technical rigor</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-300 font-medium">Daily learning time target</span>
              <span className="font-mono text-cyan-300">{draft.dailyMinutes} min / day</span>
            </div>
            <input
              type="range"
              min={15}
              max={180}
              step={15}
              value={draft.dailyMinutes}
              onChange={(e) => setDraft({ ...draft, dailyMinutes: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </label>

          <div className="space-y-2">
            <span className="text-slate-300 font-medium block">Learning preferences</span>
            <div className="flex flex-wrap gap-2">
              {PREF_OPTIONS.map((p) => {
                const active = draft.learningPreferences?.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        learningPreferences: toggleArr(draft.learningPreferences, p.id),
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-700 bg-[#070B19] text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.reducedMotion)}
                onChange={(e) => setDraft({ ...draft, reducedMotion: e.target.checked })}
                className="mt-0.5 accent-cyan-400"
              />
              <span>
                <strong className="text-slate-200 block">Reduce motion</strong>
                <span className="text-slate-400">Minimize interface animations</span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.textSize === 'large'}
                onChange={(e) =>
                  setDraft({ ...draft, textSize: e.target.checked ? 'large' : 'normal' })
                }
                className="mt-0.5 accent-cyan-400"
              />
              <span>
                <strong className="text-slate-200 block">Larger reading text</strong>
                <span className="text-slate-400">Slightly larger base scale across lessons</span>
              </span>
            </label>
          </div>

          <div className="flex items-center gap-4 pt-2 border-t border-slate-800">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold cursor-pointer"
            >
              Save preferences
            </button>
            {savedNotice && (
              <span className="text-emerald-300 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> {savedNotice}
              </span>
            )}
          </div>
        </form>
      )}

      {tab === 'account' && (
        <div className="space-y-5 text-xs">
          {/* Cloud Sync Card */}
          <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-white">Cloud Account & Sync</h2>
                <p className="text-slate-400 leading-relaxed max-w-lg">
                  Sign in with Google to store your profile, progress, saved simulation sessions,
                  notes, and AI Tutor chats securely under your own account across devices.
                </p>
              </div>
              <div className="flex items-center gap-1.5 font-medium shrink-0">
                {syncState === 'synced' && (
                  <span className="text-emerald-300 inline-flex items-center gap-1.5">
                    <Cloud className="w-4 h-4" /> Synced
                  </span>
                )}
                {syncState === 'syncing' && (
                  <span className="text-cyan-300 inline-flex items-center gap-1.5">
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving…
                  </span>
                )}
                {syncState === 'local-only' && (
                  <span className="text-slate-400 inline-flex items-center gap-1.5">
                    <CloudOff className="w-4 h-4" /> Local only
                  </span>
                )}
                {syncState === 'error' && (
                  <span className="text-rose-300 inline-flex items-center gap-1.5">
                    <CloudOff className="w-4 h-4" /> Sync issue
                  </span>
                )}
              </div>
            </div>

            {lastSyncError && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200">
                {lastSyncError}
              </p>
            )}

            {authUser ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div>
                  <p className="text-white font-medium">{authUser.displayName}</p>
                  <p className="text-slate-400">{authUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign in with Google
              </button>
            )}
          </div>

          {/* Notifications & Privacy */}
          <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Notifications & Privacy</h2>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.notificationsEnabled !== false}
                onChange={(e) => {
                  const next = { ...draft, notificationsEnabled: e.target.checked };
                  setDraft(next);
                  onSaveProfile(next);
                }}
                className="mt-0.5 accent-cyan-400"
              />
              <span>
                <strong className="text-slate-200 block">In-app learning notifications</strong>
                <span className="text-slate-400">
                  Shows helpful reminders for paused sessions, assessment feedback, and sync state
                  in the header bell.
                </span>
              </span>
            </label>
            <p className="text-slate-400 leading-relaxed pt-1">
              Your private records are isolated to your authenticated user ID. Large drawing canvas
              images stay stored locally on your device to keep cloud saves fast and lightweight.
            </p>
          </div>

          {/* Export & Account Deletion */}
          <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-white">Export your data</h2>
                <p className="text-slate-400">
                  Download your profile, progress, saved sessions, notes, and chats as JSON.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-400 text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export JSON
              </button>
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-rose-300">Delete account data</h2>
                  <p className="text-slate-400">
                    Permanently removes your saved records from this device and your cloud profile.
                  </p>
                </div>
                {!confirmDeleteOpen && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete data
                  </button>
                )}
              </div>

              {confirmDeleteOpen && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 space-y-2.5">
                  <p className="text-rose-100">
                    This permanently deletes your profile, progress, saved simulation sessions,
                    notes, and portfolio records. Consider exporting a JSON backup first.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteOpen(false);
                        onDeleteAllData();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold cursor-pointer"
                    >
                      Confirm permanent delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(false)}
                      className="px-3.5 py-1.5 rounded-lg border border-slate-700 text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
