import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { SimulationContextSnapshot } from '../../simulation/types';

interface ShotCard {
  id: string;
  framing: 'Wide' | 'Medium' | 'Close-up' | 'Screen';
  visual: string;
  durationSec: number;
}

interface ContentStoryboardLabProps {
  onSaveOutcome?: (payload: {
    title: string;
    metricsSummary: string;
    challengeName: string;
  }) => void;
  onAskTutor?: (snapshot: SimulationContextSnapshot) => void;
}

export const ContentStoryboardLab: React.FC<ContentStoryboardLabProps> = ({
  onSaveOutcome,
  onAskTutor,
}) => {
  const [title, setTitle] = useState('Fix Muddy Audio in 3 Minutes');
  const [thumbnailText, setThumbnailText] = useState('STOP ECHO');
  const [hook, setHook] = useState('Why do sharp 4K videos still lose viewers in 5 seconds? It is usually audio echo.');
  const [body, setBody] = useState('Show 3 practical fixes: blanket damping behind the phone, stepping closer to the mic, and lowering music under voice.');
  const [cta, setCta] = useState('Try this on one clip today and save the audio checklist below.');
  const [shots, setShots] = useState<ShotCard[]>([
    { id: 's1', framing: 'Close-up', visual: 'Speaker tapping phone mic with echo waveform graphic', durationSec: 5 },
    { id: 's2', framing: 'Wide', visual: 'Room setup showing curtain/cushion damping', durationSec: 12 },
    { id: 's3', framing: 'Screen', visual: 'Before vs after audio track levels', durationSec: 18 },
  ]);

  // Freelance pricing estimator
  const [estHours, setEstHours] = useState(10);
  const [hourlyRate, setHourlyRate] = useState(800);
  const [bufferPct, setBufferPct] = useState(20);
  const [savedNotice, setSavedNotice] = useState(false);

  const thumbWords = thumbnailText.trim().split(/\s+/).filter(Boolean).length;
  const totalSec = shots.reduce((a, s) => a + s.durationSec, 0);
  const subtotal = estHours * hourlyRate;
  const fixedQuote = Math.round(subtotal * (1 + bufferPct / 100));
  const deposit = Math.round(fixedQuote * 0.5);

  const moveShot = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= shots.length) return;
    const copy = [...shots];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setShots(copy);
  };

  const buildSnapshot = (): SimulationContextSnapshot => ({
    labId: 'drawing',
    labName: 'Content & Storyboard Studio',
    challengeTitle: title,
    stage: 'Pre-production Planning',
    parametersSummary: `TitleLen=${title.length} chars, ThumbnailWords=${thumbWords}, Shots=${shots.length} (${totalSec}s), Quote=₹${fixedQuote}`,
    componentsSummary: `Hook="${hook.slice(0, 60)}"`,
    errorsDetected: [
      ...(title.length > 60 ? ['Title exceeds 60 characters and may truncate on mobile'] : []),
      ...(thumbWords > 4 ? ['Thumbnail text exceeds 4 words; reduce for mobile readability'] : []),
    ],
    resultsSummary: `Total planned duration: ${totalSec}s · Suggested 50% deposit: ₹${deposit}`,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Content & Storyboard Studio</h2>
          <p className="text-xs text-slate-400 mt-1">
            Plan hooks, shot sequences, readable thumbnail packaging, and transparent freelance
            project quotes in one clean workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAskTutor?.(buildSnapshot())}
            className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-xs text-slate-200 cursor-pointer"
          >
            Review with AI Tutor
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedNotice(true);
              onSaveOutcome?.({
                title: `Storyboard: ${title}`,
                challengeName: 'Script, Thumbnail & Quote Spec',
                metricsSummary: `${shots.length} shots (${totalSec}s) · Thumb: "${thumbnailText}" · Fixed quote ₹${fixedQuote}`,
              });
            }}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Save Storyboard
          </button>
        </div>
      </div>

      {savedNotice && <p className="text-xs text-emerald-300">Saved storyboard and pricing spec locally.</p>}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Script & Thumbnail Packaging */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0B1122] p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-white">Script & Packaging Check</h3>
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Video / Post title</span>
                <span className={title.length > 60 ? 'text-amber-300 font-mono' : 'text-emerald-300 font-mono'}>
                  {title.length}/60 chars
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-100"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Thumbnail text (aim 1–3 bold words)</span>
                <span className={thumbWords > 4 ? 'text-amber-300 font-mono' : 'text-emerald-300 font-mono'}>
                  {thumbWords} words
                </span>
              </div>
              <input
                type="text"
                value={thumbnailText}
                onChange={(e) => setThumbnailText(e.target.value)}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-100"
              />
            </label>

            <div className="rounded-lg border border-slate-700 bg-slate-950 p-4 flex items-center justify-between gap-4">
              <div className="w-36 h-20 rounded bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-600 flex items-center justify-center p-2 text-center">
                <span className="text-sm font-bold text-cyan-300 leading-tight uppercase">
                  {thumbnailText || 'TEXT'}
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-sm font-semibold text-white truncate">{title}</p>
                <p className="text-[11px] text-slate-400">
                  Mobile preview check: clear contrast and concise headline?
                </p>
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-slate-400">Hook (0–5 s)</span>
              <textarea rows={2} value={hook} onChange={(e) => setHook(e.target.value)} className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-100" />
            </label>
            <label className="block space-y-1">
              <span className="text-slate-400">Main Value Body</span>
              <textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-100" />
            </label>
            <label className="block space-y-1">
              <span className="text-slate-400">Payoff / CTA</span>
              <input type="text" value={cta} onChange={(e) => setCta(e.target.value)} className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-100" />
            </label>
          </div>
        </div>

        {/* Shot List + Freelance Pricing Estimator */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0B1122] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Storyboard Shots ({totalSec}s)</h3>
              <button
                type="button"
                onClick={() =>
                  setShots((prev) => [
                    ...prev,
                    { id: `s-${Date.now().toString(36)}`, framing: 'Medium', visual: 'New shot description', durationSec: 8 },
                  ])
                }
                className="text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add shot
              </button>
            </div>
            <div className="space-y-2">
              {shots.map((s, idx) => (
                <div key={s.id} className="rounded-lg border border-slate-800 bg-[#070B19] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-cyan-300">0{idx + 1} · {s.framing} · {s.durationSec}s</span>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => moveShot(idx, -1)} className="text-slate-400 hover:text-white cursor-pointer" aria-label="Move up"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => moveShot(idx, 1)} className="text-slate-400 hover:text-white cursor-pointer" aria-label="Move down"><ArrowDown className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setShots((prev) => prev.filter((x) => x.id !== s.id))} className="text-slate-400 hover:text-rose-300 cursor-pointer" aria-label="Delete shot"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={s.visual}
                    onChange={(e) =>
                      setShots((prev) => prev.map((x) => (x.id === s.id ? { ...x, visual: e.target.value } : x)))
                    }
                    className="w-full rounded bg-[#0B1122] border border-slate-800 px-2 py-1 text-slate-200"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B1122] p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-white">Freelance Scope & Quote Estimator</h3>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-slate-400">Hours</span>
                <input type="number" min={1} max={200} value={estHours} onChange={(e) => setEstHours(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded bg-[#070B19] border border-slate-700 px-2 py-1.5 font-mono text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Rate (₹/hr)</span>
                <input type="number" min={100} max={25000} value={hourlyRate} onChange={(e) => setHourlyRate(Math.max(100, Number(e.target.value) || 100))} className="w-full rounded bg-[#070B19] border border-slate-700 px-2 py-1.5 font-mono text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Buffer %</span>
                <input type="number" min={0} max={60} value={bufferPct} onChange={(e) => setBufferPct(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded bg-[#070B19] border border-slate-700 px-2 py-1.5 font-mono text-white" />
              </label>
            </div>
            <div className="flex items-baseline justify-between pt-2 border-t border-slate-800 font-mono tabular-nums">
              <span className="text-slate-400 font-sans">Suggested fixed scope</span>
              <span className="text-lg font-bold text-emerald-300">₹{fixedQuote.toLocaleString('en-IN')}</span>
            </div>
            <p className="text-[11px] text-slate-400">
              50% upfront milestone: ₹{deposit.toLocaleString('en-IN')} · Include 2 capped revision rounds.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
