import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gauge,
  Power,
  RotateCw,
  Trash2,
} from 'lucide-react';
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
  SimulationRunRecord,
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
  onCompleteCircuit?: (outcome: ElectronicsOutcomePayload) => void;
  onAskTutorWithContext?: (snapshot: SimulationContextSnapshot) => void;
}

type MeterMode = 'V' | 'mA' | 'ohm' | 'cont';

const ELEC_CHALLENGES = getChallengesForLab('electronics');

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
  // elec-led-basic starts with supply connected on rails so learner wires LED + resistor
  return {
    parts: [{ id: 'sup-init', kind: 'supply5v', rowA: 0, colA: 0, rowB: 1, colB: 0 }],
    esp32High: false,
  };
}

const ROW_LABELS = ['+5V', 'GND', 'R1', 'R2', 'R3', 'R4'];

function holeCoord(row: number, col: number) {
  const x = 76 + col * 52;
  const y =
    row === 0
      ? 36
      : row === 1
        ? 66
        : row === 2
          ? 112
          : row === 3
            ? 144
            : row === 4
              ? 198
              : 230;
  return { x, y };
}

export const ElectronicsLab: React.FC<ElectronicsLabProps> = ({
  initialChallengeId,
  onCompleteCircuit,
  onAskTutorWithContext,
}) => {
  const initialChallenge =
    (initialChallengeId && ELEC_CHALLENGES.find((c) => c.id === initialChallengeId)) ||
    ELEC_CHALLENGES[0];
  const [activeChallenge, setActiveChallenge] = useState<SimulationChallenge>(initialChallenge);
  const [parts, setParts] = useState<CircuitPart[]>(() => getStartingParts(initialChallenge.id).parts);
  const [selectedTool, setSelectedTool] = useState<CircuitPartKind>('resistor220');
  const [reverseMode, setReverseMode] = useState(false);
  const [firstPin, setFirstPin] = useState<{ row: number; col: number } | null>(null);
  const [hoverPin, setHoverPin] = useState<{ row: number; col: number } | null>(null);
  const [powerOn, setPowerOn] = useState(true);
  const [esp32GpioHigh, setEsp32GpioHigh] = useState(false);
  const [ambientLight, setAmbientLight] = useState(75);
  const [meterMode, setMeterMode] = useState<MeterMode>('V');
  const [probeRed, setProbeRed] = useState(() =>
    initialChallenge.id === 'elec-voltage-divider' ? 'TOP_C5' : 'RAIL_POS'
  );
  const [probeBlack, setProbeBlack] = useState('RAIL_NEG');
  const [flowMode, setFlowMode] = useState<'conventional' | 'electron'>('conventional');
  const [selectedDiagnosisId, setSelectedDiagnosisId] = useState('');
  const [evaluation, setEvaluation] = useState<SimulationEvaluation | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const simClock = useSimulationClock({
    duration: 10,
    initialSpeed: 1,
    stepSize: 0.6,
    loop: true,
  });

  useEffect(() => {
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleSelectChallenge = (challenge: SimulationChallenge) => {
    const init = getStartingParts(challenge.id);
    setActiveChallenge(challenge);
    setParts(init.parts);
    setEsp32GpioHigh(init.esp32High);
    setFirstPin(null);
    setPowerOn(true);
    setProbeRed(challenge.id === 'elec-voltage-divider' ? 'TOP_C5' : 'RAIL_POS');
    setProbeBlack('RAIL_NEG');
    setEvaluation(null);
    setSelectedDiagnosisId('');
    setElapsedSeconds(0);
    simClock.start();
  };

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
  };

  const toggleButtonPress = (id: string) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, pressed: !p.pressed } : p)));
    setEvaluation(null);
  };

  const flipPartPolarity = (id: string) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, reversed: !p.reversed } : p)));
    setEvaluation(null);
  };

  const updatePot = (id: string, potPct: number) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, potPct } : p)));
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
      parametersSummary: `Power=${powerOn ? 'ON' : 'OFF'} | Source=${analysis.sourceV.toFixed(1)} V (${analysis.sourceType}) | ESP32 GPIO2=${esp32GpioHigh ? 'HIGH 3.3V' : 'LOW 0V'} | Ambient Light=${ambientLight}% | Multimeter=${meterMode} (${getNodeLabel(probeRed)} vs ${getNodeLabel(probeBlack)})`,
      componentsSummary: partList || 'Empty breadboard',
      errorsDetected: analysis.faults.map((f) => `${f.title}: ${f.symptom}`),
      resultsSummary: `Status=${analysis.status} | Loop R=${analysis.loopOhms} Ω | Current=${analysis.currentMa} mA | Power=${analysis.powerMw} mW | LED Vf=${analysis.ledDropV} V | Lit LEDs=${analysis.litLedIds.length}`,
    });
  };

  const activeToolMeta = TOOL_MAP.get(selectedTool)!;
  const hasEsp32 = parts.some((p) => p.kind === 'esp32');
  const hasLdr = parts.some((p) => p.kind === 'ldr');
  const potPart = parts.find((p) => p.kind === 'potentiometer');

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

  return (
    <div className="space-y-5">
      {/* Honest Model Scope */}
      <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-100 leading-relaxed">
        <strong>DC educational circuit solver:</strong> Uses Ohm&apos;s law and node-graph continuity for
        resistors, LEDs, switches, LDR/potentiometer sensors, RC time-constant estimates, and ESP32
        GPIO2 (3.3 V) digital logic. Does not run AC/SPICE transient simulation.
      </div>

      {/* Reusable Challenge Panel */}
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

      {/* Continuous Circuit Transport Bar */}
      <SimulationTransportBar
        status={simClock.status}
        progress={simClock.progress}
        timeLabel={`${analysis.sourceV.toFixed(1)} V · ${analysis.currentMa} mA · ${analysis.loopOhms} Ω`}
        stageLabel={
          analysis.shortCircuit
            ? 'SHORT CIRCUIT FAULT — remove bypass wire!'
            : analysis.missingResistor
              ? 'OVER-CURRENT FAULT — add series resistor!'
              : analysis.status === 'ok'
                ? `Active current flow (${flowMode === 'conventional' ? '+ → − conventional' : '− → + electrons'})`
                : 'Open or unpowered loop — no charge flow'
        }
        speed={simClock.speed}
        stepLabel="Step Frame"
        onStart={simClock.start}
        onPause={simClock.pause}
        onResume={simClock.resume}
        onStop={simClock.stop}
        onReset={() => {
          simClock.reset();
          setPowerOn(true);
        }}
        onStep={() => simClock.step(0.6)}
        onSpeedChange={simClock.setSpeed}
      />

      {/* Top Controls + Virtual Multimeter */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-white">Component Toolbox</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPowerOn((v) => !v)}
                className={`px-3 py-1 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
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
                className="px-3.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Evaluate Circuit
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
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
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'border-cyan-400 bg-slate-800 text-white'
                      : 'border-slate-800 bg-[#070B19] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tool.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/70 text-xs">
            <p className="text-slate-300">
              <strong className="text-white">{activeToolMeta.label}:</strong> {activeToolMeta.desc}{' '}
              <span className="text-cyan-300">
                {firstPin
                  ? `Now click second hole (from ${ROW_LABELS[firstPin.row]}·C${firstPin.col + 1}).`
                  : 'Click two holes to place.'}
              </span>
            </p>
            {(selectedTool === 'ledRed' || selectedTool === 'ledGreen') && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={reverseMode}
                  onChange={(e) => setReverseMode(e.target.checked)}
                  className="accent-rose-400"
                />
                <span>Insert reversed</span>
              </label>
            )}
          </div>
        </div>

        {/* Virtual Digital Multimeter */}
        <div className="lg:col-span-4 rounded-xl border border-amber-500/30 bg-[#0C1224] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-amber-200 inline-flex items-center gap-1.5">
              <Gauge className="w-4 h-4" /> Virtual Multimeter
            </span>
            <div className="flex items-center gap-1">
              {(['V', 'mA', 'ohm', 'cont'] as MeterMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMeterMode(m)}
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer ${
                    meterMode === m
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : 'border-slate-700 text-slate-400'
                  }`}
                >
                  {m === 'ohm' ? 'Ω' : m === 'cont' ? ')))' : m}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#050816] border border-slate-800 px-3 py-2.5 flex items-center justify-between font-mono tabular-nums">
            <span className="text-xl font-bold text-amber-300">{meterDisplayValue}</span>
            <span className="text-[10px] text-slate-400 text-right">
              P = {analysis.powerMw} mW
              <br />
              Vf = {analysis.ledDropV.toFixed(1)} V
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <label className="space-y-1">
              <span className="text-rose-300">Red probe (+)</span>
              <select
                value={probeRed}
                onChange={(e) => setProbeRed(e.target.value)}
                className="w-full rounded bg-[#070B19] border border-slate-700 px-2 py-1 text-slate-200 font-mono"
              >
                {uniqueNodes.map((n) => (
                  <option key={n} value={n}>{getNodeLabel(n)}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Black probe (−)</span>
              <select
                value={probeBlack}
                onChange={(e) => setProbeBlack(e.target.value)}
                className="w-full rounded bg-[#070B19] border border-slate-700 px-2 py-1 text-slate-200 font-mono"
              >
                {uniqueNodes.map((n) => (
                  <option key={n} value={n}>{getNodeLabel(n)}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Live Interactive Controls for ESP32 / LDR / Potentiometer */}
      {(hasEsp32 || hasLdr || potPart) && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {hasEsp32 && (
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-3 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sky-200 font-semibold inline-flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" /> ESP32 GPIO2
                </p>
                <p className="text-[11px] font-mono text-slate-300 tabular-nums">
                  {esp32GpioHigh ? 'HIGH (3.3 V)' : 'LOW (0.0 V)'}
                  {analysis.esp32AdcVoltage !== null ? ` · ADC≈${analysis.esp32AdcVoltage} V` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEsp32GpioHigh((v) => !v)}
                className={`px-3 py-1.5 rounded-md border font-semibold cursor-pointer ${
                  esp32GpioHigh
                    ? 'border-sky-300 bg-sky-400 text-slate-950'
                    : 'border-slate-600 bg-[#070B19] text-slate-200'
                }`}
              >
                {esp32GpioHigh ? 'Set LOW' : 'Set HIGH'}
              </button>
            </div>
          )}

          {hasLdr && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 space-y-1.5">
              <div className="flex justify-between font-mono tabular-nums text-emerald-200">
                <span className="font-sans font-semibold">LDR Ambient Light</span>
                <span>{ambientLight}% ({Math.round(220 + (100 - ambientLight) * 18)} Ω)</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={ambientLight}
                onChange={(e) => setAmbientLight(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>
          )}

          {potPart && (
            <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-4 py-3 space-y-1.5">
              <div className="flex justify-between font-mono tabular-nums text-violet-200">
                <span className="font-sans font-semibold">10 kΩ Potentiometer</span>
                <span>{potPart.potPct ?? 25}% ({Math.round(((potPart.potPct ?? 25) / 100) * 10000)} Ω)</span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={potPart.potPct ?? 25}
                onChange={(e) => updatePot(potPart.id, Number(e.target.value))}
                className="w-full accent-violet-400"
              />
            </div>
          )}
        </div>
      )}

      {/* Breadboard SVG + Node Highlighting */}
      <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-4 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-400 tabular-nums">
          <span>
            {hoverPin
              ? `Hole: ${ROW_LABELS[hoverPin.row]}·C${hoverPin.col + 1} · Bus: ${getNodeLabel(hoverNode!)}${analysis.nodeVoltages[hoverNode!] !== undefined ? ` · V=${analysis.nodeVoltages[hoverNode!].toFixed(2)}V` : ''}`
              : 'Hover any hole to highlight its bus & voltage'}
          </span>

          <div className="flex items-center gap-2 font-sans">
            <span className="text-slate-500">Flow view:</span>
            <button
              type="button"
              onClick={() => setFlowMode('conventional')}
              className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                flowMode === 'conventional'
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              Conventional (+→−)
            </button>
            <button
              type="button"
              onClick={() => setFlowMode('electron')}
              className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                flowMode === 'electron'
                  ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              Electron (−→+)
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 704 268"
          className="w-full min-w-[600px] rounded-lg bg-[#070B19] border border-slate-800 cursor-crosshair"
        >
          {/* Board body */}
          <rect x="20" y="12" width="664" height="244" rx="10" fill="#0F172A" stroke="#1E293B" strokeWidth="2" />

          {/* Power Rails */}
          <line x1="60" y1="36" x2="660" y2="36" stroke="#7F1D1D" strokeWidth="14" strokeLinecap="round" opacity="0.65" />
          <line x1="60" y1="66" x2="660" y2="66" stroke="#1E3A8A" strokeWidth="14" strokeLinecap="round" opacity="0.65" />

          {/* Center isolation gap */}
          <rect x="20" y="162" width="664" height="18" fill="#070B19" />
          <text x="352" y="175" textAnchor="middle" fill="#475569" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            CENTER ISOLATION GAP (R1–R2 connected vertically · R3–R4 connected vertically)
          </text>

          {/* Column buses */}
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

          {/* Row labels */}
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

          {/* Placed Components */}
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

                {/* Animated current-flow charge carriers driven by simulation clock */}
                {isConducting && powerOn && analysis.currentMa > 0 && simClock.status !== 'idle' && (
                  <>
                    {[0, 0.33, 0.66].map((offset) => {
                      const rate = Math.min(2.6, Math.max(0.25, analysis.currentMa / 10));
                      const rawPhase = ((simClock.simTime * rate) / 2.2 + offset) % 1;
                      const t = flowMode === 'conventional' ? rawPhase : 1 - rawPhase;
                      const cx = a.x + (b.x - a.x) * t;
                      const cy = a.y + (b.y - a.y) * t;
                      return (
                        <circle
                          key={offset}
                          cx={cx}
                          cy={cy}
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
                    fill={
                      isLedLit
                        ? part.kind === 'ledGreen'
                          ? '#22C55E'
                          : '#F43F5E'
                        : '#1E293B'
                    }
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
                    <rect
                      x={mx - 14}
                      y={my - 10}
                      width="28"
                      height="20"
                      rx="4"
                      fill={part.pressed ? '#059669' : '#334155'}
                      stroke="#E2E8F0"
                      strokeWidth="1.5"
                    />
                    <circle cx={mx} cy={my} r="4.5" fill={part.pressed ? '#A7F3D0' : '#94A3B8'} />
                  </g>
                )}

                <rect x={mx - 24} y={my - 26} width="48" height="13" rx="3" fill="#020617" opacity="0.92" />
                <text
                  x={mx}
                  y={my - 16.5}
                  textAnchor="middle"
                  fill={part.reversed ? '#FB7185' : meta.color}
                  fontSize="7.5"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {part.reversed ? 'REV!' : part.kind === 'button' ? (part.pressed ? 'CLOSED' : 'PRESS') : meta.shortLabel}
                </text>
              </g>
            );
          })}

          {/* Clickable Holes */}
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

        {/* Live Status Banner */}
        <div
          className={`rounded-lg border px-4 py-3 text-xs flex items-start gap-2.5 leading-relaxed ${
            analysis.status === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : analysis.status === 'error'
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
          }`}
        >
          {analysis.status === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>
            {activeChallenge.isTroubleshooting && analysis.status === 'error'
              ? 'Fault detected: LED shows no light and unexpected electrical reading. Inspect the multimeter and component list below.'
              : analysis.message}
          </span>
        </div>

        {/* Placed Parts Table with Flip / Press / Remove */}
        {parts.length > 0 && (
          <div className="divide-y divide-slate-800/80 border-t border-slate-800/80 text-xs">
            {parts.map((part) => {
              const meta = TOOL_MAP.get(part.kind)!;
              return (
                <div key={part.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-200 font-mono tabular-nums">
                    {meta.label}
                    {part.reversed ? ' (reversed polarity)' : ''} ·{' '}
                    {ROW_LABELS[part.rowA]}C{part.colA + 1} → {ROW_LABELS[part.rowB]}C{part.colB + 1}
                  </span>

                  <div className="flex items-center gap-3">
                    {(part.kind === 'ledRed' || part.kind === 'ledGreen') && (
                      <button
                        type="button"
                        onClick={() => flipPartPolarity(part.id)}
                        className="text-cyan-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" /> Flip polarity
                      </button>
                    )}
                    {part.kind === 'button' && (
                      <button
                        type="button"
                        onClick={() => toggleButtonPress(part.id)}
                        className="text-emerald-300 hover:underline cursor-pointer"
                      >
                        {part.pressed ? 'Release button' : 'Press button'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setParts((prev) => prev.filter((p) => p.id !== part.id))}
                      className="text-slate-500 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
