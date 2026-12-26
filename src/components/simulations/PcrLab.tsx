import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ClipboardList,
  Droplets,
  FlaskConical,
  HelpCircle,
  Info,
  MessageSquare,
  Save,
  SlidersHorizontal,
  Thermometer,
  Trash2,
} from 'lucide-react';
import { ContextualDrawer } from '../LayeredUI';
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
  SimulationEventEntry,
  SimulationRunRecord,
  SimulationSessionRecord,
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
  initialSession?: SimulationSessionRecord | null;
  savedSessions?: SimulationSessionRecord[];
  onSaveSession?: (session: SimulationSessionRecord) => void;
  onDeleteSession?: (id: string) => void;
  onCompleteExperiment?: (outcome: PcrOutcomePayload) => void;
  onAskTutorWithContext?: (snapshot: SimulationContextSnapshot) => void;
}

type PcrDrawerId =
  | 'none'
  | 'reagents'
  | 'protocol'
  | 'results'
  | 'task'
  | 'log'
  | 'sessions'
  | 'info';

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

function makeEvent(
  atSimTime: number,
  kind: SimulationEventEntry['kind'],
  message: string
): SimulationEventEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    atSimTime: Number(atSimTime.toFixed(1)),
    wallTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    kind,
    message,
  };
}

export const PcrLab: React.FC<PcrLabProps> = ({
  initialChallengeId,
  initialSession,
  savedSessions = [],
  onSaveSession,
  onDeleteSession,
  onCompleteExperiment,
  onAskTutorWithContext,
}) => {
  const startChallengeId = initialSession?.challengeId || initialChallengeId;
  const initialChallenge =
    (startChallengeId && PCR_CHALLENGES.find((c) => c.id === startChallengeId)) ||
    PCR_CHALLENGES[0];

  const [activeChallenge, setActiveChallenge] = useState<SimulationChallenge>(initialChallenge);
  const [mix, setMix] = useState<PcrMixVolumes>(() => {
    const snap = initialSession?.stateSnapshot as { mix?: PcrMixVolumes } | undefined;
    return snap?.mix ? { ...snap.mix } : getStartingState(initialChallenge.id).mix;
  });
  const [protocol, setProtocol] = useState<PcrProtocol>(() => {
    const snap = initialSession?.stateSnapshot as { protocol?: PcrProtocol } | undefined;
    return snap?.protocol ? { ...snap.protocol } : getStartingState(initialChallenge.id).protocol;
  });
  const [selectedInfo, setSelectedInfo] = useState<{ name: string; role: string }>({
    name: PCR_EQUIPMENT[4].name,
    role: PCR_EQUIPMENT[4].role,
  });
  const [selectedDiagnosisId, setSelectedDiagnosisId] = useState('');
  const [evaluation, setEvaluation] = useState<SimulationEvaluation | null>(null);
  const [hasCompletedRun, setHasCompletedRun] = useState(
    initialSession?.status === 'completed'
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    initialSession?.elapsedSeconds || 0
  );
  const [eventLog, setEventLog] = useState<SimulationEventEntry[]>(() =>
    initialSession?.eventLog?.length
      ? initialSession.eventLog
      : [makeEvent(0, 'session', `Loaded scenario: ${initialChallenge.title}`)]
  );
  const [drawer, setDrawer] = useState<PcrDrawerId>('none');
  const [sessionName, setSessionName] = useState('');
  const [sessionSavedMsg, setSessionSavedMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'chamber' | 'bench'>('chamber');
  const prevFaultCountRef = useRef(0);

  const totalVolume = useMemo(() => getTotalMixVolume(mix), [mix]);
  const liveTempSeries = useMemo(() => buildTempTimeSeries(protocol), [protocol]);
  const simResult = useMemo(() => runPcrSimulation(mix, protocol), [mix, protocol]);
  const totalSimDuration = useMemo(() => getPcrTotalSimDuration(protocol.cycles), [protocol.cycles]);

  const clock = useSimulationClock({
    duration: totalSimDuration,
    initialSpeed: 2,
    stepSize: 0.4,
    onComplete: () => {
      setHasCompletedRun(true);
      setEventLog((prev) => [
        makeEvent(totalSimDuration, 'control', `Run completed (${simResult.status}) — ${simResult.yieldLabel}`),
        ...prev,
      ].slice(0, 80));
      onCompleteExperiment?.({
        summary: `PCR ${simResult.status}: ${activeChallenge.title}`,
        status: simResult.status,
        metricsSummary: `${simResult.yieldLabel} · ${simResult.totalVolumeUl.toFixed(1)} µL · ${protocol.denatureTemp}/${protocol.annealTemp}/${protocol.extendTemp} °C`,
        runRecord: {
          labId: 'pcr',
          challengeId: activeChallenge.id,
          challengeTitle: activeChallenge.title,
          difficulty: activeChallenge.difficulty,
          status: simResult.status,
          passed: simResult.status === 'Nominal',
          score: simResult.status === 'Nominal' ? 92 : simResult.status === 'Suboptimal' ? 68 : 40,
          errorsCount: simResult.faults.length,
          timeSpentSeconds: elapsedSeconds,
          metricsSummary: `${simResult.yieldLabel} · ${simResult.totalVolumeUl.toFixed(1)} µL`,
          summary: `PCR ${simResult.status}: ${activeChallenge.title}`,
        },
      });
    },
  });

  // Restore saved simTime on mount when reopening a session
  useEffect(() => {
    if (initialSession && initialSession.simTime > 0) {
      clock.step(Math.min(initialSession.simTime, totalSimDuration));
      clock.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track active run time ONLY while running
  useEffect(() => {
    if (clock.status !== 'running') return;
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [clock.status]);

  // Log new fault states reactively
  useEffect(() => {
    const count = simResult.faults.length;
    if (count > prevFaultCountRef.current) {
      const latest = simResult.faults[0];
      if (latest) {
        setEventLog((prev) => [
          makeEvent(clock.simTime, 'fault', `Fault detected: ${latest.title}`),
          ...prev,
        ].slice(0, 80));
      }
    }
    prevFaultCountRef.current = count;
  }, [simResult.faults, clock.simTime]);

  const liveFrame = useMemo(
    () => samplePcrTimelineAt(protocol, simResult, clock.simTime),
    [protocol, simResult, clock.simTime]
  );

  const pushLog = (kind: SimulationEventEntry['kind'], message: string) => {
    setEventLog((prev) => [makeEvent(clock.simTime, kind, message), ...prev].slice(0, 80));
  };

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
    setEventLog([makeEvent(0, 'session', `Switched scenario: ${challenge.title}`)]);
    setDrawer('none');
  };

  const adjustReagent = (id: string, delta: number) => {
    const reagent = PCR_REAGENTS.find((r) => r.id === id);
    setMix((prev) => {
      const cur = prev[id] || 0;
      const nextVal = Math.max(0, Math.min(40, Math.round((cur + delta) * 100) / 100));
      return { ...prev, [id]: nextVal };
    });
    setEvaluation(null);
    pushLog('reagent', `Adjusted ${reagent?.shortName || id} by ${delta > 0 ? '+' : ''}${delta} µL`);
  };

  const toggleReagent = (id: string, defaultVol: number) => {
    const reagent = PCR_REAGENTS.find((r) => r.id === id);
    const wasAdded = (mix[id] || 0) > 0;
    setMix((prev) => ({ ...prev, [id]: wasAdded ? 0 : defaultVol }));
    setEvaluation(null);
    pushLog(
      'reagent',
      wasAdded ? `Removed ${reagent?.shortName || id}` : `Pipetted ${defaultVol} µL ${reagent?.shortName || id}`
    );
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
    pushLog('parameter', 'Reordered thermal cycle steps');
  };

  const handleReset = () => {
    clock.reset();
    const start = getStartingState(activeChallenge.id);
    setMix(start.mix);
    setProtocol(start.protocol);
    setHasCompletedRun(false);
    setEvaluation(null);
    setSelectedDiagnosisId('');
    setElapsedSeconds(0);
    pushLog('control', 'Reset experiment to starting parameters');
  };

  const handleSaveCurrentSession = () => {
    if (!onSaveSession) return;
    const now = new Date().toISOString();
    const session: SimulationSessionRecord = {
      id: `pcr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      labId: 'pcr',
      title: sessionName.trim() || `${activeChallenge.title} — ${liveFrame.blockTemp}°C`,
      challengeId: activeChallenge.id,
      status: hasCompletedRun ? 'completed' : clock.status === 'running' ? 'paused' : clock.status,
      simTime: Number(clock.simTime.toFixed(2)),
      elapsedSeconds,
      summary: `C${liveFrame.cycle}/${protocol.cycles} · ${simResult.status} · ${totalVolume.toFixed(1)} µL`,
      stateSnapshot: { mix, protocol },
      eventLog: eventLog.slice(0, 60),
      createdAt: now,
      updatedAt: now,
    };
    onSaveSession(session);
    pushLog('session', `Saved session "${session.title}"`);
    setSessionName('');
    setSessionSavedMsg(`Saved "${session.title}"`);
    window.setTimeout(() => setSessionSavedMsg(null), 3000);
  };

  const handleLoadSession = (s: SimulationSessionRecord) => {
    const snap = s.stateSnapshot as { mix?: PcrMixVolumes; protocol?: PcrProtocol } | undefined;
    const challenge = PCR_CHALLENGES.find((c) => c.id === s.challengeId) || PCR_CHALLENGES[0];
    clock.reset();
    setActiveChallenge(challenge);
    if (snap?.mix) setMix({ ...snap.mix });
    if (snap?.protocol) setProtocol({ ...snap.protocol });
    setElapsedSeconds(s.elapsedSeconds || 0);
    setHasCompletedRun(s.status === 'completed');
    setEvaluation(null);
    setEventLog([
      makeEvent(s.simTime || 0, 'session', `Reopened session "${s.title}"`),
      ...(s.eventLog || []).slice(0, 50),
    ]);
    if (s.simTime > 0) {
      clock.step(s.simTime);
      clock.pause();
    }
    setDrawer('none');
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
    pushLog('evaluation', `Evaluated: ${ev.status} (${ev.score}/100)`);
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
    setDrawer('results');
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
  const strandGap = 6 + liveFrame.strandSeparation * 22;
  const extLineEndTop = 189 + liveFrame.extensionProgress * 306;
  const extLineStartBot = 451 - liveFrame.extensionProgress * 306;
  const visibleCurvePoints = simResult.curvePoints.slice(0, Math.max(1, liveFrame.cycle + 1));
  const pcrSessions = savedSessions.filter((s) => s.labId === 'pcr');

  const toolButtons: Array<{
    id: PcrDrawerId;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: string;
  }> = [
    { id: 'reagents', label: 'Reagents', icon: Droplets, badge: `${totalVolume.toFixed(0)}µL` },
    { id: 'protocol', label: 'Protocol', icon: SlidersHorizontal, badge: `${protocol.cycles}×` },
    { id: 'results', label: 'Gel & Report', icon: FlaskConical },
    { id: 'task', label: 'Task & Hints', icon: HelpCircle },
    { id: 'log', label: 'Event Log', icon: ClipboardList, badge: `${eventLog.length}` },
    { id: 'sessions', label: 'Sessions', icon: Bookmark, badge: pcrSessions.length ? `${pcrSessions.length}` : undefined },
    { id: 'info', label: 'Model Info', icon: Info },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Layer 1 Header: Active Scenario + View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <label htmlFor="pcr-scenario-select" className="text-xs text-slate-400 shrink-0">
            Scenario
          </label>
          <select
            id="pcr-scenario-select"
            value={activeChallenge.id}
            onChange={(e) => {
              const found = PCR_CHALLENGES.find((c) => c.id === e.target.value);
              if (found) handleSelectChallenge(found);
            }}
            className="rounded-lg border border-slate-700 bg-[#0C1224] px-3 py-1.5 text-xs text-white max-w-xs"
          >
            {PCR_CHALLENGES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.difficulty} · {c.title}
              </option>
            ))}
          </select>
          {simResult.faults.length > 0 && (
            <button
              type="button"
              onClick={() => setDrawer('results')}
              className="text-xs text-rose-300 inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {simResult.faults.length} {simResult.faults.length === 1 ? 'issue' : 'issues'} detected
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex rounded-lg border border-slate-800 bg-[#0C1224] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('chamber')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                viewMode === 'chamber' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Chamber
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bench')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                viewMode === 'bench' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Wet Bench
            </button>
          </div>
          <button
            type="button"
            onClick={handleEvaluate}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Evaluate
          </button>
        </div>
      </div>

      {/* Layer 1 CENTERPIECE: Focused Simulation Visual */}
      <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Thermometer className="w-4 h-4 text-cyan-300" />
            <span className="text-sm font-semibold text-white">
              {viewMode === 'chamber' ? 'Thermal Chamber & Live Amplification' : 'Interactive Lab Bench'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
            <span className="text-cyan-300 text-sm font-semibold">{liveFrame.blockTemp} °C</span>
            <span className="text-slate-300">Cycle {liveFrame.cycle}/{protocol.cycles}</span>
            <span className="text-slate-300">
              {liveFrame.copies > 0 ? liveFrame.copies.toExponential(1) : '0'} copies
            </span>
            <span className={totalVolume >= 20 && totalVolume <= 30 ? 'text-emerald-300' : 'text-amber-300'}>
              {totalVolume.toFixed(1)} µL
            </span>
          </div>
        </div>

        {viewMode === 'chamber' ? (
          <div className="grid lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8">
              <svg viewBox="0 0 640 210" className="w-full h-full rounded-lg border border-slate-800 bg-[#070B19]">
                <line x1="0" y1="100" x2="640" y2="100" stroke="#141E36" strokeDasharray="4 4" />
                <line x1="88" y1={100 - strandGap} x2="552" y2={100 - strandGap} stroke="#22D3EE" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="88" y1={100 + strandGap} x2="552" y2={100 + strandGap} stroke="#818CF8" strokeWidth="4.5" strokeLinecap="round" />
                {liveFrame.primerBound > 0 && (
                  <>
                    <rect x="135" y={100 - strandGap + 7} width={54 * liveFrame.primerBound} height="6" rx="2" fill="#F59E0B" />
                    <rect x={505 - 54 * liveFrame.primerBound} y={100 + strandGap - 13} width={54 * liveFrame.primerBound} height="6" rx="2" fill="#F59E0B" />
                  </>
                )}
                {liveFrame.extensionProgress > 0 && (
                  <>
                    <line x1="189" y1={100 - strandGap + 10} x2={extLineEndTop} y2={100 - strandGap + 10} stroke="#34D399" strokeWidth="3.5" strokeDasharray="6 3" />
                    <line x1="451" y1={100 + strandGap - 10} x2={extLineStartBot} y2={100 + strandGap - 10} stroke="#34D399" strokeWidth="3.5" strokeDasharray="6 3" />
                    <circle cx={extLineEndTop} cy={100 - strandGap + 10} r="8" fill="#059669" />
                    <circle cx={extLineStartBot} cy={100 + strandGap - 10} r="8" fill="#059669" />
                  </>
                )}
                <text x="20" y="28" fill="#94A3B8" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
                  {liveFrame.stageLabel} · {liveFrame.stageNote}
                </text>
                <text x="20" y="192" fill="#64748B" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  Order: {protocol.stepOrder.join(' → ')} · Denat {protocol.denatureTemp}° / Anneal {protocol.annealTemp}° / Ext {protocol.extendTemp}°C
                </text>
              </svg>
            </div>
            <div className="lg:col-span-4 rounded-lg border border-slate-800 bg-[#070B19] p-3 flex flex-col justify-between gap-2">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Live Amplification</span>
                <span className="font-mono text-cyan-300">Fl {liveFrame.fluorescence}%</span>
              </div>
              <svg viewBox="0 0 320 130" className="w-full">
                <line x1="34" y1="112" x2="306" y2="112" stroke="#334155" />
                <line x1="34" y1="12" x2="34" y2="112" stroke="#334155" />
                <text x="4" y="20" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">10¹⁰</text>
                <text x="8" y="64" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">10⁵</text>
                <text x="16" y="112" fill="#64748B" fontSize="8" fontFamily="IBM Plex Mono, monospace">1</text>
                <polyline
                  fill="none"
                  stroke={simResult.status === 'Nominal' ? '#34D399' : simResult.status === 'Fault' ? '#FB7185' : '#FBBF24'}
                  strokeWidth="2.5"
                  points={visibleCurvePoints
                    .map((pt) => {
                      const x = 34 + (pt.cycle / Math.max(protocol.cycles, 1)) * 272;
                      const norm = Math.log10(Math.max(1, pt.copies)) / 10.4;
                      const y = 112 - Math.min(norm, 1) * 92;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
              </svg>
              <p className="text-[11px] text-slate-400 font-mono">
                Outcome: <span className={simResult.status === 'Nominal' ? 'text-emerald-300' : simResult.status === 'Fault' ? 'text-rose-300' : 'text-amber-300'}>{simResult.status}</span> · Ct {simResult.ctEstimate ?? '—'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <svg viewBox="0 0 880 180" className="w-full rounded-lg border border-slate-800 bg-[#070B19]">
              <rect x="0" y="144" width="880" height="36" fill="#0F172A" />
              <line x1="0" y1="144" x2="880" y2="144" stroke="#1E293B" strokeWidth="2" />
              <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[1])} className="cursor-pointer">
                <rect x="24" y="80" width="76" height="64" rx="5" fill="#1E293B" stroke={protocol.reusedTip ? '#FB7185' : '#334155'} strokeWidth="2" />
                {[0, 1, 2, 3].map((c) =>
                  [0, 1, 2].map((r) => (
                    <circle key={`${c}-${r}`} cx={38 + c * 15} cy={95 + r * 14} r="3.5" fill={protocol.reusedTip ? '#FB7185' : '#38BDF8'} opacity="0.85" />
                  ))
                )}
                <text x="62" y="164" textAnchor="middle" fill={protocol.reusedTip ? '#FDA4AF' : '#94A3B8'} fontSize="9" fontFamily="IBM Plex Mono, monospace">
                  {protocol.reusedTip ? 'Tips (REUSED)' : 'Filter Tips'}
                </text>
              </g>
              <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[0])} className="cursor-pointer">
                <rect x="128" y="34" width="14" height="72" rx="4" fill="#38BDF8" />
                <polygon points="131,106 139,106 136,130 134,130" fill="#CBD5E1" />
                <rect x="124" y="28" width="22" height="8" rx="3" fill="#0EA5E9" />
                <text x="135" y="164" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">P20 Pipette</text>
              </g>
              <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[2])} className="cursor-pointer">
                <rect x="176" y="100" width="248" height="44" rx="5" fill="#172554" stroke="#1E40AF" strokeWidth="1.5" />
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
                      <rect x={rx} y={added ? 62 : 70} width="18" height={added ? 38 : 30} rx="4" fill={added ? r.color : '#0F172A'} stroke={r.color} strokeWidth="2" />
                      <rect x={rx - 1} y={added ? 56 : 64} width="20" height="6" rx="2" fill={r.color} />
                    </g>
                  );
                })}
                <text x="300" y="164" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">Reagent Rack (click tubes)</text>
              </g>
              <g onClick={() => setSelectedInfo(PCR_EQUIPMENT[3])} className="cursor-pointer">
                <path d="M460,64 L496,64 L496,106 Q478,140 460,106 Z" fill="#0F172A" stroke={totalVolume > 30 || totalVolume < 15 ? '#FBBF24' : '#38BDF8'} strokeWidth="2" />
                {liquidFillPct > 0 && (
                  <rect x="463" y={124 - Math.round((liquidFillPct / 100) * 52)} width="30" height={Math.round((liquidFillPct / 100) * 52)} rx="4" fill="#22D3EE" opacity="0.6" />
                )}
                <text x="478" y="52" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="IBM Plex Mono, monospace">{totalVolume.toFixed(1)} µL</text>
                <text x="478" y="164" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">PCR Tube</text>
              </g>
              <g onClick={() => { setSelectedInfo(PCR_EQUIPMENT[4]); setViewMode('chamber'); }} className="cursor-pointer">
                <rect x="536" y="52" width="142" height="92" rx="8" fill="#0F172A" stroke={clock.isRunning ? '#22D3EE' : '#334155'} strokeWidth="2" />
                <rect x="552" y="68" width="110" height="36" rx="4" fill="#020617" stroke="#1E293B" />
                <text x="607" y="91" textAnchor="middle" fill={liveFrame.blockTemp >= 90 ? '#FDA4AF' : '#22D3EE'} fontSize="14" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                  {liveFrame.blockTemp} °C
                </text>
                <text x="607" y="122" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                  {clock.status === 'idle' ? 'READY' : `C${liveFrame.cycle}/${protocol.cycles}`}
                </text>
                <text x="607" y="164" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">Thermal Cycler</text>
              </g>
              <g onClick={() => { setSelectedInfo(PCR_EQUIPMENT[5]); setDrawer('results'); }} className="cursor-pointer">
                <rect x="708" y="70" width="144" height="74" rx="6" fill="#0F172A" stroke={hasCompletedRun ? '#818CF8' : '#334155'} strokeWidth="2" />
                <rect x="724" y="84" width="112" height="44" rx="3" fill="#1E1B4B" opacity="0.8" />
                {(hasCompletedRun || clock.progress > 0.2) &&
                  simResult.sampleBands.slice(0, 3).map((b, i) => (
                    <line key={i} x1={740 + i * 26} y1={96 + (i % 2) * 10} x2={758 + i * 26} y2={96 + (i % 2) * 10} stroke="#38BDF8" strokeWidth="3" opacity={Math.min(1, clock.progress * b.intensity)} />
                  ))}
                <text x="780" y="164" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">Agarose Gel Tank</text>
              </g>
            </svg>
            <p className="text-xs text-slate-400">
              <strong className="text-slate-200">{selectedInfo.name}:</strong> {selectedInfo.role}
            </p>
          </div>
        )}

        {/* Essential Transport Controls */}
        <SimulationTransportBar
          status={clock.status}
          progress={clock.progress}
          timeLabel={`${liveFrame.blockTemp} °C · C${liveFrame.cycle}/${protocol.cycles}`}
          stageLabel={`${liveFrame.stageLabel} · Active time ${elapsedSeconds}s`}
          speed={clock.speed}
          speedOptions={[0.5, 1, 2, 4, 8]}
          stepLabel="Step"
          onStart={() => {
            setEvaluation(null);
            pushLog('control', 'Started thermal cycler run');
            clock.start();
          }}
          onPause={() => {
            pushLog('control', 'Paused thermal cycler');
            clock.pause();
          }}
          onResume={() => {
            pushLog('control', 'Resumed thermal cycler');
            clock.resume();
          }}
          onStop={() => {
            pushLog('control', 'Stopped thermal cycler');
            clock.stop();
          }}
          onReset={handleReset}
          onStep={() => {
            clock.step(0.4);
          }}
          onSpeedChange={(sp) => {
            clock.setSpeed(sp);
            pushLog('control', `Set simulation speed to ${sp}×`);
          }}
        />
      </div>

      {/* Layer 2 Compact Contextual Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {toolButtons.map((btn) => {
          const Icon = btn.icon;
          const active = drawer === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setDrawer(active ? 'none' : btn.id)}
              aria-expanded={active}
              className={`px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'border-cyan-400 bg-cyan-500/15 text-white'
                  : 'border-slate-800 bg-[#0C1224] text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-cyan-300" />
              <span>{btn.label}</span>
              {btn.badge && <span className="font-mono text-[10px] text-slate-400">{btn.badge}</span>}
            </button>
          );
        })}

        {onAskTutorWithContext && (
          <button
            type="button"
            onClick={handleAskTutor}
            className="px-3 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ml-auto"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Ask AI Tutor
          </button>
        )}
      </div>

      {/* CONTEXTUAL DRAWERS (Layer 2 / 3) */}
      <ContextualDrawer
        open={drawer === 'reagents'}
        onClose={() => setDrawer('none')}
        title="Reagents & Master Mix"
        subtitle={`Tube volume: ${totalVolume.toFixed(2)} / 25.00 µL`}
        widthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setMix({ ...NOMINAL_PCR_MIX });
                setEvaluation(null);
                pushLog('reagent', 'Filled standard 25 µL PCR mix');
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
                pushLog('reagent', 'Emptied PCR tube');
              }}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              Empty tube
            </button>
          </div>
          <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
            {PCR_REAGENTS.map((r) => {
              const vol = mix[r.id] || 0;
              const step = r.category === 'water' ? 2.5 : r.category === 'enzyme' ? 0.25 : 0.5;
              return (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-100">
                      {r.name}
                      {r.tmC ? <span className="text-amber-300 font-mono ml-1.5">Tm {r.tmC}°C</span> : null}
                    </p>
                    <p className="text-[11px] text-slate-500">{r.unitLabel}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => adjustReagent(r.id, -step)}
                      className="w-7 h-7 rounded border border-slate-700 bg-[#070B19] text-slate-300 hover:text-white cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-14 text-center font-mono tabular-nums text-cyan-300">
                      {vol.toFixed(1)} µL
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustReagent(r.id, step)}
                      className="w-7 h-7 rounded border border-slate-700 bg-[#070B19] text-slate-300 hover:text-white cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReagent(r.id, r.defaultVolumeUl)}
                      className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${
                        vol > 0
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 text-slate-300'
                      }`}
                    >
                      {vol > 0 ? 'Clear' : 'Add'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <label className="block space-y-1.5">
            <div className="flex justify-between font-mono tabular-nums">
              <span className="text-slate-300">Final Mg²⁺ concentration</span>
              <span className="text-cyan-300">{protocol.mgCl2Mm.toFixed(1)} mM</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={5.0}
              step={0.5}
              value={protocol.mgCl2Mm}
              onChange={(e) => {
                const v = Number(e.target.value);
                setProtocol((p) => ({ ...p, mgCl2Mm: v }));
                pushLog('parameter', `Mg²⁺ set to ${v.toFixed(1)} mM`);
              }}
              className="w-full accent-cyan-400"
            />
          </label>
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={protocol.reusedTip}
                onChange={(e) => {
                  setProtocol((p) => ({ ...p, reusedTip: e.target.checked }));
                  pushLog('reagent', e.target.checked ? 'Marked pipette tip reused' : 'Replaced with fresh filter tip');
                }}
                className="mt-0.5 accent-rose-400"
              />
              <span className="text-slate-300">Reused pipette tip (models carry-over contamination)</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={protocol.contaminatedSample}
                onChange={(e) => {
                  setProtocol((p) => ({ ...p, contaminatedSample: e.target.checked }));
                  pushLog('reagent', e.target.checked ? 'Flagged sample cross-contamination' : 'Cleared contamination flag');
                }}
                className="mt-0.5 accent-rose-400"
              />
              <span className="text-slate-300">Workbench cross-contamination flag</span>
            </label>
          </div>
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'protocol'}
        onClose={() => setDrawer('none')}
        title="Thermal Cycler Protocol"
        subtitle="Adjust temperatures, hold times, step order, and cycles"
        widthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          {[
            { label: 'Initial Denaturation', tempKey: 'initialDenatureTemp' as const, secKey: 'initialDenatureSec' as const, minT: 85, maxT: 100, minS: 30, maxS: 300, color: 'accent-rose-400' },
            { label: 'Denaturation', tempKey: 'denatureTemp' as const, secKey: 'denatureSec' as const, minT: 80, maxT: 102, minS: 10, maxS: 60, color: 'accent-rose-400' },
            { label: 'Annealing', tempKey: 'annealTemp' as const, secKey: 'annealSec' as const, minT: 40, maxT: 78, minS: 10, maxS: 60, color: 'accent-cyan-400' },
            { label: 'Extension', tempKey: 'extendTemp' as const, secKey: 'extendSec' as const, minT: 58, maxT: 80, minS: 10, maxS: 120, color: 'accent-emerald-400' },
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
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setProtocol((p) => ({ ...p, [row.tempKey]: v }));
                  }}
                  className={`w-full ${row.color}`}
                />
                <input
                  type="range"
                  min={row.minS}
                  max={row.maxS}
                  step={5}
                  value={protocol[row.secKey]}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setProtocol((p) => ({ ...p, [row.secKey]: v }));
                  }}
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
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
            <span className="text-slate-400">Step order:</span>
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
          <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
            <p className="text-slate-400">Temperature-vs-Time Waveform</p>
            <svg viewBox="0 0 540 132" className="w-full rounded-lg border border-slate-800 bg-[#070B19]">
              <line x1="36" y1="122" x2="520" y2="122" stroke="#1E293B" />
              <polyline
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.2"
                points={liveTempSeries
                  .map((p) => `${(36 + (p.timeSec / maxTime) * 484).toFixed(1)},${tempToChartY(p.temp).toFixed(1)}`)
                  .join(' ')}
              />
              <line x1={36 + clock.progress * 484} y1="14" x2={36 + clock.progress * 484} y2="122" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="3 3" />
            </svg>
          </div>
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'results'}
        onClose={() => setDrawer('none')}
        title="Agarose Gel & Experiment Report"
        subtitle={simResult.primerTmSummary}
        widthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <svg viewBox="0 0 420 226" className="w-full rounded-lg border border-indigo-950 bg-[#050816]">
            <rect x="44" y="16" width="356" height="186" rx="6" fill="#0F172A" stroke="#312E81" strokeWidth="1.5" />
            {[86, 174, 262, 348].map((cx) => (
              <rect key={cx} x={cx - 22} y="22" width="44" height="6" rx="2" fill="#020617" stroke="#475569" strokeWidth="1" />
            ))}
            <text x="86" y="216" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">Ladder</text>
            <text x="174" y="216" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">Pos Ctrl</text>
            <text x="262" y="216" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">NTC</text>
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
          <p className="text-slate-300 leading-relaxed">{simResult.gelInterpretation}</p>

          <div className="rounded-lg border border-slate-800 bg-[#070B19] p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              {simResult.status === 'Nominal' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertTriangle className={`w-4 h-4 ${simResult.status === 'Fault' ? 'text-rose-400' : 'text-amber-400'}`} />
              )}
              <span>{simResult.status} Outcome · Est. Ct {simResult.ctEstimate ?? '—'}</span>
            </div>
            <p className="text-slate-400 font-mono">
              Expected {simResult.expectedBp || 'Blank'} bp · Observed{' '}
              {simResult.sampleBands.length ? simResult.sampleBands.map((b) => `${b.bp}`).join(', ') + ' bp' : 'No bands'}
            </p>
          </div>

          {evaluation && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-2">
              <p className="font-semibold text-emerald-200">
                Evaluation: {evaluation.score}/100 ({evaluation.passed ? 'Passed' : 'Needs revision'})
              </p>
              <p className="text-slate-200">{evaluation.feedback}</p>
            </div>
          )}

          {simResult.faults.length > 0 && (
            <ul className="space-y-2">
              {simResult.faults.map((f) => (
                <li key={f.id} className="rounded-lg bg-[#070B19] border border-slate-800 p-3 space-y-0.5">
                  <p className={f.severity === 'error' ? 'text-rose-300 font-semibold' : 'text-amber-300 font-semibold'}>
                    {activeChallenge.isTroubleshooting ? 'Observed symptom' : f.title}
                  </p>
                  <p className="text-slate-300">{f.symptom}</p>
                  {!activeChallenge.isTroubleshooting && <p className="text-slate-400">{f.cause}</p>}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={handleEvaluate}
            className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold cursor-pointer"
          >
            Run Evaluation & Save Report
          </button>
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'task'}
        onClose={() => setDrawer('none')}
        title="Task, Materials & Hints"
        subtitle={activeChallenge.title}
        widthClass="max-w-lg"
      >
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
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'log'}
        onClose={() => setDrawer('none')}
        title="Experiment Event Log"
        subtitle="Chronological actions, parameter edits, and faults"
      >
        <div className="space-y-2 text-xs">
          {eventLog.length === 0 ? (
            <p className="text-slate-400">No events recorded yet.</p>
          ) : (
            eventLog.map((ev) => (
              <div key={ev.id} className="rounded-lg border border-slate-800 bg-[#070B19] p-2.5 space-y-0.5">
                <div className="flex justify-between font-mono text-[10px] text-slate-500">
                  <span>{ev.kind}</span>
                  <span>t={ev.atSimTime.toFixed(1)}s · {ev.wallTime}</span>
                </div>
                <p className="text-slate-200">{ev.message}</p>
              </div>
            ))
          )}
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'sessions'}
        onClose={() => setDrawer('none')}
        title="Saved PCR Sessions"
        subtitle="Save and reopen your experiment state anytime"
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-2">
            <label htmlFor="pcr-session-name" className="text-slate-300 font-medium block">
              Save current experiment
            </label>
            <div className="flex gap-2">
              <input
                id="pcr-session-name"
                type="text"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder={`${activeChallenge.title}`}
                className="flex-1 rounded-lg border border-slate-700 bg-[#070B19] px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={handleSaveCurrentSession}
                disabled={!onSaveSession}
                className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
            {sessionSavedMsg && <p className="text-emerald-300">{sessionSavedMsg}</p>}
          </div>

          <div className="border-t border-slate-800 pt-3 space-y-2">
            <p className="text-slate-400 font-medium">Saved Sessions ({pcrSessions.length})</p>
            {pcrSessions.length === 0 ? (
              <p className="text-slate-500 leading-relaxed">
                No saved PCR sessions yet. Save your current mix and thermal profile to resume later.
              </p>
            ) : (
              pcrSessions.map((s) => (
                <div key={s.id} className="rounded-lg border border-slate-800 bg-[#070B19] p-3 space-y-2">
                  <div>
                    <p className="font-medium text-white">{s.title}</p>
                    <p className="text-[11px] text-slate-400 font-mono">{s.summary}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleLoadSession(s)}
                      className="text-cyan-300 hover:underline font-medium cursor-pointer"
                    >
                      Reopen session
                    </button>
                    {onDeleteSession && (
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        className="text-slate-500 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'info'}
        onClose={() => setDrawer('none')}
        title="PCR Model Scope & Limitations"
      >
        <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <p>
            This virtual PCR laboratory models deterministic educational reaction rules: reagent
            presence, primer Tm matching against annealing temperature, extension time versus
            amplicon length, Mg²⁺ sensitivity, tip-reuse carry-over, and simplified exponential
            amplification with Ct and 4-lane agarose gel estimates.
          </p>
          <p className="text-amber-200">
            <strong>Limitations:</strong> It does not compute thermodynamic secondary structures,
            full enzymatic kinetics, or laboratory-validated diagnostic results, and does not
            replace wet-lab biosafety training.
          </p>
        </div>
      </ContextualDrawer>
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
