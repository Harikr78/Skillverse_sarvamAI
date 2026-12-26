import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { INSTRUMENTS_CATALOG, type InstrumentSpec } from '../data/expansion';
import type { InstrumentProgress, SimulationId } from '../types/skillverse';

interface InstrumentExplorerPageProps {
  instrumentProgress: Record<string, InstrumentProgress>;
  onUpdateProgress: (next: InstrumentProgress) => void;
  onOpenLab: (simId: SimulationId) => void;
}

export const InstrumentExplorerPage: React.FC<InstrumentExplorerPageProps> = ({
  instrumentProgress,
  onUpdateProgress,
  onOpenLab,
}) => {
  const [selectedId, setSelectedId] = useState<string>(INSTRUMENTS_CATALOG[0].id);
  const [selectedPartId, setSelectedPartId] = useState<string>(INSTRUMENTS_CATALOG[0].parts[0].id);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Live interactive control sandboxes tailored per instrument
  const [pipetteUl, setPipetteUl] = useState(10);
  const [centrifugeRpm, setCentrifugeRpm] = useState(6000);
  const [centrifugeBalanced, setCentrifugeBalanced] = useState(true);
  const [scopeVdiv, setScopeVdiv] = useState(1);
  const [scopeTimeDiv, setScopeTimeDiv] = useState(1);
  const [dmmMode, setDmmMode] = useState<'V' | 'mA' | 'ohm' | 'cont'>('V');
  const [cyclerSetTemp, setCyclerSetTemp] = useState(56);

  const instrument: InstrumentSpec =
    INSTRUMENTS_CATALOG.find((i) => i.id === selectedId) || INSTRUMENTS_CATALOG[0];

  const activePart =
    instrument.parts.find((p) => p.id === selectedPartId) || instrument.parts[0];

  const progress = instrumentProgress[instrument.id] || {
    instrumentId: instrument.id,
    inspectedPartIds: [],
    completedStepIndices: [],
    passed: false,
    updatedAt: new Date().toISOString(),
  };

  const handleSelectInstrument = (inst: InstrumentSpec) => {
    setSelectedId(inst.id);
    setSelectedPartId(inst.parts[0].id);
    setQuizChoice(null);
    setQuizSubmitted(false);
  };

  const handleInspectPart = (partId: string) => {
    setSelectedPartId(partId);
    if (!progress.inspectedPartIds.includes(partId)) {
      onUpdateProgress({
        ...progress,
        inspectedPartIds: [...progress.inspectedPartIds, partId],
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleToggleStep = (idx: number) => {
    const exists = progress.completedStepIndices.includes(idx);
    const completedStepIndices = exists
      ? progress.completedStepIndices.filter((i) => i !== idx)
      : [...progress.completedStepIndices, idx];
    onUpdateProgress({
      ...progress,
      completedStepIndices,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSubmitQuiz = () => {
    if (quizChoice === null) return;
    setQuizSubmitted(true);
    const passed = quizChoice === instrument.knowledgeCheck.correctIndex;
    onUpdateProgress({
      ...progress,
      knowledgeScore: passed ? 100 : 0,
      passed,
      updatedAt: new Date().toISOString(),
    });
  };

  // Oscilloscope live sine waveform points
  const scopePath = useMemo(() => {
    const pts: string[] = [];
    const ampPx = Math.min(72, (2.5 / Math.max(scopeVdiv, 0.25)) * 22);
    const freq = Math.max(0.8, 3.2 / Math.max(scopeTimeDiv, 0.25));
    for (let x = 0; x <= 280; x += 4) {
      const y = 78 - Math.sin((x / 280) * Math.PI * 2 * freq) * ampPx;
      pts.push(`${x === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [scopeVdiv, scopeTimeDiv]);

  const rcfG = Math.round(1.118e-5 * 8.5 * centrifugeRpm * centrifugeRpm);

  return (
    <div className="max-w-7xl mx-auto px-6 py-9 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
            <Cpu className="w-4 h-4" />
            <span>VIRTUAL INSTRUMENT EXPLORER</span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Inspect & operate lab instruments
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Click hotspots to inspect internal subsystems, test real operating controls, review
            safety precautions, and verify procedure readiness before entering a live simulation or
            physical lab.
          </p>
        </div>

        <span className="text-xs font-mono tabular-nums px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0C1224] text-slate-300">
          Checks passed:{' '}
          <strong className="text-emerald-300">
            {INSTRUMENTS_CATALOG.filter((i) => instrumentProgress[i.id]?.passed).length}/
            {INSTRUMENTS_CATALOG.length}
          </strong>
        </span>
      </header>

      {/* Instrument Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {INSTRUMENTS_CATALOG.map((inst) => {
          const active = inst.id === instrument.id;
          const passed = instrumentProgress[inst.id]?.passed;
          return (
            <button
              key={inst.id}
              type="button"
              onClick={() => handleSelectInstrument(inst)}
              className={`text-left rounded-xl border p-3 space-y-1 cursor-pointer transition-colors ${
                active
                  ? 'border-cyan-400 bg-[#0E1730]'
                  : 'border-slate-800 bg-[#0C1224] hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className={inst.category === 'Biotech' ? 'text-cyan-300' : 'text-violet-300'}>
                  {inst.category}
                </span>
                {passed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <p className="text-xs font-semibold text-white leading-snug">{inst.name}</p>
            </button>
          );
        })}
      </div>

      {/* Main Interactive Explorer */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive SVG Diagram + Hotspots */}
        <section className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-white">{instrument.name}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Click any numbered hotspot to inspect subsystem roles ({progress.inspectedPartIds.length}/{instrument.parts.length} inspected).
              </p>
            </div>
            {instrument.linkedLabId && (
              <button
                type="button"
                onClick={() => onOpenLab(instrument.linkedLabId!)}
                className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open in Lab <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#070B19] p-3 overflow-hidden">
            <svg viewBox="0 0 440 270" className="w-full h-auto block">
              {/* Tailored crisp schematic silhouette per instrument */}
              {instrument.id === 'pcr-cycler' && (
                <>
                  <rect x="75" y="60" width="290" height="175" rx="14" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                  <rect x="95" y="70" width="250" height="32" rx="6" fill="#1E293B" stroke={instrument.accentHex} strokeOpacity="0.6" />
                  <rect x="108" y="118" width="175" height="66" rx="6" fill="#0B132B" stroke="#475569" />
                  {Array.from({ length: 6 }).map((_, r) =>
                    Array.from({ length: 8 }).map((__, c) => (
                      <circle key={`${r}-${c}`} cx={125 + c * 20} cy={128 + r * 9} r={2.5} fill="#22D3EE" fillOpacity="0.45" />
                    ))
                  )}
                  <rect x="295" y="132" width="54" height="72" rx="6" fill="#090F22" stroke="#22D3EE" strokeOpacity="0.5" />
                  <text x="322" y="160" textAnchor="middle" fill="#67E8F9" fontSize="11" fontFamily="IBM Plex Mono, monospace">{cyclerSetTemp}°C</text>
                  {[92, 100, 108, 116].map((x) => (
                    <line key={x} x1={x} y1="196" x2={x} y2="218" stroke="#475569" strokeWidth="2" />
                  ))}
                </>
              )}

              {instrument.id === 'micropipette' && (
                <>
                  <rect x="206" y="34" width="28" height="22" rx="4" fill="#38BDF8" fillOpacity="0.4" stroke="#38BDF8" />
                  <rect x="202" y="56" width="36" height="92" rx="10" fill="#1E293B" stroke="#64748B" strokeWidth="2" />
                  <rect x="210" y="92" width="20" height="38" rx="3" fill="#070B19" stroke="#38BDF8" strokeOpacity="0.7" />
                  <text x="220" y="116" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="IBM Plex Mono, monospace">{pipetteUl}µL</text>
                  <rect x="242" y="88" width="22" height="18" rx="4" fill="#475569" />
                  <polygon points="211,148 229,148 225,205 215,205" fill="#0F172A" stroke="#64748B" strokeWidth="1.5" />
                  <polygon points="215,205 225,205 221,252 219,252" fill="#38BDF8" fillOpacity="0.25" stroke="#38BDF8" />
                </>
              )}

              {instrument.id === 'centrifuge' && (
                <>
                  <rect x="82" y="90" width="276" height="145" rx="18" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                  <ellipse cx="220" cy="95" rx="110" ry="30" fill="#1E293B" stroke="#60A5FA" strokeOpacity="0.7" strokeWidth="2" />
                  <ellipse cx="220" cy="116" rx="76" ry="20" fill="#070B19" stroke="#475569" />
                  {[0, 60, 120, 180, 240, 300].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const cx = 220 + Math.cos(rad) * 52;
                    const cy = 116 + Math.sin(rad) * 12;
                    const unbalancedDot = !centrifugeBalanced && deg === 0;
                    return (
                      <circle key={deg} cx={cx} cy={cy} r={5} fill={unbalancedDot ? '#FB7185' : '#60A5FA'} fillOpacity="0.85" />
                    );
                  })}
                  <rect x="285" y="170" width="60" height="44" rx="6" fill="#070B19" stroke="#60A5FA" strokeOpacity="0.5" />
                  <text x="315" y="190" textAnchor="middle" fill="#93C5FD" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">{centrifugeRpm}</text>
                  <text x="315" y="204" textAnchor="middle" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">RPM</text>
                </>
              )}

              {instrument.id === 'oscilloscope' && (
                <>
                  <rect x="40" y="38" width="360" height="198" rx="12" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                  <rect x="58" y="54" width="212" height="156" rx="6" fill="#060B18" stroke="#475569" />
                  {Array.from({ length: 7 }).map((_, i) => (
                    <line key={`v-${i}`} x1={58 + i * 35} y1="54" x2={58 + i * 35} y2="210" stroke="#1E293B" />
                  ))}
                  {Array.from({ length: 5 }).map((_, i) => (
                    <line key={`h-${i}`} x1="58" y1={54 + i * 39} x2="270" y2={54 + i * 39} stroke="#1E293B" />
                  ))}
                  <g transform="translate(58 54)">
                    <path d={scopePath} fill="none" stroke="#A78BFA" strokeWidth="2.2" />
                  </g>
                  <circle cx="330" cy="100" r="18" fill="#1E293B" stroke="#A78BFA" strokeOpacity="0.6" />
                  <circle cx="330" cy="154" r="18" fill="#1E293B" stroke="#22D3EE" strokeOpacity="0.6" />
                  <rect x="310" y="198" width="40" height="18" rx="4" fill="#1E293B" stroke="#64748B" />
                </>
              )}

              {instrument.id === 'multimeter' && (
                <>
                  <rect x="140" y="28" width="160" height="218" rx="16" fill="#0F172A" stroke="#FBBF24" strokeOpacity="0.5" strokeWidth="2" />
                  <rect x="158" y="48" width="124" height="58" rx="6" fill="#0A1A14" stroke="#34D399" strokeOpacity="0.5" />
                  <text x="220" y="85" textAnchor="middle" fill="#6EE7B7" fontSize="18" fontFamily="IBM Plex Mono, monospace">
                    {dmmMode === 'V' ? '5.00 V' : dmmMode === 'mA' ? '13.6 mA' : dmmMode === 'ohm' ? '220 Ω' : 'BEEP'}
                  </text>
                  <circle cx="220" cy="158" r="38" fill="#1E293B" stroke="#64748B" strokeWidth="2" />
                  <line
                    x1="220"
                    y1="158"
                    x2={dmmMode === 'V' ? 196 : dmmMode === 'mA' ? 244 : dmmMode === 'ohm' ? 220 : 196}
                    y2={dmmMode === 'V' ? 136 : dmmMode === 'mA' ? 136 : dmmMode === 'ohm' ? 124 : 182}
                    stroke="#FBBF24"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <circle cx="185" cy="218" r="11" fill="#070B19" stroke="#94A3B8" strokeWidth="2" />
                  <circle cx="255" cy="218" r="11" fill="#070B19" stroke="#FB7185" strokeWidth="2" />
                </>
              )}

              {instrument.id === 'breadboard' && (
                <>
                  <rect x="46" y="48" width="348" height="178" rx="10" fill="#111827" stroke="#334155" strokeWidth="2" />
                  <line x1="60" y1="68" x2="380" y2="68" stroke="#FB7185" strokeOpacity="0.7" strokeWidth="2" />
                  <line x1="60" y1="80" x2="380" y2="80" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="2" />
                  <rect x="52" y="148" width="336" height="14" fill="#070B19" stroke="#1E293B" />
                  {Array.from({ length: 14 }).map((_, c) => (
                    <React.Fragment key={c}>
                      <circle cx={76 + c * 22} cy={104} r={3} fill="#34D399" fillOpacity="0.45" />
                      <circle cx={76 + c * 22} cy={120} r={3} fill="#34D399" fillOpacity="0.45" />
                      <circle cx={76 + c * 22} cy={136} r={3} fill="#34D399" fillOpacity="0.45" />
                      <circle cx={76 + c * 22} cy={176} r={3} fill="#38BDF8" fillOpacity="0.45" />
                      <circle cx={76 + c * 22} cy={192} r={3} fill="#38BDF8" fillOpacity="0.45" />
                      <circle cx={76 + c * 22} cy={208} r={3} fill="#38BDF8" fillOpacity="0.45" />
                    </React.Fragment>
                  ))}
                </>
              )}

              {/* Interactive numbered hotspots */}
              {instrument.parts.map((part, idx) => {
                const isSelected = part.id === activePart.id;
                const inspected = progress.inspectedPartIds.includes(part.id);
                return (
                  <g
                    key={part.id}
                    onClick={() => handleInspectPart(part.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    {isSelected && (
                      <circle cx={part.x} cy={part.y} r="18" fill={instrument.accentHex} fillOpacity="0.2" />
                    )}
                    <circle
                      cx={part.x}
                      cy={part.y}
                      r="11.5"
                      fill={isSelected ? instrument.accentHex : inspected ? '#10B981' : '#0C1224'}
                      stroke={instrument.accentHex}
                      strokeWidth="2"
                    />
                    <text
                      x={part.x}
                      y={part.y + 4}
                      textAnchor="middle"
                      fill={isSelected || inspected ? '#070B19' : '#F8FAFC'}
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Component Description */}
          <div className="rounded-lg border border-cyan-500/30 bg-[#091225] p-4 space-y-1 text-xs">
            <p className="font-mono text-cyan-300">
              Subsystem inspected: {activePart.name}
            </p>
            <p className="text-slate-200 leading-relaxed">{activePart.role}</p>
          </div>

          {/* Live Control Sandbox */}
          <div className="rounded-lg border border-slate-800 bg-[#070B19] p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Sliders className="w-3.5 h-3.5 text-cyan-300" />
              Interactive control practice
            </div>

            {instrument.id === 'pcr-cycler' && (
              <div className="space-y-2">
                <label className="flex justify-between font-mono text-[11px] text-slate-300">
                  <span>Block annealing setpoint</span>
                  <span>{cyclerSetTemp} °C</span>
                </label>
                <input type="range" min={45} max={75} value={cyclerSetTemp} onChange={(e) => setCyclerSetTemp(Number(e.target.value))} className="w-full accent-cyan-400" />
                <p className="text-[11px] text-slate-400">
                  {cyclerSetTemp > 66 ? 'Warning: above typical 60 °C primer Tm — weak or zero annealing.' : cyclerSetTemp < 50 ? 'Low annealing increases risk of off-target primer binding.' : 'Nominal primer annealing window for Tm ≈ 60 °C.'}
                </p>
              </div>
            )}

            {instrument.id === 'micropipette' && (
              <div className="space-y-2">
                <label className="flex justify-between font-mono text-[11px] text-slate-300">
                  <span>P20 Volume dial (rated 2–20 µL)</span>
                  <span>{pipetteUl.toFixed(1)} µL</span>
                </label>
                <input type="range" min={0} max={24} step={0.5} value={pipetteUl} onChange={(e) => setPipetteUl(Number(e.target.value))} className="w-full accent-sky-400" />
                <p className="text-[11px] text-slate-400">
                  {pipetteUl < 2 || pipetteUl > 20 ? 'Out of calibrated range (2–20 µL)! Switch to a P2 or P100 pipette.' : 'Inside optimal P20 accuracy range. Press to FIRST stop before dipping tip.'}
                </p>
              </div>
            )}

            {instrument.id === 'centrifuge' && (
              <div className="space-y-2.5">
                <label className="flex justify-between font-mono text-[11px] text-slate-300">
                  <span>Rotor speed</span>
                  <span>{centrifugeRpm} RPM ≈ {rcfG.toLocaleString()} × g</span>
                </label>
                <input type="range" min={1000} max={14000} step={500} value={centrifugeRpm} onChange={(e) => setCentrifugeRpm(Number(e.target.value))} className="w-full accent-blue-400" />
                <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={centrifugeBalanced} onChange={(e) => setCentrifugeBalanced(e.target.checked)} className="accent-emerald-400" />
                  Opposing tubes matched symmetrically by mass
                </label>
                {!centrifugeBalanced && (
                  <p className="text-[11px] text-rose-300">Unbalanced rotor warning: stop immediately and pair equal tube volumes opposite each other!</p>
                )}
              </div>
            )}

            {instrument.id === 'oscilloscope' && (
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1 font-mono text-[11px] text-slate-300">
                  <span className="flex justify-between"><span>Vertical scale</span><span>{scopeVdiv} V/div</span></span>
                  <input type="range" min={0.5} max={5} step={0.5} value={scopeVdiv} onChange={(e) => setScopeVdiv(Number(e.target.value))} className="w-full accent-violet-400" />
                </label>
                <label className="space-y-1 font-mono text-[11px] text-slate-300">
                  <span className="flex justify-between"><span>Timebase</span><span>{scopeTimeDiv} ms/div</span></span>
                  <input type="range" min={0.5} max={4} step={0.5} value={scopeTimeDiv} onChange={(e) => setScopeTimeDiv(Number(e.target.value))} className="w-full accent-cyan-400" />
                </label>
              </div>
            )}

            {instrument.id === 'multimeter' && (
              <div className="flex flex-wrap gap-2">
                {(['V', 'mA', 'ohm', 'cont'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDmmMode(m)}
                    className={`px-3 py-1.5 rounded border text-xs font-mono cursor-pointer ${
                      dmmMode === m ? 'border-amber-400 bg-amber-500/15 text-amber-200' : 'border-slate-800 bg-[#0C1224] text-slate-400'
                    }`}
                  >
                    {m === 'V' ? 'DC Volts (Parallel)' : m === 'mA' ? 'mA Current (Series)' : m === 'ohm' ? 'Ω (Power OFF)' : 'Continuity'}
                  </button>
                ))}
              </div>
            )}

            {instrument.id === 'breadboard' && (
              <p className="text-[11px] text-slate-400">
                Top horizontal lines distribute +5 V and GND across the board. Each 5-hole vertical
                column shares a metal clip—and stops at the dark center isolation trench.
              </p>
            )}
          </div>
        </section>

        {/* Right: Working Principle, Safety, Procedure, Common Errors & Knowledge Check */}
        <aside className="lg:col-span-5 space-y-5 text-xs">
          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-2">
            <h3 className="font-semibold text-white">Working principle</h3>
            <p className="text-slate-300 leading-relaxed">{instrument.workingPrinciple}</p>
          </section>

          <section className="rounded-xl border border-amber-500/30 bg-[#0C1224] p-5 space-y-2">
            <h3 className="font-semibold text-amber-300 inline-flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" /> Safety precautions
            </h3>
            <ul className="space-y-1.5 text-slate-300 list-disc pl-4 leading-relaxed">
              {instrument.safetyPrecautions.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white">Guided operating procedure</h3>
              <span className="font-mono text-slate-400 tabular-nums">
                {progress.completedStepIndices.length}/{instrument.operatingProcedure.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {instrument.operatingProcedure.map((step, idx) => {
                const done = progress.completedStepIndices.includes(idx);
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => handleToggleStep(idx)}
                    className={`w-full text-left rounded-lg border p-2.5 flex items-start gap-2 cursor-pointer ${
                      done ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-200' : 'border-slate-800 bg-[#070B19] text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${done ? 'text-emerald-400' : 'text-slate-600'}`} />
                    <span>{step}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-2.5">
            <h3 className="font-semibold text-rose-300 inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Common operator errors
            </h3>
            <ul className="space-y-2">
              {instrument.commonErrors.map((e) => (
                <li key={e.error} className="rounded-lg border border-slate-800 bg-[#070B19] p-3 space-y-0.5">
                  <p className="font-semibold text-slate-100">{e.error}</p>
                  <p className="text-slate-400">Impact: {e.impact}</p>
                  <p className="text-cyan-300">Fix: {e.fix}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
            <h3 className="font-semibold text-white">Practical knowledge check</h3>
            <p className="text-slate-200 leading-relaxed">{instrument.knowledgeCheck.question}</p>
            <div className="space-y-1.5">
              {instrument.knowledgeCheck.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setQuizChoice(idx);
                    setQuizSubmitted(false);
                  }}
                  className={`w-full text-left rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                    quizChoice === idx
                      ? 'border-cyan-400 bg-cyan-500/10 text-white'
                      : 'border-slate-800 bg-[#070B19] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSubmitQuiz}
              disabled={quizChoice === null}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
            >
              Verify answer
            </button>
            {quizSubmitted && (
              <p
                className={`rounded-lg border p-3 leading-relaxed ${
                  quizChoice === instrument.knowledgeCheck.correctIndex
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                }`}
              >
                {quizChoice === instrument.knowledgeCheck.correctIndex ? 'Correct! ' : 'Not quite. '}
                {instrument.knowledgeCheck.explanation}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
