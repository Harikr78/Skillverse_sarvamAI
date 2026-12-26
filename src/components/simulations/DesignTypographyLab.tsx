import React, { useState } from 'react';
import type { SimulationContextSnapshot } from '../../simulation/types';

interface DesignTypographyLabProps {
  onSaveOutcome?: (payload: {
    title: string;
    metricsSummary: string;
    challengeName: string;
  }) => void;
  onAskTutor?: (snapshot: SimulationContextSnapshot) => void;
}

const FONT_PAIRINGS = [
  { id: 'modern', label: 'Outfit + Plus Jakarta Sans', display: 'Outfit, sans-serif', body: 'Plus Jakarta Sans, sans-serif' },
  { id: 'editorial', label: 'Fraunces + DM Sans', display: 'Georgia, serif', body: 'system-ui, sans-serif' },
  { id: 'technical', label: 'IBM Plex Mono + Sans', display: 'IBM Plex Mono, monospace', body: 'Plus Jakarta Sans, sans-serif' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export const DesignTypographyLab: React.FC<DesignTypographyLabProps> = ({
  onSaveOutcome,
  onAskTutor,
}) => {
  const [headline, setHeadline] = useState('Build calm, readable layouts.');
  const [bodyCopy, setBodyCopy] = useState(
    'Strong visual hierarchy guides attention without shouting. Test grid alignment, scale ratio, and contrast right here.'
  );
  const [pairingId, setPairingId] = useState('modern');
  const [alignment, setAlignment] = useState<'left' | 'center' | 'right'>('left');
  const [scaleRatio, setScaleRatio] = useState(1.5);
  const [showGrid, setShowGrid] = useState(true);
  const [bgHex, setBgHex] = useState('#0F172A');
  const [fgHex, setFgHex] = useState('#F1F5F9');
  const [accentHex, setAccentHex] = useState('#22D3EE');
  const [savedNotice, setSavedNotice] = useState(false);

  const pairing = FONT_PAIRINGS.find((p) => p.id === pairingId) || FONT_PAIRINGS[0];
  const bodyRatio = contrastRatio(bgHex, fgHex);
  const accentRatio = contrastRatio(bgHex, accentHex);
  const passAA = bodyRatio >= 4.5;
  const passAAA = bodyRatio >= 7;
  const headlinePx = Math.round(16 * scaleRatio * scaleRatio);

  const buildSnapshot = (): SimulationContextSnapshot => ({
    labId: 'drawing',
    labName: 'Graphic Design & Typography Canvas',
    challengeTitle: 'Layout hierarchy & WCAG contrast',
    stage: 'Typography Review',
    parametersSummary: `Pairing=${pairing.label}, Scale=${scaleRatio}x (H=${headlinePx}px), Align=${alignment}, BG=${bgHex}, Text=${fgHex}, Contrast=${bodyRatio.toFixed(2)}:1`,
    componentsSummary: `12-column grid=${showGrid ? 'on' : 'off'}, Accent=${accentHex}`,
    errorsDetected: passAA ? [] : [`Body contrast ${bodyRatio.toFixed(2)}:1 falls below WCAG AA (4.5:1)`],
    resultsSummary: passAAA ? 'Passes WCAG AAA' : passAA ? 'Passes WCAG AA' : 'Fails WCAG AA',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Graphic Design & Typography Canvas</h2>
          <p className="text-xs text-slate-400 mt-1">
            Interactive sandbox for font pairing, modular type scale, 12-column alignment, and live
            WCAG luminance contrast checks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAskTutor?.(buildSnapshot())}
            className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-xs text-slate-200 cursor-pointer"
          >
            Ask AI Tutor
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedNotice(true);
              onSaveOutcome?.({
                title: `Design Layout Spec (${pairing.label})`,
                challengeName: 'WCAG Typography & Grid',
                metricsSummary: `Contrast ${bodyRatio.toFixed(2)}:1 (${passAAA ? 'AAA' : passAA ? 'AA' : 'Fail'}) · Scale ${scaleRatio}x · ${alignment}`,
              });
            }}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Save Spec
          </button>
        </div>
      </div>

      {savedNotice && <p className="text-xs text-emerald-300">Saved layout specification locally.</p>}

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Live Canvas */}
        <div
          className="lg:col-span-7 relative rounded-xl border border-slate-800 overflow-hidden p-8 sm:p-12 flex flex-col justify-center min-h-[360px]"
          style={{ backgroundColor: bgHex, color: fgHex }}
        >
          {showGrid && (
            <div className="absolute inset-0 grid grid-cols-12 gap-3 px-6 pointer-events-none opacity-20">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="bg-cyan-300/30 h-full" />
              ))}
            </div>
          )}

          <div
            className="relative z-10 space-y-4"
            style={{
              textAlign: alignment,
            }}
          >
            <p className="text-xs font-semibold tracking-wide" style={{ color: accentHex }}>
              Typographic Hierarchy Preview
            </p>
            <h3
              className="font-bold leading-tight"
              style={{
                fontFamily: pairing.display,
                fontSize: `clamp(24px, ${headlinePx}px, 54px)`,
              }}
            >
              {headline || 'Headline preview'}
            </h3>
            <p
              className="text-sm sm:text-base leading-relaxed opacity-90 max-w-xl"
              style={{
                fontFamily: pairing.body,
                marginLeft: alignment === 'center' ? 'auto' : alignment === 'right' ? 'auto' : 0,
                marginRight: alignment === 'center' ? 'auto' : 0,
              }}
            >
              {bodyCopy}
            </p>
            <div className="pt-2">
              <span
                className="inline-block px-4 py-2 rounded-lg text-xs font-semibold"
                style={{ backgroundColor: accentHex, color: contrastRatio(accentHex, '#070B19') > contrastRatio(accentHex, '#FFFFFF') ? '#070B19' : '#FFFFFF' }}
              >
                Sample Action
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B1122] p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-slate-300 font-medium">WCAG Body Contrast</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                passAAA ? 'text-emerald-300' : passAA ? 'text-cyan-300' : 'text-rose-300'
              }`}
            >
              {bodyRatio.toFixed(2)}:1 · {passAAA ? 'AAA' : passAA ? 'AA Pass' : 'Fail'}
            </span>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-400">Headline text</span>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-100"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-slate-400">Font pairing</span>
            <select
              value={pairingId}
              onChange={(e) => setPairingId(e.target.value)}
              className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-100"
            >
              {FONT_PAIRINGS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Type scale ratio</span>
              <span className="font-mono tabular-nums">{scaleRatio.toFixed(2)}× ({headlinePx}px)</span>
            </div>
            <input
              type="range"
              min={1.2}
              max={1.75}
              step={0.05}
              value={scaleRatio}
              onChange={(e) => setScaleRatio(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>

          <div className="grid grid-cols-3 gap-2">
            {(['left', 'center', 'right'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAlignment(a)}
                className={`py-2 rounded-lg border capitalize cursor-pointer ${
                  alignment === a
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#070B19] text-slate-400'
                }`}
              >
                {a}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <label className="space-y-1">
              <span className="text-slate-400">Canvas</span>
              <input type="color" value={bgHex} onChange={(e) => setBgHex(e.target.value)} className="w-full h-9 rounded bg-transparent cursor-pointer" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Text</span>
              <input type="color" value={fgHex} onChange={(e) => setFgHex(e.target.value)} className="w-full h-9 rounded bg-transparent cursor-pointer" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Accent</span>
              <input type="color" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} className="w-full h-9 rounded bg-transparent cursor-pointer" />
            </label>
          </div>

          <p className="text-[11px] text-slate-400">
            Accent contrast vs canvas: <span className="font-mono tabular-nums">{accentRatio.toFixed(2)}:1</span>
          </p>

          <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Show 12-column layout grid</span>
          </label>
        </div>
      </div>
    </div>
  );
};
