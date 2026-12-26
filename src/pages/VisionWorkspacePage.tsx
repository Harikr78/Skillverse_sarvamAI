import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  FileScan,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { INDIAN_LANGUAGES, SKILL_CATALOG } from '../data/catalog';
import { analyzeWithSarvamVision } from '../services/api';
import type {
  LanguageCode,
  LearnerProfile,
  SkillModule,
  VisionAnalysisResult,
} from '../types/skillverse';

interface VisionWorkspacePageProps {
  profile: LearnerProfile | null;
  onSelectSkill: (skill: SkillModule) => void;
  onLogActivity: (title: string) => void;
}

const UPLOAD_CATEGORIES = [
  'Laboratory Diagram',
  'Circuit Diagram',
  'Technical Worksheet',
  'Instrument Photograph',
  'Handwritten Notes',
] as const;

export const VisionWorkspacePage: React.FC<VisionWorkspacePageProps> = ({
  profile,
  onSelectSkill,
  onLogActivity,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [category, setCategory] = useState<string>(UPLOAD_CATEGORIES[0]);
  const [language, setLanguage] = useState<LanguageCode>(profile?.languageCode || 'en-IN');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VisionAnalysisResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setFile(picked);
    setResult(null);
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (picked.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(picked));
    } else {
      setPreviewUrl(null);
    }
    e.target.value = '';
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const langObj =
      INDIAN_LANGUAGES.find((l) => l.code === language) || INDIAN_LANGUAGES[0];

    try {
      const res = await analyzeWithSarvamVision({
        file,
        language,
        languageLabel: langObj.label,
        category,
        question: question.trim() || undefined,
      });
      setResult(res);
      onLogActivity(`Sarvam Vision analyzed "${file.name}" (${res.status})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze file with Sarvam Vision.');
    } finally {
      setLoading(false);
    }
  };

  const matchedSkills = useMemo(() => {
    const hay = `${result?.extractedText || ''} ${result?.explanation || ''} ${category}`.toLowerCase();
    return SKILL_CATALOG.filter((s) => {
      const keys = `${s.title} ${s.subField} ${s.applications.join(' ')}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 3);
      return keys.some((k) => hay.includes(k));
    }).slice(0, 4);
  }, [result, category]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-9 space-y-8">
      <header className="border-b border-slate-800/80 pb-5 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
          <FileScan className="w-4 h-4" />
          <span>AI VISION WORKSPACE · SARVAM DOCUMENT AI</span>
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">
          Analyze worksheets, diagrams & lab notes
        </h1>
        <p className="text-sm text-slate-400 max-w-3xl">
          Upload laboratory diagrams, circuit sheets, technical worksheets, instrument photos, or
          handwritten notes (PNG, JPG, TIFF, or PDF). Files are processed server-side via Sarvam
          Document AI (<code className="text-cyan-300">/doc-ai/v1/job/parse</code>) and explained
          strictly from extracted text via <code className="text-cyan-300">sarvam-105b-conversations</code>.
        </p>
      </header>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
        <p className="leading-relaxed">
          Honest capability notice: Sarvam Document AI extracts printed/handwritten text, tables,
          and document layout blocks. Skillverse will never claim accurate visual recognition of
          unlabeled wires, resistor color bands, or raw PCB traces unless those labels appear in the
          actual parsed response.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Options */}
        <section className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4 text-xs">
          <label className="block rounded-xl border border-dashed border-slate-700 hover:border-cyan-400/70 bg-[#070B19] p-6 text-center space-y-2 cursor-pointer transition-colors">
            <Upload className="w-6 h-6 text-cyan-300 mx-auto" />
            <p className="text-sm font-medium text-white">
              {file ? file.name : 'Choose a diagram, photo, or PDF'}
            </p>
            <p className="text-[11px] text-slate-400">PNG, JPG, TIFF, or PDF · max 10 MB</p>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.tif,.tiff,.pdf,image/png,image/jpeg,image/tiff,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Uploaded preview"
              className="w-full max-h-56 object-contain rounded-lg border border-slate-800 bg-[#070B19]"
            />
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-slate-300 font-medium">Material type</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-2.5 py-2 text-slate-100"
              >
                {UPLOAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-300 font-medium">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-2.5 py-2 text-slate-100"
              >
                {INDIAN_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} ({l.nativeName})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-300 font-medium">Optional question for the AI instructor</span>
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Explain the equations or protocol steps written on this sheet..."
              className="w-full rounded-lg bg-[#070B19] border border-slate-700 p-2.5 text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </label>

          <button
            type="button"
            disabled={!file || loading}
            onClick={handleAnalyze}
            className="w-full px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Parsing with Sarvam Vision...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Analyze with Sarvam Vision
              </>
            )}
          </button>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-rose-200 leading-relaxed">
              {error}
            </div>
          )}
        </section>

        {/* Results Panel */}
        <section className="lg:col-span-7 space-y-5 text-xs">
          {!result && !loading && (
            <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-10 text-center space-y-2 text-slate-400">
              <FileScan className="w-8 h-8 mx-auto text-slate-600" />
              <p className="text-sm text-slate-200 font-medium">No document analyzed yet</p>
              <p>
                Upload a worksheet, labeled diagram, or handwritten note on the left to inspect
                extracted Sarvam Document AI blocks and connect them to Skillverse modules.
              </p>
            </div>
          )}

          {result && (
            <>
              <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-cyan-300">
                    Job: {result.jobId} · Model: {result.model}
                  </span>
                  <span
                    className={
                      result.status === 'completed'
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }
                  >
                    status: {result.status} · {result.pageCount} page(s)
                  </span>
                </div>

                {result.rawStatusNote && (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
                    {result.rawStatusNote}
                  </p>
                )}

                {result.explanation ? (
                  <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
                    <p className="font-semibold text-white">
                      Grounded explanation ({result.explanationModel})
                    </p>
                    <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {result.explanation}
                    </p>
                  </div>
                ) : (
                  <p className="text-slate-400 border-t border-slate-800/80 pt-3">
                    No text blocks were extracted from this upload, so Skillverse did not fabricate
                    a visual recognition claim. Try a clearer image with legible printed or
                    handwritten labels.
                  </p>
                )}

                <p className="text-[11px] text-slate-500 border-t border-slate-800/80 pt-2">
                  {result.honestyNotice}
                </p>
              </div>

              {result.blocks.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-white">Extracted layout blocks</h2>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {result.blocks.length} block(s)
                    </span>
                  </div>
                  <ul className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto pr-1">
                    {result.blocks.map((b, idx) => (
                      <li key={idx} className="py-2.5 space-y-1">
                        <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-500">
                          {b.page && <span>p.{b.page}</span>}
                          {b.tag && <span>{b.tag}</span>}
                          {typeof b.confidence === 'number' && (
                            <span className="text-emerald-300">
                              conf {(b.confidence * 100).toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                          {b.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {matchedSkills.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
                  <h2 className="font-semibold text-white">Connected Skillverse modules</h2>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {matchedSkills.map((sk) => (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => onSelectSkill(sk)}
                        className="text-left rounded-lg border border-slate-800 bg-[#070B19] hover:border-cyan-400/50 p-3 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="text-slate-100 font-medium">{sk.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
