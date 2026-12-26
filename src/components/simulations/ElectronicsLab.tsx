import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ClipboardList,
  Cpu,
  Gauge,
  HelpCircle,
  Info,
  Layers,
  MessageSquare,
  Power,
  RotateCw,
  Save,
  Trash2,
  Wrench,
} from 'lucide-react';
import { ContextualDrawer } from '../LayeredUI';
import { ChallengePanel } from '../../simulation/ChallengePanel';
import { getChallengesForLab } from '../../simulation/challenges';
import {
  analyzeCircuit,
  BREADBOARD_COLS,
  BREADBOARD_ROWS,
  CIRCUIT_TOOLS,
  evaluateElectronicsChallenge,
  getBreadboardNode,
  getNodeLabel,
  TOOL_MAP,
  type CircuitPart,
  type CircuitPartKind,
} from '../../simulation/electronicsEngine';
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

export interface ElectronicsOutcomePayload {
  summary: string;
  status: 'Nominal' | 'Suboptimal' | 'Fault';
  metricsSummary: string;
  runRecord?: Omit<SimulationRunRecord, 'id' | 'timestamp'>;
}

interface ElectronicsLabProps {
  initialChallengeId?: string;
  initialSession?: SimulationSessionRecord | null;
  savedSessions?: SimulationSessionRecord[];
  onSaveSession?: (session: SimulationSessionRecord) => void;
  onDeleteSession?: (id: string) => void;
  onCompleteCircuit?: (outcome: ElectronicsOutcomePayload) => void;
  onAskTutorWithContext?: (snapshot: SimulationContextSnapshot) => void;
}

type MeterMode = 'V' | 'mA' | 'ohm' | 'cont';
type ElecDrawerId =
  | 'none'
  | 'components'
  | 'meter'
  | 'parts'
  | 'task'
  | 'log'
  | 'sessions'
  | 'info';

const ELEC_CHALLENGES = getChallengesForLab('electronics');
const ROW_LABELS = ['+5V', 'GND', 'R1', 'R2', 'R3', 'R4'];

function getStartingParts(challengeId: string): { parts: CircuitPart[]; esp32High: boolean } {
  if (challengeId === 'elec-push-button') {
    return {
      parts: [
        { id: 'sup-b', kind: 'supply5v', rowA: 0, colA: 0, rowB: 1, colB: 0 },
        { id: 'btn-b', kind: 'button', rowA: 0, colA: 2, rowB: 2, colB: 2, pressed: false },
        { id: 'r-b', kind: 'resistor220', rowA: 3, colA: 2, rowB: 3, colB: 5 },
        { id: 'led-b', kind: 'ledRed', rowA: 2, colA: 5, rowB: 4, colB: 5, reversed: false },
        { id: 'w-b', kind: 'wire', rowA: 5, colA: 5, rowB: 1, colB: 5 },
      ],
      esp32High: false,
    };
  }
  if (challengeId === 'elec-ldr-sensor') {
    return {
      parts: [
        { id: 'sup-l', kind: 'supply5v', rowA: 0, colA: 0, rowB: 1, colB: 0 },
        { id: 'ldr-l', kind: 'ldr', rowA: 0, colA: 3, rowB: 2, colB: 3 },
        { id: 'led-l', kind: 'ledRed', rowA: 3, colA: 3, rowB: 4, colB: 3, reversed: false },
        { id: 'w-l', kind: 'wire', rowA: 5, colA: 3, rowB: 1, colB: 3 },
      ],
      esp32High: false,
    };
  }
  if (challengeId === 'elec-fault-troubleshoot') {
    return {
      parts: [
        { id: 'sup-f', kind: 'supply5v', rowA: 0, colA: 0, rowB: 1, colB: 0 },
        { id: 'r-f', kind: 'resistor220', rowA: 0, colA: 3, rowB: 2, colB: 3 },
        { id: 'led-f', kind: 'ledRed', rowA: 3, colA: 3, rowB: 4, colB: 3, reversed: true },
        { id: 'w-f', kind: 'wire', rowA: 5, colA: 3, rowB: 1, colB: 3 },
      ],
      esp32High: false,
    };
  }
  if (challengeId === 'elec-voltage-divider') {
    return {
      parts: [
        { id: 'sup-vd', kind: 'supply5v', rowA: 0, colA: 0, rowB: 1, colB: 0 },
        { id: 'r1-vd', kind: 'resistor10k', rowA: 0, colA: 4, rowB: 2, colB: 4 },
        { id: 'r2-vd', kind: 'resistor10k', rowA: 3, colA: 4, rowB: 1, colB: 4 },
      ],
      esp32High: false,
    };
  }
  if (challengeId === 'elec-esp32-gpio') {
    return {
      parts: [
        { id: 'esp-1', kind: 'esp32', rowA: 0, colA: 0, rowB: 1, colB: 0 },
        { id: 'r-e', kind: 'resistor220', rowA: 0, colA: 4, rowB: 2, colB: 4 },
        { id: 'led-e', kind: 'ledGreen', rowA: 3, colA: 4, rowB: 4, colB: 4, reversed: false },
        { id: 'w-e', kind: 'wire', rowA: 5, colA: 4, rowB: 1, colB: 4 },
      ],
      esp32High: false,
    };
  }
  return {
    parts: [{ id: 'sup-init', kind: 'supply5v', rowA: 0, colA: 0, rowB: 1, colB: 0 }],
    esp32High: false,
  };
}

function holeCoord(row: number, col: number) {
  const x = 76 + col * 52;
  const y =
    row === 0 ? 36 : row === 1 ? 66 : row === 2 ? 112 : row === 3 ? 144 : row === 4 ? 198 : 230;
  return { x, y };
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

export const ElectronicsLab: React.FC<ElectronicsLabProps> = ({
  initialChallengeId,
  initialSession,
  savedSessions = [],
  onSaveSession,
  onDeleteSession,
  onCompleteCircuit,
  onAskTutorWithContext,
}) => {
  const startChallengeId = initialSession?.challengeId || initialChallengeId;
  const initialChallenge =
    (startChallengeId && ELEC_CHALLENGES.find((c) => c.id === startChallengeId)) ||
    ELEC_CHALLENGES[0];

  const [activeChallenge, setActiveChallenge] = useState<SimulationChallenge>(initialChallenge);
  const [parts, setParts] = useState<CircuitPart[]>(() => {
    const snap = initialSession?.stateSnapshot as { parts?: CircuitPart[] } | undefined;
    return snap?.parts ? [...snap.parts] : getStartingParts(initialChallenge.id).parts;
  });
  const [selectedTool, setSelectedTool] = useState<CircuitPartKind>('resistor220');
  const [reverseMode, setReverseMode] = useState(false);
  const [firstPin, setFirstPin] = useState<{ row: number; col: number } | null>(null);
  const [hoverPin, setHoverPin] = useState<{ row: number; col: number } | null>(null);
  const [powerOn, setPowerOn] = useState<boolean>(() => {
    const snap = initialSession?.stateSnapshot as { powerOn?: boolean } | undefined;
    return typeof snap?.powerOn === 'boolean' ? snap.powerOn : true;
  });
  const [esp32GpioHigh, setEsp32GpioHigh] = useState<boolean>(() => {
    const snap = initialSession?.stateSnapshot as { esp32GpioHigh?: boolean } | undefined;
    return typeof snap?.esp32GpioHigh === 'boolean'
      ? snap.esp32GpioHigh
      : getStartingParts(initialChallenge.id).esp32High;
  });
  const [ambientLight, setAmbientLight] = useState<number>(() => {
    const snap = initialSession?.stateSnapshot as { ambientLight?: number } | undefined;
    return typeof snap?.ambientLight === 'number' ? snap.ambientLight : 75;
  });
  const [meterMode, setMeterMode] = useState<MeterMode>('V');
  const [probeRed, setProbeRed] = useState(() =>
    initialChallenge.id === 'elec-voltage-divider' ? 'TOP_C5' : 'RAIL_POS'
  );
  const [probeBlack, setProbeBlack] = useState('RAIL_NEG');
  const [flowMode, setFlowMode] = useState<'conventional' | 'electron'>('conventional');
  const [selectedDiagnosisId, setSelectedDiagnosisId] = useState('');
  const [evaluation, setEvaluation] = useState<SimulationEvaluation | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    initialSession?.elapsedSeconds || 0
  );
  const [eventLog, setEventLog] = useState<SimulationEventEntry[]>(() =>
    initialSession?.eventLog?.length
      ? initialSession.eventLog
      : [makeEvent(0, 'session', `Loaded scenario: ${initialChallenge.title}`)]
  );
  const [drawer, setDrawer] = useState<ElecDrawerId>('none');
  const [sessionName, setSessionName] = useState('');
  const [sessionSavedMsg, setSessionSavedMsg] = useState<string | null>(null);
  const prevFaultRef = useRef<string>('');

  const simClock = useSimulationClock({
    duration: 10,
    initialSpeed: 1,
    stepSize: 0.6,
    loop: true,
  });

  useEffect(() => {
    if (simClock.status !== 'running') return;
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [simClock.status]);

  const analysis = useMemo(
    () =>
      analyzeCircuit(parts, {
        powerOn,
        esp32GpioHigh,
        ambientLight,
        probeRed,
        probeBlack,
      }),
    [parts, powerOn, esp32GpioHigh, ambientLight, probeRed, probeBlack]
  );

  useEffect(() => {
    const key = analysis.faults.map((f) => f.id).join('|');
    if (key && key !== prevFaultRef.current) {
      setEventLog((prev) =>
        [makeEvent(simClock.simTime, 'fault', `Fault: ${analysis.faults[0].title}`), ...prev].slice(0, 80)
      );
    }
    prevFaultRef.current = key;
  }, [analysis.faults, simClock.simTime]);

  const pushLog = (kind: SimulationEventEntry['kind'], message: string) => {
    setEventLog((prev) => [makeEvent(simClock.simTime, kind, message), ...prev].slice(0, 80));
  };

  const handleSelectChallenge = (challenge: SimulationChallenge) => {
    const init = getStartingParts(challenge.id);
    setActiveChallenge(challenge);
    setParts(init.parts);
    setEsp32GpioHigh(init.esp32High);
    setFirstPin(null);
    setPowerOn(true);
    setAmbientLight(75);
    setProbeRed(challenge.id === 'elec-voltage-divider' ? 'TOP_C5' : 'RAIL_POS');
    setProbeBlack('RAIL_NEG');
    setEvaluation(null);
    setSelectedDiagnosisId('');
    setElapsedSeconds(0);
    setEventLog([makeEvent(0, 'session', `Switched scenario: ${challenge.title}`)]);
    setDrawer('none');
    simClock.start();
  };

  const handleReset = () => {
    const init = getStartingParts(activeChallenge.id);
    simClock.reset();
    setParts(init.parts);
    setEsp32GpioHigh(init.esp32High);
    setFirstPin(null);
    setPowerOn(true);
    setAmbientLight(75);
    setEvaluation(null);
    setSelectedDiagnosisId('');
    setElapsedSeconds(0);
    pushLog('control', 'Reset breadboard to starting circuit');
  };

  const uniqueNodes = useMemo(() => {
    const set = new Set<string>(['RAIL_POS', 'RAIL_NEG']);
    parts.forEach((p) => {
      set.add(getBreadboardNode(p.rowA, p.colA));
      set.add(getBreadboardNode(p.rowB, p.colB));
    });
    return Array.from(set);
  }, [parts]);

  const hoverNode = hoverPin ? getBreadboardNode(hoverPin.row, hoverPin.col) : null;

  const handleHoleClick = (row: number, col: number) => {
    if (!firstPin) {
      setFirstPin({ row, col });
      return;
    }
    if (firstPin.row === row && firstPin.col === col) {
      setFirstPin(null);
      return;
    }

    const newPart: CircuitPart = {
      id: `${selectedTool}-${Date.now()}`,
      kind: selectedTool,
      rowA: firstPin.row,
      colA: firstPin.col,
      rowB: row,
      colB: col,
      reversed: selectedTool === 'ledRed' || selectedTool === 'ledGreen' ? reverseMode : false,
      pressed: false,
      potPct: 25,
    };
    setParts((prev) => [...prev, newPart]);
    setFirstPin(null);
    setEvaluation(null);
    pushLog(
      'component',
      `Placed ${TOOL_MAP.get(selectedTool)?.shortLabel || selectedTool} (${ROW_LABELS[firstPin.row]}C${firstPin.col + 1}→${ROW_LABELS[row]}C${col + 1})`
    );
  };

  const toggleButtonPress = (id: string) => {
    const target = parts.find((p) => p.id === id);
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, pressed: !p.pressed } : p)));
    setEvaluation(null);
    pushLog('component', `${target?.pressed ? 'Released' : 'Pressed'} push button`);
  };

  const flipPartPolarity = (id: string) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, reversed: !p.reversed } : p)));
    setEvaluation(null);
    pushLog('component', 'Flipped LED polarity');
  };

  const updatePot = (id: string, potPct: number) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, potPct } : p)));
  };

  const handleSaveCurrentSession = () => {
    if (!onSaveSession) return;
    const now = new Date().toISOString();
    const session: SimulationSessionRecord = {
      id: `elec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      labId: 'electronics',
      title: sessionName.trim() || `${activeChallenge.title} — ${analysis.currentMa} mA`,
      challengeId: activeChallenge.id,
      status: simClock.status === 'running' ? 'paused' : simClock.status,
      simTime: Number(simClock.simTime.toFixed(2)),
      elapsedSeconds,
      summary: `${parts.length} parts · ${analysis.sourceV.toFixed(1)} V · ${analysis.currentMa} mA · ${analysis.status}`,
      stateSnapshot: { parts, powerOn, esp32GpioHigh, ambientLight },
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
    const snap = s.stateSnapshot as {
      parts?: CircuitPart[];
      powerOn?: boolean;
      esp32GpioHigh?: boolean;
      ambientLight?: number;
    } | undefined;
    const challenge = ELEC_CHALLENGES.find((c) => c.id === s.challengeId) || ELEC_CHALLENGES[0];
    setActiveChallenge(challenge);
    if (snap?.parts) setParts([...snap.parts]);
    if (typeof snap?.powerOn === 'boolean') setPowerOn(snap.powerOn);
    if (typeof snap?.esp32GpioHigh === 'boolean') setEsp32GpioHigh(snap.esp32GpioHigh);
    if (typeof snap?.ambientLight === 'number') setAmbientLight(snap.ambientLight);
    setElapsedSeconds(s.elapsedSeconds || 0);
    setEvaluation(null);
    setEventLog([
      makeEvent(s.simTime || 0, 'session', `Reopened session "${s.title}"`),
      ...(s.eventLog || []).slice(0, 50),
    ]);
    setDrawer('none');
  };

  const handleEvaluate = () => {
    const ev = evaluateElectronicsChallenge(
      activeChallenge.id,
      activeChallenge.title,
      activeChallenge.difficulty,
      analysis,
      parts,
      selectedDiagnosisId || undefined,
      activeChallenge.correctDiagnosisId
    );
    setEvaluation(ev);
    pushLog('evaluation', `Evaluated: ${ev.status} (${ev.score}/100)`);
    onCompleteCircuit?.({
      summary: ev.summary,
      status: ev.status === 'Completed' ? 'Nominal' : ev.status,
      metricsSummary: ev.metricsSummary,
      runRecord: {
        labId: 'electronics',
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
    setDrawer('task');
  };

  const handleAskTutor = () => {
    if (!onAskTutorWithContext) return;
    const partList = parts
      .map((p) => {
        const meta = TOOL_MAP.get(p.kind);
        return `${meta?.shortLabel || p.kind} (${ROW_LABELS[p.rowA]}C${p.colA + 1}→${ROW_LABELS[p.rowB]}C${p.colB + 1}${p.reversed ? ', REVERSED' : ''}${p.kind === 'button' ? (p.pressed ? ', PRESSED' : ', OPEN') : ''})`;
      })
      .join('; ');

    onAskTutorWithContext({
      labId: 'electronics',
      labName: 'Electronics Breadboard Workshop',
      challengeTitle: activeChallenge.title,
      stage: 'Circuit Assembly & Measurement',
      parametersSummary: `Power=${powerOn ? 'ON' : 'OFF'} | Source=${analysis.sourceV.toFixed(1)} V | ESP32 GPIO2=${esp32GpioHigh ? 'HIGH 3.3V' : 'LOW 0V'} | Ambient Light=${ambientLight}% | Meter=${meterMode} (${getNodeLabel(probeRed)} vs ${getNodeLabel(probeBlack)})`,
      componentsSummary: partList || 'Empty breadboard',
      errorsDetected: analysis.faults.map((f) => `${f.title}: ${f.symptom}`),
      resultsSummary: `Status=${analysis.status} | Loop R=${analysis.loopOhms} Ω | Current=${analysis.currentMa} mA | Power=${analysis.powerMw} mW | Lit LEDs=${analysis.litLedIds.length}`,
    });
  };

  const activeToolMeta = TOOL_MAP.get(selectedTool)!;
  const hasEsp32 = parts.some((p) => p.kind === 'esp32');
  const hasLdr = parts.some((p) => p.kind === 'ldr');
  const potPart = parts.find((p) => p.kind === 'potentiometer');
  const elecSessions = savedSessions.filter((s) => s.labId === 'electronics');

  const meterDisplayValue =
    meterMode === 'V'
      ? `${analysis.multimeter.voltageV.toFixed(2)} V`
      : meterMode === 'mA'
        ? `${analysis.multimeter.currentMa.toFixed(1)} mA`
        : meterMode === 'ohm'
          ? analysis.multimeter.resistanceOhms !== null
            ? `${analysis.multimeter.resistanceOhms} Ω`
            : 'OL (open)'
          : analysis.multimeter.continuity
            ? 'BEEP (closed)'
            : 'OPEN';

  const toolButtons: Array<{
    id: ElecDrawerId;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: string;
  }> = [
    { id: 'components', label: 'Components', icon: Wrench, badge: activeToolMeta.shortLabel },
    { id: 'meter', label: 'Multimeter', icon: Gauge, badge: meterDisplayValue },
    { id: 'parts', label: 'Parts & Faults', icon: Layers, badge: `${parts.length}` },
    { id: 'task', label: 'Task & Hints', icon: HelpCircle },
    { id: 'log', label: 'Event Log', icon: ClipboardList, badge: `${eventLog.length}` },
    { id: 'sessions', label: 'Sessions', icon: Bookmark, badge: elecSessions.length ? `${elecSessions.length}` : undefined },
    { id: 'info', label: 'Model Limits', icon: Info },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Layer 1 Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="elec-scenario-select" className="text-xs text-slate-400 shrink-0">
            Scenario
          </label>
          <select
            id="elec-scenario-select"
            value={activeChallenge.id}
            onChange={(e) => {
              const found = ELEC_CHALLENGES.find((c) => c.id === e.target.value);
              if (found) handleSelectChallenge(found);
            }}
            className="rounded-lg border border-slate-700 bg-[#0C1224] px-3 py-1.5 text-xs text-white max-w-xs"
          >
            {ELEC_CHALLENGES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.difficulty} · {c.title}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-400">
            Tool: <strong className="text-cyan-300">{activeToolMeta.label}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPowerOn((v) => !v);
              pushLog('control', `Power supply turned ${powerOn ? 'OFF' : 'ON'}`);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              powerOn
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 text-slate-400'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {powerOn ? 'Power On' : 'Power Off'}
          </button>
          <button
            type="button"
            onClick={handleEvaluate}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Evaluate
          </button>
        </div>
      </div>

      {/* Layer 1 CENTERPIECE: Breadboard + Live Measurements + Essential Transport */}
      <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
            <span className="text-amber-300 text-sm font-semibold">{analysis.sourceV.toFixed(1)} V</span>
            <span className="text-cyan-300 font-semibold">{analysis.currentMa} mA</span>
            <span className="text-slate-300">{analysis.loopOhms} Ω</span>
            <span className="text-slate-300">{analysis.powerMw} mW</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFlowMode(flowMode === 'conventional' ? 'electron' : 'conventional')}
              className="text-[11px] text-slate-400 hover:text-cyan-300 cursor-pointer"
            >
              Flow: {flowMode === 'conventional' ? 'Conventional (+→−)' : 'Electron (−→+)'}
            </button>
          </div>
        </div>

        {/* Interactive Breadboard SVG */}
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 704 268"
            className="w-full min-w-[600px] rounded-lg bg-[#070B19] border border-slate-800 cursor-crosshair"
          >
            <rect x="20" y="12" width="664" height="244" rx="10" fill="#0F172A" stroke="#1E293B" strokeWidth="2" />
            <line x1="60" y1="36" x2="660" y2="36" stroke="#7F1D1D" strokeWidth="14" strokeLinecap="round" opacity="0.65" />
            <line x1="60" y1="66" x2="660" y2="66" stroke="#1E3A8A" strokeWidth="14" strokeLinecap="round" opacity="0.65" />
            <rect x="20" y="162" width="664" height="18" fill="#070B19" />
            <text x="352" y="175" textAnchor="middle" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              CENTER ISOLATION GAP (R1–R2 vertical · R3–R4 vertical)
            </text>

            {Array.from({ length: BREADBOARD_COLS }, (_, col) => {
              const x = 76 + col * 52;
              const topActive = hoverNode === `TOP_C${col + 1}`;
              const botActive = hoverNode === `BOT_C${col + 1}`;
              return (
                <g key={col}>
                  <line x1={x} y1="100" x2={x} y2="156" stroke={topActive ? '#0E7490' : '#1E293B'} strokeWidth="10" strokeLinecap="round" />
                  <line x1={x} y1="186" x2={x} y2="242" stroke={botActive ? '#0E7490' : '#1E293B'} strokeWidth="10" strokeLinecap="round" />
                  <text x={x} y="92" textAnchor="middle" fill="#64748B" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                    C{col + 1}
                  </text>
                </g>
              );
            })}

            {ROW_LABELS.map((lbl, r) => (
              <text
                key={lbl}
                x="44"
                y={holeCoord(r, 0).y + 3}
                textAnchor="end"
                fill={r === 0 ? '#FCA5A5' : r === 1 ? '#93C5FD' : '#64748B'}
                fontSize="8.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                {lbl}
              </text>
            ))}

            {parts.map((part) => {
              const a = holeCoord(part.rowA, part.colA);
              const b = holeCoord(part.rowB, part.colB);
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const meta = TOOL_MAP.get(part.kind)!;
              const isConducting = analysis.activeEdges.includes(part.id);
              const isLedLit = analysis.litLedIds.includes(part.id);

              return (
                <g key={part.id}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={isConducting ? '#22D3EE' : meta.color}
                    strokeWidth={isConducting ? 5 : 4}
                    strokeLinecap="round"
                    opacity={part.kind === 'button' && !part.pressed ? 0.55 : 1}
                  />
                  {isConducting && powerOn && analysis.currentMa > 0 && simClock.status !== 'idle' && (
                    <>
                      {[0, 0.33, 0.66].map((offset) => {
                        const rate = Math.min(2.6, Math.max(0.25, analysis.currentMa / 10));
                        const rawPhase = ((simClock.simTime * rate) / 2.2 + offset) % 1;
                        const t = flowMode === 'conventional' ? rawPhase : 1 - rawPhase;
                        return (
                          <circle
                            key={offset}
                            cx={a.x + (b.x - a.x) * t}
                            cy={a.y + (b.y - a.y) * t}
                            r="3.2"
                            fill={flowMode === 'conventional' ? '#67E8F9' : '#FBBF24'}
                          />
                        );
                      })}
                    </>
                  )}
                  {(part.kind === 'ledRed' || part.kind === 'ledGreen') && (
                    <circle
                      cx={mx}
                      cy={my}
                      r={isLedLit ? 14 : 9}
                      fill={isLedLit ? (part.kind === 'ledGreen' ? '#22C55E' : '#F43F5E') : '#1E293B'}
                      opacity={isLedLit ? Math.max(0.35, analysis.ledBrightnessPct / 100) : 0.9}
                      stroke={part.kind === 'ledGreen' ? '#86EFAC' : '#FDA4AF'}
                      strokeWidth="2"
                    />
                  )}
                  {part.kind === 'button' && (
                    <g
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleButtonPress(part.id);
                      }}
                      className="cursor-pointer"
                    >
                      <rect x={mx - 14} y={my - 10} width="28" height="20" rx="4" fill={part.pressed ? '#059669' : '#334155'} stroke="#E2E8F0" strokeWidth="1.5" />
                      <circle cx={mx} cy={my} r="4.5" fill={part.pressed ? '#A7F3D0' : '#94A3B8'} />
                    </g>
                  )}
                  <rect x={mx - 24} y={my - 26} width="48" height="13" rx="3" fill="#020617" opacity="0.92" />
                  <text x={mx} y={my - 16.5} textAnchor="middle" fill={part.reversed ? '#FB7185' : meta.color} fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                    {part.reversed ? 'REV!' : part.kind === 'button' ? (part.pressed ? 'CLOSED' : 'PRESS') : meta.shortLabel}
                  </text>
                </g>
              );
            })}

            {Array.from({ length: BREADBOARD_ROWS }, (_, row) =>
              Array.from({ length: BREADBOARD_COLS }, (_, col) => {
                const { x, y } = holeCoord(row, col);
                const selected = firstPin?.row === row && firstPin?.col === col;
                const sameBus = hoverNode === getBreadboardNode(row, col);
                return (
                  <circle
                    key={`${row}-${col}`}
                    cx={x}
                    cy={y}
                    r={selected ? 7.5 : sameBus ? 6 : 4.8}
                    fill={selected ? '#22D3EE' : sameBus ? '#0891B2' : '#020617'}
                    stroke={selected ? '#FFFFFF' : sameBus ? '#67E8F9' : '#64748B'}
                    strokeWidth="1.5"
                    onMouseEnter={() => setHoverPin({ row, col })}
                    onMouseLeave={() => setHoverPin(null)}
                    onClick={() => handleHoleClick(row, col)}
                    className="cursor-pointer"
                  />
                );
              })
            )}
          </svg>
        </div>

        {/* Contextual live status + pin hover line */}
        <div
          className={`rounded-lg border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
            analysis.status === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
              : analysis.status === 'error'
                ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {analysis.status === 'ok' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            )}
            {activeChallenge.isTroubleshooting && analysis.status === 'error'
              ? "Let's identify what went wrong — open Multimeter or Parts & Faults to inspect."
              : analysis.message}
          </span>
          <span className="font-mono text-[11px] opacity-80">
            {hoverPin
              ? `${ROW_LABELS[hoverPin.row]}·C${hoverPin.col + 1} (${getNodeLabel(hoverNode!)})`
              : firstPin
                ? `Select second hole from ${ROW_LABELS[firstPin.row]}·C${firstPin.col + 1}`
                : 'Click two holes to place selected component'}
          </span>
        </div>

        {/* Conditional interactive part controls ONLY when placed */}
        {(hasEsp32 || hasLdr || potPart) && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-1">
            {hasEsp32 && (
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="text-sky-200 inline-flex items-center gap-1.5 font-medium">
                  <Cpu className="w-3.5 h-3.5" /> GPIO2: {esp32GpioHigh ? 'HIGH 3.3V' : 'LOW 0V'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEsp32GpioHigh((v) => !v);
                    pushLog('parameter', `ESP32 GPIO2 set to ${esp32GpioHigh ? 'LOW' : 'HIGH'}`);
                  }}
                  className="px-2.5 py-1 rounded bg-sky-400 text-slate-950 font-semibold cursor-pointer"
                >
                  Toggle
                </button>
              </div>
            )}
            {hasLdr && (
              <label className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 space-y-1">
                <div className="flex justify-between font-mono text-emerald-200">
                  <span className="font-sans">LDR Light</span>
                  <span>{ambientLight}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={ambientLight}
                  onChange={(e) => setAmbientLight(Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            )}
            {potPart && (
              <label className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 space-y-1">
                <div className="flex justify-between font-mono text-violet-200">
                  <span className="font-sans">10 kΩ Pot</span>
                  <span>{potPart.potPct ?? 25}%</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={potPart.potPct ?? 25}
                  onChange={(e) => updatePot(potPart.id, Number(e.target.value))}
                  className="w-full accent-violet-400"
                />
              </label>
            )}
          </div>
        )}

        <SimulationTransportBar
          status={simClock.status}
          progress={simClock.progress}
          timeLabel={`${analysis.currentMa} mA · ${analysis.loopOhms} Ω`}
          stageLabel={`Active time ${elapsedSeconds}s · ${analysis.status === 'ok' ? 'Closed DC loop' : 'Open or faulted loop'}`}
          speed={simClock.speed}
          stepLabel="Step"
          onStart={() => {
            pushLog('control', 'Started charge-flow simulation');
            simClock.start();
          }}
          onPause={() => {
            pushLog('control', 'Paused simulation');
            simClock.pause();
          }}
          onResume={() => {
            pushLog('control', 'Resumed simulation');
            simClock.resume();
          }}
          onStop={() => {
            pushLog('control', 'Stopped simulation');
            simClock.stop();
          }}
          onReset={handleReset}
          onStep={() => simClock.step(0.6)}
          onSpeedChange={(sp) => {
            simClock.setSpeed(sp);
            pushLog('control', `Set speed to ${sp}×`);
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

      {/* CONTEXTUAL DRAWERS */}
      <ContextualDrawer
        open={drawer === 'components'}
        onClose={() => setDrawer('none')}
        title="Component Toolbox"
        subtitle="Select a part, then click two holes on the breadboard"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2">
            {CIRCUIT_TOOLS.map((tool) => {
              const active = selectedTool === tool.kind;
              return (
                <button
                  key={tool.kind}
                  type="button"
                  onClick={() => {
                    setSelectedTool(tool.kind);
                    setFirstPin(null);
                  }}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/12 text-white'
                      : 'border-slate-800 bg-[#070B19] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <p className="font-medium">{tool.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{tool.desc}</p>
                </button>
              );
            })}
          </div>
          {(selectedTool === 'ledRed' || selectedTool === 'ledGreen') && (
            <label className="flex items-center gap-2 cursor-pointer text-slate-300 pt-2 border-t border-slate-800">
              <input
                type="checkbox"
                checked={reverseMode}
                onChange={(e) => setReverseMode(e.target.checked)}
                className="accent-rose-400"
              />
              Insert LED reversed (cathode toward positive)
            </label>
          )}
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'meter'}
        onClose={() => setDrawer('none')}
        title="Virtual Digital Multimeter"
        subtitle="Measure voltage, current, resistance, or continuity"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-center gap-1.5">
            {(['V', 'mA', 'ohm', 'cont'] as MeterMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMeterMode(m)}
                className={`flex-1 py-2 rounded-lg border font-mono cursor-pointer ${
                  meterMode === m
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                    : 'border-slate-800 text-slate-400'
                }`}
              >
                {m === 'ohm' ? 'Ω' : m === 'cont' ? 'Cont' : m}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-[#050816] border border-slate-800 p-4 font-mono tabular-nums flex items-center justify-between">
            <span className="text-2xl font-bold text-amber-300">{meterDisplayValue}</span>
            <span className="text-[11px] text-slate-400 text-right">
              P = {analysis.powerMw} mW
              <br />
              Vf = {analysis.ledDropV.toFixed(1)} V
            </span>
          </div>
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-rose-300">Red probe (+)</span>
              <select
                value={probeRed}
                onChange={(e) => setProbeRed(e.target.value)}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-200 font-mono"
              >
                {uniqueNodes.map((n) => (
                  <option key={n} value={n}>{getNodeLabel(n)}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-slate-400">Black probe (−)</span>
              <select
                value={probeBlack}
                onChange={(e) => setProbeBlack(e.target.value)}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-slate-200 font-mono"
              >
                {uniqueNodes.map((n) => (
                  <option key={n} value={n}>{getNodeLabel(n)}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'parts'}
        onClose={() => setDrawer('none')}
        title="Placed Parts & Faults"
        subtitle={`${parts.length} components on breadboard`}
      >
        <div className="space-y-4 text-xs">
          {analysis.faults.length > 0 && (
            <div className="space-y-2">
              <p className="text-rose-300 font-semibold">Detected Faults</p>
              {analysis.faults.map((f) => (
                <div key={f.id} className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 space-y-0.5">
                  <p className="font-medium text-rose-200">
                    {activeChallenge.isTroubleshooting ? 'Observed symptom' : f.title}
                  </p>
                  <p className="text-slate-200">{f.symptom}</p>
                </div>
              ))}
            </div>
          )}
          <div className="divide-y divide-slate-800/80 border-t border-slate-800/80">
            {parts.map((part) => {
              const meta = TOOL_MAP.get(part.kind)!;
              return (
                <div key={part.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-200 font-mono text-[11px]">
                    {meta.label}
                    {part.reversed ? ' (REV)' : ''} · {ROW_LABELS[part.rowA]}C{part.colA + 1}→
                    {ROW_LABELS[part.rowB]}C{part.colB + 1}
                  </span>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {(part.kind === 'ledRed' || part.kind === 'ledGreen') && (
                      <button
                        type="button"
                        onClick={() => flipPartPolarity(part.id)}
                        className="text-cyan-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" /> Flip
                      </button>
                    )}
                    {part.kind === 'button' && (
                      <button
                        type="button"
                        onClick={() => toggleButtonPress(part.id)}
                        className="text-emerald-300 hover:underline cursor-pointer"
                      >
                        {part.pressed ? 'Release' : 'Press'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setParts((prev) => prev.filter((p) => p.id !== part.id));
                        pushLog('component', `Removed ${meta.shortLabel}`);
                      }}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      aria-label={`Remove ${meta.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'task'}
        onClose={() => setDrawer('none')}
        title="Task, Hints & Evaluation"
        subtitle={activeChallenge.title}
        widthClass="max-w-lg"
      >
        <ChallengePanel
          challenges={ELEC_CHALLENGES}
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
        title="Circuit Event Log"
        subtitle="Chronological actions and fault detections"
      >
        <div className="space-y-2 text-xs">
          {eventLog.map((ev) => (
            <div key={ev.id} className="rounded-lg border border-slate-800 bg-[#070B19] p-2.5 space-y-0.5">
              <div className="flex justify-between font-mono text-[10px] text-slate-500">
                <span>{ev.kind}</span>
                <span>t={ev.atSimTime.toFixed(1)}s · {ev.wallTime}</span>
              </div>
              <p className="text-slate-200">{ev.message}</p>
            </div>
          ))}
        </div>
      </ContextualDrawer>

      <ContextualDrawer
        open={drawer === 'sessions'}
        onClose={() => setDrawer('none')}
        title="Saved Circuit Sessions"
        subtitle="Save and reopen breadboard layouts anytime"
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-2">
            <label htmlFor="elec-session-name" className="text-slate-300 font-medium block">
              Save current circuit
            </label>
            <div className="flex gap-2">
              <input
                id="elec-session-name"
                type="text"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder={activeChallenge.title}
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
            <p className="text-slate-400 font-medium">Saved Sessions ({elecSessions.length})</p>
            {elecSessions.length === 0 ? (
              <p className="text-slate-500">No saved circuits yet.</p>
            ) : (
              elecSessions.map((s) => (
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
                      Reopen circuit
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
        title="Supported Components & Model Limits"
      >
        <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <p>
            <strong>Supported components:</strong> 5 V DC supply, ESP32 GPIO2 (3.3 V logic), jumper
            wires, resistors (220 Ω, 1 kΩ, 10 kΩ), red/green LEDs (with polarity check), tactile
            push button, LDR photoresistor, 10 kΩ potentiometer, and capacitor RC estimate.
          </p>
          <p className="text-amber-200">
            <strong>Solver limitations:</strong> Uses a simplified DC Ohm&apos;s-law and node-graph
            continuity solver suited for series loops and basic voltage-divider teaching. It does
            not perform general parallel-mesh SPICE solving, AC frequency response, or transient
            capacitor waveform integration.
          </p>
        </div>
      </ContextualDrawer>
    </div>
  );
};
