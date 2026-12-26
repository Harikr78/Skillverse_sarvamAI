import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  FlaskConical,
  Thermometer,
} from 'lucide-react';
import { ChallengePanel } from '../../simulation/ChallengePanel';
import { getChallengesForLab } from '../../simulation/challenges';
import {
  buildTempTimeSeries,
  DEFAULT_PCR_MIX,
  DEFAULT_PCR_PROTOCOL,
  evaluatePcrChallenge,
  getPcrTotalSimDuration,
  getTotalMixVolume,
  NOMINAL_PCR_MIX,
  PCR_EQUIPMENT,
  PCR_REAGENTS,
  runPcrSimulation,
  samplePcrTimelineAt,
  type GelBand,
  type PcrMixVolumes,
  type PcrProtocol,
} from '../../simulation/pcrEngine';
import { SimulationTransportBar } from '../../simulation/SimulationTransportBar';
import type {
  SimulationChallenge,
  SimulationContextSnapshot,
  SimulationEvaluation,
  SimulationRunRecord,
} from '../../simulation/types';
import { useSimulationClock } from '../../simulation/useSimulationClock';

export interface PcrOutcomePayload {
  summary: string;
  status: 'Nominal' | 'Suboptimal' | 'Fault';
  metricsSummary: string;
  runRecord?: Omit<SimulationRunRecord, 'id' | 'timestamp'>;
}

interface PcrLabProps {
  initialChallengeId?: string;
  onCompleteExperiment?: (outcome: PcrOutcomePayload) => void;
  onAskTutorWithContext?: (snapshot: SimulationContextSnapshot) => void;
}

type BenchTab = 'prep' | 'cycler' | 'results';

const PCR_CHALLENGES = getChallengesForLab('pcr');
const LADDER_BP = [2000, 1500, 1000, 750, 500, 250, 100];

function bpToGelY(bp: number): number {
  const clamped = Math.min(Math.max(bp, 50), 2200);
  const norm = (Math.log10(2200) - Math.log10(clamped)) / (Math.log10(2200) - Math.log10(50));
  return 26 + norm * 168;
}

function getStartingState(challengeId: string): { mix: PcrMixVolumes; protocol: PcrProtocol } {
  if (challengeId === 'pcr-missing-reagent') {
    return { mix: { ...NOMINAL_PCR_MIX, taq: 0 }, protocol: { ...DEFAULT_PCR_PROTOCOL } };
  }
  if (challengeId === 'pcr-annealing-fault') {
    return { mix: { ...NOMINAL_PCR_MIX }, protocol: { ...DEFAULT_PCR_PROTOCOL, annealTemp: 72 } };
  }
  if (challengeId === 'pcr-primer-mismatch') {
    return {
      mix: { ...NOMINAL_PCR_MIX, 'pr-rev-60': 0, 'pr-rev-48': 1.25 },
      protocol: { ...DEFAULT_PCR_PROTOCOL, annealTemp: 52 },
    };
  }
  if (challengeId === 'pcr-ntc-contam') {
    return {
      mix: { ...NOMINAL_PCR_MIX, 'tpl-500': 0, 'tpl-ntc': 2 },
      protocol: { ...DEFAULT_PCR_PROTOCOL, reusedTip: true, contaminatedSample: false },
    };
  }
  if (challengeId === 'pcr-long-1200') {
    return {
      mix: { ...NOMINAL_PCR_MIX, 'tpl-500': 0, 'tpl-1200': 2 },
      protocol: { ...DEFAULT_PCR_PROTOCOL, extendSec: 15 },
    };
  }
  return { mix: { ...DEFAULT_PCR_MIX }, protocol: { ...DEFAULT_PCR_PROTOCOL } };
}

export const PcrLab: React.FC<PcrLabProps> = ({
  initialChallengeId,
  onCompleteExperiment,
  onAskTutorWithContext,
}) => {
  const initialChallenge =
    (initialChallengeId && PCR_CHALLENGES.find((c) => c.id === initialChallengeId)) ||
    PCR_CHALLENGES[0];
  const [activeChallenge, setActiveChallenge] = useState<SimulationChallenge>(initialChallenge);
  const [benchTab, setBenchTab] = useState<BenchTab>('prep');
  const [mix, setMix] = useState<PcrMixVolumes>(() => getStartingState(initialChallenge.id).mix);
  const [protocol, setProtocol] = useState<PcrProtocol>(
    () => getStartingState(initialChallenge.id).protocol
  );
  const [selectedInfo, setSelectedInfo] = useState<{ name: string; role: string }>({
    name: PCR_EQUIPMENT[0].name,
    role: PCR_EQUIPMENT[0].role,
  });
  const [selectedDiagnosisId, setSelectedDiagnosisId] = useState('');
  const [evaluation, setEvaluation] = useState<SimulationEvaluation | null>(null);
  const [hasCompletedRun, setHasCompletedRun] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const totalVolume = useMemo(() => getTotalMixVolume(mix), [mix]);
  const liveTempSeries = useMemo(() => buildTempTimeSeries(protocol), [protocol]);
  // Live deterministic simulation model always mirrors current mix + protocol
  const simResult = useMemo(() => runPcrSimulation(mix, protocol), [mix, protocol]);
  const totalSimDuration = useMemo(() => getPcrTotalSimDuration(protocol.cycles), [protocol.cycles]);

  const clock = useSimulationClock({
    duration: totalSimDuration,
    initialSpeed: 2,
    stepSize: 0.4, // 1 sub-phase step
    onComplete: () => {
      setHasCompletedRun(true);
      onCompleteExperiment?.({
        summary: `PCR ${simResult.status}: ${activeChallenge.title}`,
        status: simResult.status,
        metricsSummary: `${simResult.yieldLabel} · ${simResult.totalVolumeUl.toFixed(1)} µL · ${protocol.denatureTemp}/${protocol.annealTemp}/${protocol.extendTemp} °C`,
      });
    },
  });

  const liveFrame = useMemo(
    () => samplePcrTimelineAt(protocol, simResult, clock.simTime),
    [protocol, simResult, clock.simTime]
  );

  const handleSelectChallenge = (challenge: SimulationChallenge) => {
    clock.reset();
    const start = getStartingState(challenge.id);
    setActiveChallenge(challenge);
    setMix(start.mix);
    setProtocol(start.protocol);
    setHasCompletedRun(false);
    setEvaluation(null);
    setSelectedDiagnosisId('');
    setElapsedSeconds(0);
    setBenchTab(
      challenge.id === 'pcr-annealing-fault' || challenge.id === 'pcr-long-1200'
        ? 'cycler'
        : 'prep'
    );
  };

  const adjustReagent = (id: string, delta: number) => {
    setMix((prev) => {
      const cur = prev[id] || 0;
      const nextVal = Math.max(0, Math.min(40, Math.round((cur + delta) * 100) / 100));
      return { ...prev, [id]: nextVal };
    });
    setEvaluation(null);
  };

  const toggleReagent = (id: string, defaultVol: number) => {
    setMix((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) > 0 ? 0 : defaultVol,
    }));
    setEvaluation(null);
  };

  const swapOrder = (idxA: number, idxB: number) => {
    setProtocol((prev) => {
      const next = [...prev.stepOrder] as PcrProtocol['stepOrder'];
      const tmp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = tmp;
      return { ...prev, stepOrder: next };
    });
    setEvaluation(null);
  };

  const handleStartCycler = () => {
    setBenchTab('cycler');
    setEvaluation(null);
    clock.start();
  };

  const handleEvaluate = () => {
    const ev = evaluatePcrChallenge(
      activeChallenge.id,
      activeChallenge.title,
      activeChallenge.difficulty,
      simResult,
      selectedDiagnosisId || undefined,
      activeChallenge.correctDiagnosisId
    );
    setHasCompletedRun(true);
    setEvaluation(ev);
    onCompleteExperiment?.({
      summary: ev.summary,
      status: ev.status === 'Completed' ? 'Nominal' : ev.status,
      metricsSummary: ev.metricsSummary,
      runRecord: {
        labId: 'pcr',
        challengeId: ev.challengeId,
        challengeTitle: ev.challengeTitle,
        difficulty: ev.difficulty,
        status: ev.status,
        passed: ev.passed,
        score: ev.score,
        errorsCount: ev.errorsEncountered.length,
        troubleshootingSolved: ev.troubleshootingCorrect,
        timeSpentSeconds: elapsedSeconds,
        metricsSummary: ev.metricsSummary,
        summary: ev.summary,
      },
    });
  };

  const handleAskTutor = () => {
    if (!onAskTutorWithContext) return;
    const loadedReagents = PCR_REAGENTS.filter((r) => (mix[r.id] || 0) > 0)
      .map((r) => `${r.shortName}: ${mix[r.id]} µL`)
      .join(', ');
    onAskTutorWithContext({
      labId: 'pcr',
      labName: 'Biotechnology PCR Virtual Lab',
      challengeTitle: activeChallenge.title,
      stage: liveFrame.stageLabel,
      parametersSummary: `State=${clock.status} | Temp=${liveFrame.blockTemp}°C | Cycle=${liveFrame.cycle}/${protocol.cycles} | Denat=${protocol.denatureTemp}°C/${protocol.denatureSec}s | Anneal=${protocol.annealTemp}°C/${protocol.annealSec}s | Ext=${protocol.extendTemp}°C/${protocol.extendSec}s | MgCl2=${protocol.mgCl2Mm}mM | ReusedTip=${protocol.reusedTip ? 'YES' : 'NO'}`,
      componentsSummary: `Total ${totalVolume.toFixed(2)} µL — ${loadedReagents || 'Empty tube'}`,
      errorsDetected: simResult.faults.map((f) => `${f.title}: ${f.symptom}`),
      resultsSummary:
        clock.simTime > 0 || hasCompletedRun
          ? `${simResult.status} | Live copies: ${liveFrame.copies.toExponential(2)} | Expected: ${simResult.expectedBp || 'NTC (0)'} bp | Gel: ${simResult.gelInterpretation}`
          : 'Ready at room temperature (25 °C).',
    });
  };

  const tempToChartY = (t: number) => 122 - ((Math.min(Math.max(t, 0), 105) - 0) / 105) * 102;
  const maxTime = Math.max(liveTempSeries[liveTempSeries.length - 1]?.timeSec || 1, 1);
  const liquidFillPct = Math.min(100, Math.round((totalVolume / 25) * 100));

  // Continuous DNA animation derived from liveFrame
  const strandGap = 6 + liveFrame.strandSeparation * 22;
  const extLineEndTop = 189 + liveFrame.extensionProgress * 306;
  const extLineStartBot = 451 - liveFrame.extensionProgress * 306;

  // Partial amplification curve up to current live cycle
  const visibleCurvePoints = simResult.curvePoints.slice(0, Math.max(1, liveFrame.cycle + 1));

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 leading-relaxed">
        <strong>Simplified educational PCR simulation:</strong> Continuous thermal cycling, Ct
        estimates, and agarose gel bands illustrate molecular biology concepts and are not
        laboratory-validated predictions or a replacement for wet-lab biosafety training.
      </div>

      <ChallengePanel
        challenges={PCR_CHALLENGES}
        activeChallenge={activeChallenge}
        onSelectChallenge={handleSelectChallenge}
        elapsedSeconds={elapsedSeconds}
        evaluation={evaluation}
        selectedDiagnosisId={selectedDiagnosisId}
        onSelectDiagnosis={setSelectedDiagnosisId}
        onAskTutor={onAskTutorWithContext ? handleAskTutor : undefined}
      />

      {/* Persistent Continuous Simulation Transport Controls */}
      <SimulationTransportBar
        status={clock.status}
        progress={clock.progress}
        timeLabel={`${liveFrame.blockTemp} °C · C${liveFrame.cycle}/${protocol.cycles} · ${liveFrame.copies > 0 ? liveFrame.copies.toExponential(1) : '0'} copies`}
        stageLabel={`${liveFrame.stageLabel} — ${liveFrame.stageNote}`}
        speed={clock.speed}
        speedOptions={[0.5, 1, 2, 4, 8]}
        stepLabel="Step Phase"
        onStart={handleStartCycler}
        onPause={clock.pause}
        onResume={clock.resume}
        onStop={clock.stop}
        onReset={() => {
          clock.reset();
          setHasCompletedRun(false);
        }}
        onStep={() => {
          setBenchTab('cycler');
          clock.step(0.4);
        }}
        onSpeedChange={clock.setSpeed}
      />

      {/* Interactive Virtual Wet-Lab Bench Diagram */}
      <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <FlaskConical className="w-4 h-4 text-cyan-300" />
            <span className="font-semibold text-white">Interactive Lab Bench</span>
            <span className="text-slate-500">Click any instrument or reagent tube</span>
          </div>
          <span className="font-mono tabular-nums text-cyan-300">
            Tube: {totalVolume.toFixed(2)} / 25.00 µL
          </span>
        </div>

        <svg viewBox="0 0 880 156" className="w-full rounded-lg border border-slate-800 bg-[#070B19]">
          <rect x="0" y="128" width="880" height="28" fill="#0F172A" />
          <line x1="0" y1="128" x2="880" y2="128" stroke="#1E293B" strokeWidth="2" />

          {/* Tip Box */}
          <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[1])} className="cursor-pointer">
            <rect
              x="24"
              y="68"
              width="76"
              height="60"
              rx="5"
              fill="#1E293B"
              stroke={protocol.reusedTip ? '#FB7185' : '#334155'}
              strokeWidth="2"
            />
            {[0, 1, 2, 3].map((c) =>
              [0, 1, 2].map((r) => (
                <circle
                  key={`${c}-${r}`}
                  cx={38 + c * 15}
                  cy={82 + r * 14}
                  r="3.5"
                  fill={protocol.reusedTip ? '#FB7185' : '#38BDF8'}
                  opacity="0.85"
                />
              ))
            )}
            <text
              x="62"
              y="144"
              textAnchor="middle"
              fill={protocol.reusedTip ? '#FDA4AF' : '#94A3B8'}
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
            >
              {protocol.reusedTip ? 'Tips (REUSED!)' : 'Filter Tips'}
            </text>
          </g>

          {/* Micropipette */}
          <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[0])} className="cursor-pointer">
            <rect x="128" y="24" width="14" height="72" rx="4" fill="#38BDF8" />
            <polygon points="131,96 139,96 136,120 134,120" fill="#CBD5E1" />
            <rect x="124" y="18" width="22" height="8" rx="3" fill="#0EA5E9" />
            <text x="135" y="144" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              P20 Pipette
            </text>
          </g>

          {/* Chilled Reagent Rack */}
          <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[2])} className="cursor-pointer">
            <rect x="176" y="88" width="248" height="40" rx="5" fill="#172554" stroke="#1E40AF" strokeWidth="1.5" />
            {PCR_REAGENTS.slice(0, 7).map((r, i) => {
              const added = (mix[r.id] || 0) > 0;
              const rx = 192 + i * 32;
              return (
                <g
                  key={r.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedInfo({ name: r.name, role: r.role });
                    toggleReagent(r.id, r.defaultVolumeUl);
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={rx}
                    y={added ? 50 : 58}
                    width="18"
                    height={added ? 38 : 30}
                    rx="4"
                    fill={added ? r.color : '#0F172A'}
                    stroke={r.color}
                    strokeWidth="2"
                  />
                  <rect x={rx - 1} y={added ? 44 : 52} width="20" height="6" rx="2" fill={r.color} />
                </g>
              );
            })}
            <text x="300" y="144" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Reagent Rack (click tubes)
            </text>
          </g>

          {/* Reaction PCR Tube */}
          <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[3])} className="cursor-pointer">
            <path
              d="M460,52 L496,52 L496,94 Q478,128 460,94 Z"
              fill="#0F172A"
              stroke={totalVolume > 30 || totalVolume < 15 ? '#FBBF24' : '#38BDF8'}
              strokeWidth="2"
            />
            {liquidFillPct > 0 && (
              <rect
                x="463"
                y={112 - Math.round((liquidFillPct / 100) * 52)}
                width="30"
                height={Math.round((liquidFillPct / 100) * 52)}
                rx="4"
                fill="#22D3EE"
                opacity="0.6"
              />
            )}
            <text x="478" y="42" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {totalVolume.toFixed(1)} µL
            </text>
            <text x="478" y="144" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              PCR Tube
            </text>
          </g>

          {/* Thermal Cycler */}
          <g onClick={() => { setSelectedInfo(PCR_EQUIPMENT[4]); setBenchTab('cycler'); }} className="cursor-pointer">
            <rect
              x="536"
              y="40"
              width="142"
              height="88"
              rx="8"
              fill="#0F172A"
              stroke={clock.isRunning ? '#22D3EE' : clock.status === 'paused' ? '#FBBF24' : '#334155'}
              strokeWidth="2"
            />
            <rect x="552" y="54" width="110" height="36" rx="4" fill="#020617" stroke="#1E293B" />
            <text
              x="607"
              y="77"
              textAnchor="middle"
              fill={liveFrame.blockTemp >= 90 ? '#FDA4AF' : liveFrame.blockTemp <= 10 ? '#93C5FD' : '#22D3EE'}
              fontSize="14"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {liveFrame.blockTemp} °C
            </text>
            <text x="607" y="108" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {clock.status === 'idle' ? 'READY' : `C${liveFrame.cycle}/${protocol.cycles} · ${clock.status.toUpperCase()}`}
            </text>
            <text x="607" y="144" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Thermal Cycler
            </text>
          </g>

          {/* Gel Tank */}
          <g onClick={() => { setSelectedInfo(PCR_EQUIPMENT[5]); setBenchTab('results'); }} className="cursor-pointer">
            <rect
              x="708"
              y="58"
              width="144"
              height="70"
              rx="6"
              fill="#0F172A"
              stroke={hasCompletedRun || clock.progress >= 0.99 ? '#818CF8' : '#334155'}
              strokeWidth="2"
            />
            <rect x="724" y="72" width="112" height="42" rx="3" fill="#1E1B4B" opacity="0.8" />
            {(hasCompletedRun || clock.progress > 0.2) &&
              simResult.sampleBands.slice(0, 3).map((b, i) => (
                <line
                  key={i}
                  x1={740 + i * 26}
                  y1={84 + (i % 2) * 10}
                  x2={758 + i * 26}
                  y2={84 + (i % 2) * 10}
                  stroke="#38BDF8"
                  strokeWidth="3"
                  opacity={Math.min(1, clock.progress * b.intensity)}
                />
              ))}
            <text x="780" y="144" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Agarose Gel Tank
            </text>
          </g>
        </svg>

        <p className="text-xs text-slate-400">
          <strong className="text-slate-200">{selectedInfo.name}:</strong> {selectedInfo.role}
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0C1224] border border-slate-800 w-fit">
          {(
            [
              { id: 'prep', label: '1. Reaction Prep', icon: Droplets },
              { id: 'cycler', label: '2. Live Thermal Cycler', icon: Thermometer },
              { id: 'results', label: '3. Results & Agarose Gel', icon: FlaskConical },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = benchTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBenchTab(tab.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleEvaluate}
          className="px-4 py-2 rounded-lg border border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-semibold cursor-pointer"
        >
          Evaluate Performance
        </button>
      </div>

      {/* TAB 1: REACTION PREP */}
      {benchTab === 'prep' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">Pipette reagents into 0.2 mL PCR tube</h3>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMix({ ...NOMINAL_PCR_MIX });
                    setEvaluation(null);
                  }}
                  className="text-cyan-300 hover:underline cursor-pointer"
                >
                  Fill 25 µL standard mix
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMix({ ...DEFAULT_PCR_MIX });
                    setEvaluation(null);
                  }}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Empty tube
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
              {PCR_REAGENTS.map((r) => {
                const vol = mix[r.id] || 0;
                const step = r.category === 'water' ? 2.5 : r.category === 'enzyme' ? 0.25 : 0.5;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedInfo({ name: r.name, role: r.role })}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-100">
                        {r.name}
                        {r.tmC ? <span className="text-amber-300 font-mono ml-2">Tm {r.tmC} °C</span> : null}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {r.unitLabel} · Storage {r.storage}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); adjustReagent(r.id, -step); }}
                        className="w-7 h-7 rounded border border-slate-700 bg-[#070B19] text-slate-300 hover:text-white cursor-pointer"
                      >
                        −
                      </button>
                      <span className={`w-16 text-center font-mono text-xs tabular-nums ${vol > 0 ? 'text-cyan-300 font-semibold' : 'text-slate-500'}`}>
                        {vol.toFixed(2)} µL
                      </span>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); adjustReagent(r.id, step); }}
                        className="w-7 h-7 rounded border border-slate-700 bg-[#070B19] text-slate-300 hover:text-white cursor-pointer"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleReagent(r.id, r.defaultVolumeUl); }}
                        className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                          vol > 0
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 text-slate-300 hover:border-cyan-400/60'
                        }`}
                      >
                        {vol > 0 ? 'Clear' : `Add ${r.defaultVolumeUl}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4 text-xs">
            <h3 className="text-sm font-semibold text-white">Mix Checklist & Hygiene</h3>

            <ul className="space-y-1.5 text-[11px]">
              {[
                { label: 'DNA Template', ok: (mix['tpl-500'] || 0) > 0 || (mix['tpl-1200'] || 0) > 0 || (mix['tpl-ntc'] || 0) > 0 || (mix['tpl-contam'] || 0) > 0 },
                { label: 'Forward Primer F1', ok: (mix['pr-fwd-60'] || 0) > 0 },
                { label: 'Reverse Primer (R1/R2)', ok: (mix['pr-rev-60'] || 0) > 0 || (mix['pr-rev-48'] || 0) > 0 },
                { label: 'dNTP Mix', ok: (mix.dntps || 0) > 0 },
                { label: '10× Buffer + Mg²⁺', ok: (mix.buffer || 0) > 0 },
                { label: 'Taq Polymerase', ok: (mix.taq || 0) > 0 },
              ].map((item) => (
                <li key={item.label} className={item.ok ? 'text-emerald-300' : 'text-slate-500'}>
                  {item.ok ? '✓' : '○'} {item.label}
                </li>
              ))}
            </ul>

            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-slate-400">Volume</span>
                <span className={totalVolume >= 20 && totalVolume <= 30 ? 'text-emerald-300' : 'text-amber-300'}>
                  {totalVolume.toFixed(2)} µL
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${totalVolume >= 20 && totalVolume <= 30 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                  style={{ width: `${Math.min(100, (totalVolume / 30) * 100)}%` }}
                />
              </div>
            </div>

            <label className="block space-y-1.5 pt-2 border-t border-slate-800/80">
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-slate-300">Final Mg²⁺</span>
                <span className="text-cyan-300">{protocol.mgCl2Mm.toFixed(1)} mM</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={5.0}
                step={0.5}
                value={protocol.mgCl2Mm}
                onChange={(e) => setProtocol((p) => ({ ...p, mgCl2Mm: Number(e.target.value) }))}
                className="w-full accent-cyan-400"
              />
            </label>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={protocol.reusedTip}
                  onChange={(e) => setProtocol((p) => ({ ...p, reusedTip: e.target.checked }))}
                  className="mt-0.5 accent-rose-400"
                />
                <span className="text-slate-300">Reused pipette tip (models carry-over contamination)</span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={protocol.contaminatedSample}
                  onChange={(e) => setProtocol((p) => ({ ...p, contaminatedSample: e.target.checked }))}
                  className="mt-0.5 accent-rose-400"
                />
                <span className="text-slate-300">Workbench cross-contamination flag</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIVE THERMAL CYCLER */}
      {benchTab === 'cycler' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <h3 className="text-sm font-semibold text-white">Continuous DNA Thermal Chamber</h3>
                <div className="font-mono tabular-nums flex items-center gap-4">
                  <span className="text-cyan-300 text-base font-semibold">{liveFrame.blockTemp} °C</span>
                  <span className="text-slate-300">Cycle {liveFrame.cycle}/{protocol.cycles}</span>
                </div>
              </div>

              {/* Continuous Strand Animation */}
              <svg viewBox="0 0 640 164" className="w-full rounded-lg border border-slate-800 bg-[#070B19]">
                <line x1="0" y1="82" x2="640" y2="82" stroke="#141E36" strokeDasharray="4 4" />
                <line x1="88" y1={82 - strandGap} x2="552" y2={82 - strandGap} stroke="#22D3EE" strokeWidth="4" strokeLinecap="round" />
                <line x1="88" y1={82 + strandGap} x2="552" y2={82 + strandGap} stroke="#818CF8" strokeWidth="4" strokeLinecap="round" />
                {liveFrame.primerBound > 0 && (
                  <>
                    <rect x="135" y={82 - strandGap + 6} width={54 * liveFrame.primerBound} height="6" rx="2" fill="#F59E0B" />
                    <rect x={505 - 54 * liveFrame.primerBound} y={82 + strandGap - 12} width={54 * liveFrame.primerBound} height="6" rx="2" fill="#F59E0B" />
                  </>
                )}
                {liveFrame.extensionProgress > 0 && (
                  <>
                    <line x1="189" y1={82 - strandGap + 9} x2={extLineEndTop} y2={82 - strandGap + 9} stroke="#34D399" strokeWidth="3.5" strokeDasharray="6 3" />
                    <line x1="451" y1={82 + strandGap - 9} x2={extLineStartBot} y2={82 + strandGap - 9} stroke="#34D399" strokeWidth="3.5" strokeDasharray="6 3" />
                    <circle cx={extLineEndTop} cy={82 - strandGap + 9} r="8" fill="#059669" />
                    <circle cx={extLineStartBot} cy={82 + strandGap - 9} r="8" fill="#059669" />
                  </>
                )}
                <text x="18" y="150" fill="#94A3B8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  {liveFrame.stageLabel} · {protocol.stepOrder.join(' → ')}
                </text>
              </svg>

              {/* Live accumulating curve */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Live amplification curve (log scale)</span>
                  <span className="font-mono tabular-nums text-cyan-300">
                    Fl: {liveFrame.fluorescence}% · {liveFrame.copies > 0 ? liveFrame.copies.toExponential(2) : '0'} copies
                  </span>
                </div>
                <svg viewBox="0 0 460 116" className="w-full rounded-lg border border-slate-800 bg-[#070B19]">
                  <line x1="42" y1="98" x2="442" y2="98" stroke="#334155" />
                  <line x1="42" y1="12" x2="42" y2="98" stroke="#334155" />
                  <text x="6" y="20" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">10¹⁰</text>
                  <text x="10" y="58" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">10⁵</text>
                  <text x="18" y="98" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">1</text>
                  <polyline
                    fill="none"
                    stroke={simResult.status === 'Nominal' ? '#34D399' : simResult.status === 'Fault' ? '#FB7185' : '#FBBF24'}
                    strokeWidth="2.5"
                    points={visibleCurvePoints
                      .map((pt) => {
                        const x = 42 + (pt.cycle / Math.max(protocol.cycles, 1)) * 400;
                        const norm = Math.log10(Math.max(1, pt.copies)) / 10.4;
                        const y = 98 - Math.min(norm, 1) * 80;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                </svg>
              </div>

              {/* Temp-vs-Time Waveform with Playhead */}
              <div className="space-y-1.5">
                <p className="text-[11px] text-slate-400">5-Stage Temperature vs Time Profile</p>
                <svg viewBox="0 0 540 132" className="w-full rounded-lg border border-slate-800 bg-[#070B19]">
                  <line x1="36" y1="122" x2="520" y2="122" stroke="#1E293B" />
                  <text x="6" y="25" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">100°</text>
                  <text x="10" y="70" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">55°</text>
                  <text x="14" y="122" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">0°</text>
                  <polyline
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    points={liveTempSeries
                      .map((p) => `${(36 + (p.timeSec / maxTime) * 484).toFixed(1)},${tempToChartY(p.temp).toFixed(1)}`)
                      .join(' ')}
                  />
                  {/* Moving playhead line */}
                  <line
                    x1={36 + clock.progress * 484}
                    y1="14"
                    x2={36 + clock.progress * 484}
                    y2="122"
                    stroke="#FBBF24"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                </svg>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80 text-xs">
                <span className="text-slate-400 mr-1">Cycle stage order:</span>
                {protocol.stepOrder.map((st, idx) => (
                  <React.Fragment key={st}>
                    <button
                      type="button"
                      onClick={() => swapOrder(idx, (idx + 1) % 3)}
                      className="px-2.5 py-1 rounded border border-slate-700 bg-[#070B19] hover:border-cyan-400/60 text-slate-200 cursor-pointer"
                    >
                      {idx + 1}. {st}
                    </button>
                    {idx < 2 && <span className="text-slate-500">→</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4 text-xs">
            <h3 className="text-sm font-semibold text-white">5-Stage Protocol Parameters</h3>

            {[
              { label: 'Initial Denaturation', tempKey: 'initialDenatureTemp' as const, secKey: 'initialDenatureSec' as const, minT: 85, maxT: 100, minS: 30, maxS: 300, color: 'accent-rose-400' },
              { label: 'Denaturation (per cycle)', tempKey: 'denatureTemp' as const, secKey: 'denatureSec' as const, minT: 80, maxT: 102, minS: 10, maxS: 60, color: 'accent-rose-400' },
              { label: 'Annealing (per cycle)', tempKey: 'annealTemp' as const, secKey: 'annealSec' as const, minT: 40, maxT: 78, minS: 10, maxS: 60, color: 'accent-cyan-400' },
              { label: 'Extension (per cycle)', tempKey: 'extendTemp' as const, secKey: 'extendSec' as const, minT: 58, maxT: 80, minS: 10, maxS: 120, color: 'accent-emerald-400' },
              { label: 'Final Extension', tempKey: 'finalExtendTemp' as const, secKey: 'finalExtendSec' as const, minT: 60, maxT: 78, minS: 30, maxS: 600, color: 'accent-emerald-400' },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5 pb-3 border-b border-slate-800/70">
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="font-sans text-slate-300 font-medium">{row.label}</span>
                  <span className="text-cyan-300">
                    {protocol[row.tempKey]} °C · {protocol[row.secKey]} s
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="range"
                    min={row.minT}
                    max={row.maxT}
                    value={protocol[row.tempKey]}
                    onChange={(e) => setProtocol((p) => ({ ...p, [row.tempKey]: Number(e.target.value) }))}
                    className={`w-full ${row.color}`}
                  />
                  <input
                    type="range"
                    min={row.minS}
                    max={row.maxS}
                    step={5}
                    value={protocol[row.secKey]}
                    onChange={(e) => setProtocol((p) => ({ ...p, [row.secKey]: Number(e.target.value) }))}
                    className="w-full accent-slate-400"
                  />
                </div>
              </div>
            ))}

            <label className="block space-y-1.5">
              <div className="flex justify-between font-mono tabular-nums">
                <span className="font-sans text-slate-300 font-medium">Cycle count</span>
                <span className="text-violet-300">{protocol.cycles} cycles</span>
              </div>
              <input
                type="range"
                min={10}
                max={40}
                value={protocol.cycles}
                onChange={(e) => setProtocol((p) => ({ ...p, cycles: Number(e.target.value) }))}
                className="w-full accent-violet-400"
              />
            </label>
          </div>
        </div>
      )}

      {/* TAB 3: RESULTS & AGAROSE GEL */}
      {benchTab === 'results' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">Simulated Agarose Gel (1.5%)</h3>
              <span className="font-mono text-[11px] text-slate-400">{simResult.primerTmSummary}</span>
            </div>

            <svg viewBox="0 0 420 226" className="w-full rounded-lg border border-indigo-950 bg-[#050816]">
              <rect x="44" y="16" width="356" height="186" rx="6" fill="#0F172A" stroke="#312E81" strokeWidth="1.5" />
              {[86, 174, 262, 348].map((cx) => (
                <rect key={cx} x={cx - 22} y="22" width="44" height="6" rx="2" fill="#020617" stroke="#475569" strokeWidth="1" />
              ))}
              <text x="86" y="216" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">Ladder</text>
              <text x="174" y="216" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">Pos Ctrl</text>
              <text x="262" y="216" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">NTC (H₂O)</text>
              <text x="348" y="216" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontWeight="700" fontFamily="IBM Plex Mono, monospace">Sample</text>

              {LADDER_BP.map((bp) => {
                const y = bpToGelY(bp);
                return (
                  <g key={bp}>
                    <rect x="66" y={y - 2} width="40" height={bp === 500 || bp === 1000 ? 4.5 : 3} rx="1.5" fill="#C4B5FD" opacity={bp === 500 ? 0.95 : 0.72} />
                    <text x="38" y={y + 3} textAnchor="end" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">{bp}</text>
                  </g>
                );
              })}

              {renderGelBands(simResult.posControlBands, 174)}
              {renderGelBands(simResult.ntcBands, 262)}
              {renderGelBands(simResult.sampleBands, 348)}
            </svg>

            <p className="text-xs text-slate-300 leading-relaxed">{simResult.gelInterpretation}</p>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold">
                  {simResult.status === 'Nominal' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className={`w-4 h-4 ${simResult.status === 'Fault' ? 'text-rose-400' : 'text-amber-400'}`} />
                  )}
                  <span className={simResult.status === 'Nominal' ? 'text-emerald-300' : simResult.status === 'Fault' ? 'text-rose-300' : 'text-amber-300'}>
                    {simResult.status} Outcome
                  </span>
                </div>
                <span className="font-mono text-slate-300 tabular-nums">
                  Est. Ct: {simResult.ctEstimate ?? '—'} · Eff: {Math.round(simResult.efficiencyPerCycle * 100)}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <p className="font-sans text-[11px] text-slate-500">Expected</p>
                  <p className="text-white font-semibold">{simResult.expectedBp > 0 ? `${simResult.expectedBp} bp` : 'Blank (NTC)'}</p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-slate-500">Observed</p>
                  <p className="text-cyan-300 font-semibold">
                    {simResult.sampleBands.length > 0 ? simResult.sampleBands.map((b) => `${b.bp}`).join(', ') + ' bp' : 'No bands'}
                  </p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-slate-500">Yield</p>
                  <p className="text-slate-200 font-semibold truncate">{simResult.yieldLabel}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 space-y-2.5 text-xs">
              <h3 className="text-sm font-semibold text-white">Observed symptoms & warnings</h3>
              {simResult.faults.length === 0 && simResult.warnings.length === 0 ? (
                <p className="text-emerald-300">Clean run—no reagent, cycling, or contamination warnings.</p>
              ) : (
                <ul className="space-y-2 text-slate-300 leading-relaxed">
                  {simResult.faults.map((f) => (
                    <li key={f.id} className="rounded-md bg-[#070B19] border border-slate-800 p-2.5 space-y-0.5">
                      <p className={f.severity === 'error' ? 'text-rose-300 font-semibold' : 'text-amber-300 font-semibold'}>
                        {activeChallenge.isTroubleshooting ? 'Symptom observed:' : f.title}
                      </p>
                      <p>{f.symptom}</p>
                      {!activeChallenge.isTroubleshooting && <p className="text-slate-400">{f.cause}</p>}
                    </li>
                  ))}
                  {simResult.warnings.map((w, i) => (
                    <li key={i} className="text-amber-200">· {w}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function renderGelBands(bands: GelBand[], centerX: number) {
  return bands.map((band, idx) => {
    const y = bpToGelY(band.bp);
    const fill =
      band.kind === 'contamination'
        ? '#FB7185'
        : band.kind === 'off-target'
          ? '#FBBF24'
          : band.kind === 'dimer'
            ? '#F97316'
            : '#38BDF8';
    return (
      <g key={`${band.bp}-${idx}`}>
        {band.smeared && (
          <rect x={centerX - 21} y={y - 10} width="42" height="20" rx="4" fill={fill} opacity="0.18" />
        )}
        <rect
          x={centerX - 20}
          y={y - 2.5}
          width="40"
          height="5"
          rx="1.5"
          fill={fill}
          opacity={Math.max(0.25, band.intensity)}
        />
      </g>
    );
  });
}
