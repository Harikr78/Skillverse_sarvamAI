import React, { useState } from 'react';
import type { SimulationContextSnapshot } from '../../simulation/types';

interface PhotographyLabProps {
  onSaveOutcome?: (payload: {
    title: string;
    metricsSummary: string;
    challengeName: string;
  }) => void;
  onAskTutor?: (snapshot: SimulationContextSnapshot) => void;
}

const APERTURES = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
const SHUTTERS = [
  { label: '1/1000 s', sec: 1 / 1000 },
  { label: '1/500 s', sec: 1 / 500 },
  { label: '1/250 s', sec: 1 / 250 },
  { label: '1/125 s', sec: 1 / 125 },
  { label: '1/60 s', sec: 1 / 60 },
  { label: '1/30 s', sec: 1 / 30 },
  { label: '1/15 s', sec: 1 / 15 },
];
const ISOS = [100, 200, 400, 800, 1600, 3200, 6400];

export const PhotographyLab: React.FC<PhotographyLabProps> = ({ onSaveOutcome, onAskTutor }) => {
  const [apertureIdx, setApertureIdx] = useState(2); // f/2.8
  const [shutterIdx, setShutterIdx] = useState(2); // 1/250s
  const [isoIdx, setIsoIdx] = useState(1); // ISO 200
  const [ambientEV, setAmbientEV] = useState(9); // Indoor bright window ~ 9
  const [showThirds, setShowThirds] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const fStop = APERTURES[apertureIdx];
  const shutter = SHUTTERS[shutterIdx];
  const iso = ISOS[isoIdx];

  // Deterministic exposure equation: EV_scene = log2(N^2 / t) - log2(ISO / 100)
  const cameraEV = Math.log2((fStop * fStop) / shutter.sec) - Math.log2(iso / 100);
  const exposureDelta = ambientEV - cameraEV; // + = brighter/overexposed, - = darker/underexposed
  const bgBlurPx = Math.max(0, Math.round((11 - fStop) * 0.9));
  const motionBlurPx = shutter.sec > 1 / 60 ? 3 : shutter.sec > 1 / 125 ? 1 : 0;
  const grainOpacity = Math.min(0.45, Math.max(0, (isoIdx - 1) * 0.08));
  const brightness = Math.min(1.65, Math.max(0.32, Math.pow(2, exposureDelta * 0.35)));

  const meterStatus =
    Math.abs(exposureDelta) <= 0.7
      ? 'Balanced exposure'
      : exposureDelta > 0.7
        ? 'Overexposed (too bright)'
        : 'Underexposed (too dark)';

  const buildSnapshot = (): SimulationContextSnapshot => ({
    labId: 'drawing',
    labName: 'Photography Exposure Simulator',
    challengeTitle: 'Exposure triangle & composition',
    stage: 'Exposure Metering',
    parametersSummary: `Aperture=f/${fStop}, Shutter=${shutter.label}, ISO=${iso}, AmbientEV=${ambientEV}, Delta=${exposureDelta >= 0 ? '+' : ''}${exposureDelta.toFixed(1)} EV`,
    componentsSummary: `Rule-of-thirds overlay=${showThirds ? 'on' : 'off'}`,
    errorsDetected: [
      ...(Math.abs(exposureDelta) > 0.7 ? [meterStatus] : []),
      ...(motionBlurPx >= 3 ? ['Risk of handheld motion blur (<1/60s)'] : []),
      ...(iso >= 3200 ? ['Elevated digital grain at high ISO'] : []),
    ],
    resultsSummary: meterStatus,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Photography Exposure Simulator</h2>
          <p className="text-xs text-slate-400 mt-1">
            Conceptual exposure triangle sandbox demonstrating aperture blur, shutter motion risk,
            ISO grain, and EV metering (not a physical lens optics engine).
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
                title: `Photography Study (f/${fStop} · ${shutter.label} · ISO ${iso})`,
                challengeName: 'Exposure triangle preset',
                metricsSummary: `${meterStatus} (${exposureDelta >= 0 ? '+' : ''}${exposureDelta.toFixed(1)} EV)`,
              });
            }}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Save Preset
          </button>
        </div>
      </div>

      {savedNotice && <p className="text-xs text-emerald-300">Saved exposure preset to your local portfolio.</p>}

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Simulated Viewfinder */}
        <div className="lg:col-span-7 relative rounded-xl border border-slate-800 bg-[#050914] overflow-hidden min-h-[340px] flex items-center justify-center">
          <div
            className="absolute inset-0 transition-all duration-150"
            style={{
              filter: `brightness(${brightness})`,
              background:
                'radial-gradient(circle at 25% 30%, #38bdf8 0%, #0f172a 55%, #020617 100%)',
            }}
          >
            {/* Background mountain/city shapes affected by aperture blur */}
            <div
              className="absolute inset-0 flex items-end justify-around px-6 pb-8 transition-all"
              style={{ filter: `blur(${bgBlurPx}px)` }}
            >
              <div className="w-24 h-44 rounded-t-full bg-cyan-400/25 border border-cyan-300/20" />
              <div className="w-32 h-56 rounded-t-xl bg-indigo-400/25 border border-indigo-300/20" />
              <div className="w-20 h-36 rounded-t-full bg-emerald-400/25 border border-emerald-300/20" />
            </div>

            {/* Foreground subject affected by shutter speed */}
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ filter: motionBlurPx ? `blur(${motionBlurPx}px)` : undefined }}
            >
              <div className="w-28 h-28 rounded-full border-4 border-white/80 bg-gradient-to-br from-slate-200 to-slate-500 shadow-xl flex items-center justify-center text-slate-900 font-bold text-sm">
                Subject
              </div>
            </div>

            {/* Simulated ISO noise overlay */}
            {grainOpacity > 0 && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  opacity: grainOpacity,
                  backgroundImage:
                    'repeating-radial-gradient(circle at 0 0, rgba(255,255,255,0.22) 0, transparent 2px)',
                }}
              />
            )}
          </div>

          {showThirds && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30" />
              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30" />
              <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30" />
              <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30" />
            </div>
          )}

          {/* Viewfinder HUD */}
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums text-white bg-black/55 px-3 py-1.5 rounded-lg">
            <span>f/{fStop} · {shutter.label} · ISO {iso}</span>
            <span className={Math.abs(exposureDelta) <= 0.7 ? 'text-emerald-300' : 'text-amber-300'}>
              {exposureDelta >= 0 ? '+' : ''}{exposureDelta.toFixed(1)} EV
            </span>
          </div>
        </div>

        {/* Exposure Triangle Controls */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B1122] p-5 space-y-5 text-xs">
          <div className="pb-3 border-b border-slate-800 space-y-1">
            <p className="text-sm font-semibold text-white">{meterStatus}</p>
            <p className="text-slate-400">
              Background blur: {bgBlurPx === 0 ? 'Sharp' : `${bgBlurPx}px`} · Motion risk:{' '}
              {motionBlurPx === 0 ? 'Frozen' : motionBlurPx === 1 ? 'Slight' : 'High blur risk'}
            </p>
          </div>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-slate-200">
              <span>Aperture (Depth of field)</span>
              <span className="font-mono tabular-nums text-cyan-300">f/{fStop}</span>
            </div>
            <input
              type="range"
              min={0}
              max={APERTURES.length - 1}
              value={apertureIdx}
              onChange={(e) => setApertureIdx(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-slate-200">
              <span>Shutter speed (Motion)</span>
              <span className="font-mono tabular-nums text-cyan-300">{shutter.label}</span>
            </div>
            <input
              type="range"
              min={0}
              max={SHUTTERS.length - 1}
              value={shutterIdx}
              onChange={(e) => setShutterIdx(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-slate-200">
              <span>ISO (Sensitivity / grain)</span>
              <span className="font-mono tabular-nums text-cyan-300">ISO {iso}</span>
            </div>
            <input
              type="range"
              min={0}
              max={ISOS.length - 1}
              value={isoIdx}
              onChange={(e) => setIsoIdx(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>

          <label className="block space-y-1.5 pt-2 border-t border-slate-800">
            <div className="flex justify-between text-slate-300">
              <span>Scene lighting</span>
              <span className="font-mono tabular-nums">EV {ambientEV}</span>
            </div>
            <input
              type="range"
              min={4}
              max={15}
              value={ambientEV}
              onChange={(e) => setAmbientEV(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showThirds}
              onChange={(e) => setShowThirds(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Rule-of-thirds overlay</span>
          </label>
        </div>
      </div>
    </div>
  );
};
