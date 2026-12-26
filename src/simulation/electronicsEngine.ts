import type { SimulationEvaluation, SimulationFault } from './types';

export type CircuitPartKind =
  | 'supply5v'
  | 'esp32'
  | 'resistor220'
  | 'resistor330'
  | 'resistor1k'
  | 'resistor10k'
  | 'ledRed'
  | 'ledGreen'
  | 'capacitor'
  | 'button'
  | 'potentiometer'
  | 'ldr'
  | 'wire';

export interface CircuitPart {
  id: string;
  kind: CircuitPartKind;
  rowA: number; // 0=rail+, 1=rail-, 2=R1, 3=R2, 4=R3, 5=R4
  colA: number; // 0..11
  rowB: number;
  colB: number;
  reversed?: boolean;
  pressed?: boolean; // for push button
  potPct?: number; // 0..100 for potentiometer
  label?: string;
}

export interface CircuitToolMeta {
  kind: CircuitPartKind;
  label: string;
  shortLabel: string;
  color: string;
  ohms?: number;
  vf?: number;
  maxMa?: number;
  category: 'power' | 'passive' | 'output' | 'input' | 'mcu';
  desc: string;
}

export const BREADBOARD_COLS = 12;
export const BREADBOARD_ROWS = 6; // 0=+5V rail, 1=GND rail, 2=R1, 3=R2, 4=R3, 5=R4

export const CIRCUIT_TOOLS: CircuitToolMeta[] = [
  { kind: 'supply5v', label: '5 V DC Supply', shortLabel: '5V', color: '#A78BFA', category: 'power', desc: 'Pin A is (+5 V), Pin B is (GND).' },
  { kind: 'esp32', label: 'ESP32 GPIO2 Out', shortLabel: 'ESP32', color: '#38BDF8', category: 'mcu', desc: '3.3 V logic pin (A=GPIO2, B=GND).' },
  { kind: 'resistor220', label: '220 Ω Resistor', shortLabel: '220Ω', color: '#FBBF24', ohms: 220, category: 'passive', desc: 'Standard LED current limiter.' },
  { kind: 'resistor330', label: '330 Ω Resistor', shortLabel: '330Ω', color: '#F59E0B', ohms: 330, category: 'passive', desc: 'Safe gentler LED limiter.' },
  { kind: 'resistor1k', label: '1 kΩ Resistor', shortLabel: '1kΩ', color: '#D97706', ohms: 1000, category: 'passive', desc: 'Low-current indicator / divider leg.' },
  { kind: 'resistor10k', label: '10 kΩ Resistor', shortLabel: '10kΩ', color: '#B45309', ohms: 10000, category: 'passive', desc: 'Pull-down / LDR divider resistor.' },
  { kind: 'ledRed', label: 'Red LED (2.0 V)', shortLabel: 'R-LED', color: '#FB7185', vf: 2.0, maxMa: 25, category: 'output', desc: 'Anode (A) → Cathode (B). Needs resistor.' },
  { kind: 'ledGreen', label: 'Green LED (2.2 V)', shortLabel: 'G-LED', color: '#4ADE80', vf: 2.2, maxMa: 25, category: 'output', desc: 'Anode (A) → Cathode (B). Needs resistor.' },
  { kind: 'capacitor', label: '100 µF Capacitor', shortLabel: '100µF', color: '#60A5FA', category: 'passive', desc: 'Decoupling / RC smoothing across rails.' },
  { kind: 'button', label: 'Push Button', shortLabel: 'BTN', color: '#E2E8F0', category: 'input', desc: 'Click placed button to press/release.' },
  { kind: 'potentiometer', label: '10 kΩ Potentiometer', shortLabel: 'POT', color: '#C084FC', category: 'input', desc: 'Adjustable series resistance (0–10 kΩ).' },
  { kind: 'ldr', label: 'LDR Light Sensor', shortLabel: 'LDR', color: '#34D399', category: 'input', desc: 'Varies ~220 Ω (bright) to ~2 kΩ (dark).' },
  { kind: 'wire', label: 'Jumper Wire', shortLabel: 'WIRE', color: '#22D3EE', category: 'passive', desc: 'Connects any two breadboard holes.' },
];

export const TOOL_MAP = new Map<CircuitPartKind, CircuitToolMeta>(
  CIRCUIT_TOOLS.map((t) => [t.kind, t])
);

/**
 * True breadboard electrical bus mapping:
 * - Row 0: continuous top +5V power rail
 * - Row 1: continuous top GND power rail
 * - Rows 2 & 3 (R1, R2): vertically linked per column above isolation gap
 * - Rows 4 & 5 (R3, R4): vertically linked per column below isolation gap
 */
export function getBreadboardNode(row: number, col: number): string {
  if (row === 0) return 'RAIL_POS';
  if (row === 1) return 'RAIL_NEG';
  if (row === 2 || row === 3) return `TOP_C${col + 1}`;
  return `BOT_C${col + 1}`;
}

export function getNodeLabel(nodeId: string): string {
  if (nodeId === 'RAIL_POS') return '+ Rail';
  if (nodeId === 'RAIL_NEG') return '− GND Rail';
  return nodeId.replace('TOP_', 'Upper ').replace('BOT_', 'Lower ');
}

export interface MultimeterReading {
  nodeRed: string;
  nodeBlack: string;
  voltageV: number;
  currentMa: number;
  resistanceOhms: number | null;
  continuity: boolean;
}

export interface CircuitAnalysis {
  status: 'off' | 'ok' | 'warn' | 'error';
  sourceType: 'supply5v' | 'esp32' | 'none';
  sourceV: number;
  litLedIds: string[];
  ledBrightnessPct: number;
  ledDropV: number;
  loopOhms: number;
  currentMa: number;
  powerMw: number;
  shortCircuit: boolean;
  openCircuit: boolean;
  reversedLed: boolean;
  missingResistor: boolean;
  hasButtonInLoop: boolean;
  hasSensorInLoop: boolean;
  hasCapacitor: boolean;
  esp32AdcVoltage: number | null;
  rcTimeConstantMs: number | null;
  faults: SimulationFault[];
  message: string;
  nodeVoltages: Record<string, number>;
  activeEdges: string[];
  multimeter: MultimeterReading;
  continuityCheck: boolean;
  totalParts: number;
}

export function getPartResistance(part: CircuitPart, ambientLight: number): number | null {
  switch (part.kind) {
    case 'wire':
      return 0;
    case 'resistor220':
      return 220;
    case 'resistor330':
      return 330;
    case 'resistor1k':
      return 1000;
    case 'resistor10k':
      return 10000;
    case 'ldr':
      return Math.round(220 + (100 - ambientLight) * 18);
    case 'potentiometer': {
      const pct = part.potPct ?? 25;
      return Math.round((pct / 100) * 10000);
    }
    case 'button':
      return part.pressed ? 0 : null; // open when not pressed
    case 'capacitor':
      return null; // blocks steady-state DC
    default:
      return null;
  }
}

export interface AnalyzeOptions {
  powerOn: boolean;
  esp32GpioHigh: boolean;
  ambientLight: number;
  probeRed?: string;
  probeBlack?: string;
}

/**
 * Deterministic DC educational circuit solver using Ohm's Law (I = (Vs - Vf) / R)
 * over the breadboard node graph. Does not claim full AC/SPICE matrix solving.
 */
export function analyzeCircuit(parts: CircuitPart[], opts: AnalyzeOptions): CircuitAnalysis {
  const { powerOn, esp32GpioHigh, ambientLight } = opts;
  const faults: SimulationFault[] = [];

  const supply5v = parts.find((p) => p.kind === 'supply5v');
  const esp32 = parts.find((p) => p.kind === 'esp32');
  const leds = parts.filter((p) => p.kind === 'ledRed' || p.kind === 'ledGreen');
  const capacitor = parts.find((p) => p.kind === 'capacitor');

  const sourcePart = supply5v || esp32 || null;
  const sourceType: 'supply5v' | 'esp32' | 'none' = supply5v
    ? 'supply5v'
    : esp32
      ? 'esp32'
      : 'none';
  const sourceV =
    !powerOn || !sourcePart
      ? 0
      : sourceType === 'esp32'
        ? esp32GpioHigh
          ? 3.3
          : 0
        : 5.0;

  const startNode = sourcePart ? getBreadboardNode(sourcePart.rowA, sourcePart.colA) : 'RAIL_POS';
  const goalNode = sourcePart ? getBreadboardNode(sourcePart.rowB, sourcePart.colB) : 'RAIL_NEG';
  const nodeRed = opts.probeRed || startNode;
  const nodeBlack = opts.probeBlack || goalNode;

  const nodeVoltages: Record<string, number> = {};
  if (sourcePart && sourceV > 0) {
    nodeVoltages[startNode] = sourceV;
    nodeVoltages[goalNode] = 0;
  }

  // Build adjacency graph for conductive parts
  interface Edge {
    to: string;
    part: CircuitPart;
    ohms: number;
    isLed: boolean;
    vf: number;
  }
  const adj = new Map<string, Edge[]>();
  const pushEdge = (from: string, edge: Edge) => {
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from)!.push(edge);
  };

  for (const part of parts) {
    if (part.kind === 'supply5v' || part.kind === 'esp32') continue;
    const a = getBreadboardNode(part.rowA, part.colA);
    const b = getBreadboardNode(part.rowB, part.colB);
    if (part.kind === 'ledRed' || part.kind === 'ledGreen') {
      const vf = part.kind === 'ledGreen' ? 2.2 : 2.0;
      if (!part.reversed) {
        pushEdge(a, { to: b, part, ohms: 0, isLed: true, vf });
      } else {
        pushEdge(b, { to: a, part, ohms: 0, isLed: true, vf });
      }
      continue;
    }
    const r = getPartResistance(part, ambientLight);
    if (r === null) continue; // open switch or DC-blocking capacitor
    pushEdge(a, { to: b, part, ohms: r, isLed: false, vf: 0 });
    pushEdge(b, { to: a, part, ohms: r, isLed: false, vf: 0 });
  }

  const baseMultimeter = (
    voltageV: number,
    currentMa: number,
    resistanceOhms: number | null,
    continuity: boolean
  ): MultimeterReading => ({
    nodeRed,
    nodeBlack,
    voltageV: Number(voltageV.toFixed(2)),
    currentMa: Number(currentMa.toFixed(1)),
    resistanceOhms,
    continuity,
  });

  // Check if probe nodes have conductive continuity (ignoring LEDs)
  const checkContinuity = (nA: string, nB: string): { connected: boolean; minOhms: number | null } => {
    if (nA === nB) return { connected: true, minOhms: 0 };
    const seen = new Set<string>();
    const q: Array<{ n: string; r: number }> = [{ n: nA, r: 0 }];
    let best: number | null = null;
    while (q.length > 0) {
      const cur = q.shift()!;
      if (cur.n === nB) {
        if (best === null || cur.r < best) best = cur.r;
        continue;
      }
      if (seen.has(cur.n)) continue;
      seen.add(cur.n);
      for (const e of adj.get(cur.n) || []) {
        if (e.isLed) continue;
        q.push({ n: e.to, r: cur.r + e.ohms });
      }
    }
    return { connected: best !== null, minOhms: best };
  };

  const probeCont = checkContinuity(nodeRed, nodeBlack);

  if (!sourcePart) {
    faults.push({
      id: 'no-supply',
      code: 'ELEC_NO_SOURCE',
      severity: 'warning',
      title: 'No power source on breadboard',
      symptom: 'All voltages read 0.0 V.',
      cause: 'Neither a 5 V DC Supply nor an ESP32 pin is placed.',
      hint: 'Place a 5 V DC Supply between the + Rail and − GND Rail.',
    });
    return {
      status: 'warn',
      sourceType: 'none',
      sourceV: 0,
      litLedIds: [],
      ledBrightnessPct: 0,
      ledDropV: 0,
      loopOhms: 0,
      currentMa: 0,
      powerMw: 0,
      shortCircuit: false,
      openCircuit: true,
      reversedLed: false,
      missingResistor: false,
      hasButtonInLoop: false,
      hasSensorInLoop: false,
      hasCapacitor: Boolean(capacitor),
      esp32AdcVoltage: null,
      rcTimeConstantMs: null,
      faults,
      message: 'Place a 5 V DC Supply or ESP32 module to power the breadboard.',
      nodeVoltages,
      activeEdges: [],
      multimeter: baseMultimeter(0, 0, probeCont.minOhms, probeCont.connected),
      continuityCheck: probeCont.connected,
      totalParts: parts.length,
    };
  }

  if (!powerOn || (sourceType === 'esp32' && !esp32GpioHigh)) {
    return {
      status: 'off',
      sourceType,
      sourceV: 0,
      litLedIds: [],
      ledBrightnessPct: 0,
      ledDropV: 0,
      loopOhms: 0,
      currentMa: 0,
      powerMw: 0,
      shortCircuit: false,
      openCircuit: false,
      reversedLed: false,
      missingResistor: false,
      hasButtonInLoop: parts.some((p) => p.kind === 'button'),
      hasSensorInLoop: parts.some((p) => p.kind === 'ldr' || p.kind === 'potentiometer'),
      hasCapacitor: Boolean(capacitor),
      esp32AdcVoltage: sourceType === 'esp32' ? 0 : null,
      rcTimeConstantMs: null,
      faults,
      message:
        sourceType === 'esp32' && powerOn
          ? 'ESP32 GPIO2 is LOW (0.0 V). Toggle GPIO2 HIGH to output 3.3 V.'
          : 'Power supply is OFF. Enable power to energize the circuit.',
      nodeVoltages,
      activeEdges: [],
      multimeter: baseMultimeter(0, 0, probeCont.minOhms, probeCont.connected),
      continuityCheck: probeCont.connected,
      totalParts: parts.length,
    };
  }

  // Detect pure short circuit (zero-ohm path from source+ to source-)
  const directZeroCheck = checkContinuity(startNode, goalNode);
  if (directZeroCheck.connected && directZeroCheck.minOhms === 0) {
    faults.push({
      id: 'short-circuit',
      code: 'ELEC_SHORT',
      severity: 'error',
      title: 'Direct short circuit detected!',
      symptom: 'Supply voltage collapses, excessive current spikes, and components overheat.',
      cause: 'A 0 Ω jumper wire or closed switch directly bridges (+) to (−) GND.',
      hint: 'Trace any jumper wire directly connecting the + Rail and − GND Rail.',
    });
    return {
      status: 'error',
      sourceType,
      sourceV,
      litLedIds: [],
      ledBrightnessPct: 0,
      ledDropV: 0,
      loopOhms: 0,
      currentMa: 500,
      powerMw: Number((sourceV * 500).toFixed(1)),
      shortCircuit: true,
      openCircuit: false,
      reversedLed: false,
      missingResistor: false,
      hasButtonInLoop: false,
      hasSensorInLoop: false,
      hasCapacitor: Boolean(capacitor),
      esp32AdcVoltage: sourceType === 'esp32' ? 0 : null,
      rcTimeConstantMs: null,
      faults,
      message: 'SHORT CIRCUIT: A direct wire connects (+) to (−). Remove the bypass immediately!',
      nodeVoltages: { [startNode]: 0, [goalNode]: 0 },
      activeEdges: [],
      multimeter: baseMultimeter(0, 500, 0, true),
      continuityCheck: true,
      totalParts: parts.length,
    };
  }

  // Find shortest conductive loop from startNode to goalNode (prioritizing LED loops if present)
  interface PathState {
    node: string;
    resistance: number;
    vfSum: number;
    sawLedIds: string[];
    visitedParts: string[];
    pathNodes: string[];
    hasButton: boolean;
    hasSensor: boolean;
  }

  const queue: PathState[] = [
    {
      node: startNode,
      resistance: 0,
      vfSum: 0,
      sawLedIds: [],
      visitedParts: [],
      pathNodes: [startNode],
      hasButton: false,
      hasSensor: false,
    },
  ];
  const seen = new Set<string>();
  let bestLedPath: PathState | null = null;
  let bestResistivePath: PathState | null = null;

  while (queue.length > 0 && seen.size < 400) {
    const cur = queue.shift()!;
    const stateKey = `${cur.node}|${cur.sawLedIds.join(',')}|${cur.resistance > 0}`;
    if (seen.has(stateKey)) continue;
    seen.add(stateKey);

    if (cur.node === goalNode && cur.visitedParts.length > 0) {
      if (cur.sawLedIds.length > 0) {
        if (!bestLedPath || cur.resistance < bestLedPath.resistance || (bestLedPath.resistance === 0 && cur.resistance > 0)) {
          bestLedPath = cur;
        }
      } else if (!bestResistivePath) {
        bestResistivePath = cur;
      }
      continue;
    }

    for (const edge of adj.get(cur.node) || []) {
      if (cur.visitedParts.includes(edge.part.id)) continue;
      queue.push({
        node: edge.to,
        resistance: cur.resistance + edge.ohms,
        vfSum: cur.vfSum + edge.vf,
        sawLedIds: edge.isLed ? [...cur.sawLedIds, edge.part.id] : cur.sawLedIds,
        visitedParts: [...cur.visitedParts, edge.part.id],
        pathNodes: [...cur.pathNodes, edge.to],
        hasButton: cur.hasButton || edge.part.kind === 'button',
        hasSensor: cur.hasSensor || edge.part.kind === 'ldr' || edge.part.kind === 'potentiometer',
      });
    }
  }

  // Case A: Closed LED loop
  if (bestLedPath) {
    if (bestLedPath.resistance === 0) {
      faults.push({
        id: 'missing-resistor',
        code: 'ELEC_NO_RESISTOR',
        severity: 'error',
        title: 'Missing current-limiting resistor',
        symptom: 'LED over-current fault (>100 mA surge); LED would burn out instantly.',
        cause: 'No resistor or LDR is placed in series with the LED.',
        hint: 'Add a 220 Ω or 330 Ω resistor in series with the LED.',
      });
      return {
        status: 'error',
        sourceType,
        sourceV,
        litLedIds: [],
        ledBrightnessPct: 0,
        ledDropV: bestLedPath.vfSum,
        loopOhms: 0,
        currentMa: 150,
        powerMw: Number((sourceV * 150).toFixed(1)),
        shortCircuit: false,
        openCircuit: false,
        reversedLed: false,
        missingResistor: true,
        hasButtonInLoop: bestLedPath.hasButton,
        hasSensorInLoop: bestLedPath.hasSensor,
        hasCapacitor: Boolean(capacitor),
        esp32AdcVoltage: null,
        rcTimeConstantMs: null,
        faults,
        message: 'OVER-CURRENT FAULT: No series resistor limits current through the LED. Add a 220 Ω or 330 Ω resistor!',
        nodeVoltages,
        activeEdges: bestLedPath.visitedParts,
        multimeter: baseMultimeter(
          Math.abs((nodeVoltages[nodeRed] ?? 0) - (nodeVoltages[nodeBlack] ?? 0)),
          150,
          0,
          true
        ),
        continuityCheck: true,
        totalParts: parts.length,
      };
    }

    const netV = Math.max(0, sourceV - bestLedPath.vfSum);
    const currentMa = Number(((netV / bestLedPath.resistance) * 1000).toFixed(1));
    const powerMw = Number((sourceV * currentMa).toFixed(1));
    const brightness = Math.min(100, Math.max(12, Math.round((currentMa / 13.6) * 100)));

    // Compute approximate node voltages along the active loop
    let remainingV = sourceV;
    nodeVoltages[bestLedPath.pathNodes[0]] = sourceV;
    for (let i = 0; i < bestLedPath.visitedParts.length; i += 1) {
      const part = parts.find((p) => p.id === bestLedPath!.visitedParts[i]);
      const nextNode = bestLedPath.pathNodes[i + 1];
      if (!part) continue;
      if (part.kind === 'ledRed' || part.kind === 'ledGreen') {
        remainingV = Math.max(0, remainingV - (part.kind === 'ledGreen' ? 2.2 : 2.0));
      } else {
        const r = getPartResistance(part, ambientLight) ?? 0;
        remainingV = Math.max(0, remainingV - (currentMa / 1000) * r);
      }
      nodeVoltages[nextNode] = Number(remainingV.toFixed(2));
    }

    const rcMs = capacitor ? Math.round(bestLedPath.resistance * 100e-6 * 1000) : null;
    if (currentMa > 25) {
      faults.push({
        id: 'led-high-current',
        code: 'ELEC_HIGH_CURRENT',
        severity: 'warning',
        title: `LED current high (${currentMa} mA)`,
        symptom: 'Exceeds typical 20 mA safe continuous rating.',
        cause: `Series resistance (${bestLedPath.resistance} Ω) is slightly low for ${sourceV.toFixed(1)} V.`,
        hint: 'Use a 220 Ω or 330 Ω resistor to keep LED current below 20 mA.',
      });
    }

    const vRed = nodeVoltages[nodeRed] ?? (nodeRed === startNode ? sourceV : 0);
    const vBlack = nodeVoltages[nodeBlack] ?? 0;
    const adcV = sourceType === 'esp32' || bestLedPath.hasSensor ? Number(Math.min(3.3, (bestLedPath.resistance / (bestLedPath.resistance + 1000)) * 3.3).toFixed(2)) : null;

    return {
      status: currentMa > 25 ? 'warn' : 'ok',
      sourceType,
      sourceV,
      litLedIds: bestLedPath.sawLedIds,
      ledBrightnessPct: brightness,
      ledDropV: bestLedPath.vfSum,
      loopOhms: bestLedPath.resistance,
      currentMa,
      powerMw,
      shortCircuit: false,
      openCircuit: false,
      reversedLed: false,
      missingResistor: false,
      hasButtonInLoop: bestLedPath.hasButton,
      hasSensorInLoop: bestLedPath.hasSensor,
      hasCapacitor: Boolean(capacitor),
      esp32AdcVoltage: adcV,
      rcTimeConstantMs: rcMs,
      faults,
      message: `Closed LED circuit working (${sourceV.toFixed(1)} V − ${bestLedPath.vfSum.toFixed(1)} V Vf) / ${bestLedPath.resistance} Ω = ${currentMa} mA (${powerMw} mW).${rcMs ? ` RC τ ≈ ${rcMs} ms.` : ''}`,
      nodeVoltages,
      activeEdges: bestLedPath.visitedParts,
      multimeter: baseMultimeter(Math.abs(vRed - vBlack), currentMa, bestLedPath.resistance, true),
      continuityCheck: true,
      totalParts: parts.length,
    };
  }

  // Case B: Pure resistive / sensor divider loop (no LED)
  if (bestResistivePath && bestResistivePath.resistance > 0) {
    const currentMa = Number(((sourceV / bestResistivePath.resistance) * 1000).toFixed(2));
    const powerMw = Number((sourceV * currentMa).toFixed(1));
    let remainingV = sourceV;
    nodeVoltages[bestResistivePath.pathNodes[0]] = sourceV;
    for (let i = 0; i < bestResistivePath.visitedParts.length; i += 1) {
      const part = parts.find((p) => p.id === bestResistivePath!.visitedParts[i]);
      const nextNode = bestResistivePath.pathNodes[i + 1];
      const r = part ? getPartResistance(part, ambientLight) ?? 0 : 0;
      remainingV = Math.max(0, remainingV - (currentMa / 1000) * r);
      nodeVoltages[nextNode] = Number(remainingV.toFixed(2));
    }

    const vMid = bestResistivePath.pathNodes.length >= 3 ? nodeVoltages[bestResistivePath.pathNodes[1]] ?? sourceV / 2 : sourceV;
    const rcMs = capacitor ? Math.round(bestResistivePath.resistance * 100e-6 * 1000) : null;
    const vRed = nodeVoltages[nodeRed] ?? 0;
    const vBlack = nodeVoltages[nodeBlack] ?? 0;

    return {
      status: 'ok',
      sourceType,
      sourceV,
      litLedIds: [],
      ledBrightnessPct: 0,
      ledDropV: 0,
      loopOhms: bestResistivePath.resistance,
      currentMa,
      powerMw,
      shortCircuit: false,
      openCircuit: false,
      reversedLed: false,
      missingResistor: false,
      hasButtonInLoop: bestResistivePath.hasButton,
      hasSensorInLoop: bestResistivePath.hasSensor,
      hasCapacitor: Boolean(capacitor),
      esp32AdcVoltage: Number(Math.min(3.3, vMid).toFixed(2)),
      rcTimeConstantMs: rcMs,
      faults,
      message: `Resistive loop active: ${sourceV.toFixed(1)} V across ${bestResistivePath.resistance} Ω = ${currentMa} mA (${powerMw} mW).${bestResistivePath.hasSensor ? ` Midpoint ≈ ${vMid.toFixed(2)} V.` : ''}`,
      nodeVoltages,
      activeEdges: bestResistivePath.visitedParts,
      multimeter: baseMultimeter(Math.abs(vRed - vBlack), currentMa, bestResistivePath.resistance, true),
      continuityCheck: true,
      totalParts: parts.length,
    };
  }

  // Case C: Open circuit or reversed LED
  const hasReversed = leds.some((l) => l.reversed);
  const unpressedButton = parts.some((p) => p.kind === 'button' && !p.pressed);

  if (hasReversed) {
    faults.push({
      id: 'reversed-led',
      code: 'ELEC_REV_LED',
      severity: 'error',
      title: 'Reversed LED polarity',
      symptom: 'No current flows and the LED remains dark.',
      cause: 'A diode only conducts when Anode (+) is at higher potential than Cathode (−).',
      hint: 'Click the reversed LED in the parts list to flip its polarity.',
    });
  } else if (unpressedButton) {
    faults.push({
      id: 'button-open',
      code: 'ELEC_BTN_OPEN',
      severity: 'warning',
      title: 'Push button is open (not pressed)',
      symptom: 'Circuit awaits switch closure before current can flow.',
      cause: 'A momentary push button breaks continuity until held closed.',
      hint: 'Click the placed Push Button on the breadboard to press it.',
    });
  } else {
    faults.push({
      id: 'open-circuit',
      code: 'ELEC_OPEN',
      severity: 'warning',
      title: 'Open circuit',
      symptom: 'Zero current flow from source (+) back to (− GND).',
      cause: 'One or more gaps remain between rows/columns across the center isolation gap.',
      hint: 'Verify every part bridges the exact same column pair or connects via a jumper wire.',
    });
  }

  const vRed = nodeVoltages[nodeRed] ?? 0;
  const vBlack = nodeVoltages[nodeBlack] ?? 0;

  return {
    status: hasReversed ? 'error' : 'warn',
    sourceType,
    sourceV,
    litLedIds: [],
    ledBrightnessPct: 0,
    ledDropV: 0,
    loopOhms: 0,
    currentMa: 0,
    powerMw: 0,
    shortCircuit: false,
    openCircuit: true,
    reversedLed: hasReversed,
    missingResistor: false,
    hasButtonInLoop: parts.some((p) => p.kind === 'button'),
    hasSensorInLoop: parts.some((p) => p.kind === 'ldr' || p.kind === 'potentiometer'),
    hasCapacitor: Boolean(capacitor),
    esp32AdcVoltage: null,
    rcTimeConstantMs: null,
    faults,
    message: hasReversed
      ? 'REVERSE POLARITY: LED is inserted backward. Flip its orientation so Anode faces (+).'
      : unpressedButton
        ? 'Push button is open. Click the button component on the board to close the circuit.'
        : 'OPEN CIRCUIT: Complete a continuous path from (+) through your components back to (− GND).',
    nodeVoltages,
    activeEdges: [],
    multimeter: baseMultimeter(Math.abs(vRed - vBlack), 0, probeCont.minOhms, probeCont.connected),
    continuityCheck: probeCont.connected,
    totalParts: parts.length,
  };
}

export function evaluateElectronicsChallenge(
  challengeId: string,
  challengeTitle: string,
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  analysis: CircuitAnalysis,
  parts: CircuitPart[],
  selectedDiagnosisId?: string,
  correctDiagnosisId?: string
): SimulationEvaluation {
  const checks: Array<{ label: string; passed: boolean; detail: string }> = [];

  if (challengeId === 'elec-led-basic') {
    checks.push(
      { label: 'No electrical safety faults', passed: !analysis.shortCircuit && !analysis.missingResistor, detail: analysis.shortCircuit ? 'Short circuit active.' : analysis.missingResistor ? 'Missing resistor.' : 'Current safely limited.' },
      { label: 'LED illuminated safely', passed: analysis.litLedIds.length > 0 && analysis.currentMa >= 4 && analysis.currentMa <= 22, detail: `Measured LED current: ${analysis.currentMa} mA.` }
    );
  } else if (challengeId === 'elec-push-button') {
    checks.push(
      { label: 'Push button placed in series', passed: parts.some((p) => p.kind === 'button'), detail: parts.some((p) => p.kind === 'button') ? 'Button installed.' : 'Add a push button.' },
      { label: 'LED lights when button pressed', passed: analysis.litLedIds.length > 0 && analysis.hasButtonInLoop, detail: analysis.hasButtonInLoop ? 'Button controls LED loop.' : 'Press button inside a complete LED loop.' }
    );
  } else if (challengeId === 'elec-ldr-sensor') {
    checks.push(
      { label: 'LDR or potentiometer sensor in loop', passed: analysis.hasSensorInLoop, detail: analysis.hasSensorInLoop ? `Active resistance: ${analysis.loopOhms} Ω.` : 'Connect an LDR or potentiometer.' },
      { label: 'Live circuit safely energized', passed: analysis.status === 'ok', detail: analysis.message }
    );
  } else if (challengeId === 'elec-voltage-divider') {
    const resistorCount = parts.filter((p) => p.kind.startsWith('resistor')).length;
    checks.push(
      { label: 'Two+ series resistors wired', passed: resistorCount >= 2 && analysis.loopOhms >= 1000, detail: `Total loop R: ${analysis.loopOhms} Ω across ${resistorCount} resistor(s).` },
      { label: 'Divided voltage measurable safely', passed: analysis.status === 'ok' && !analysis.shortCircuit, detail: analysis.message }
    );
  } else if (challengeId === 'elec-esp32-gpio') {
    checks.push(
      { label: 'ESP32 module driving circuit', passed: analysis.sourceType === 'esp32', detail: analysis.sourceType === 'esp32' ? `Source: 3.3 V GPIO2.` : 'Use the ESP32 GPIO2 tool instead of 5 V Supply.' },
      { label: 'Protected LED lit from 3.3 V pin', passed: analysis.litLedIds.length > 0 && !analysis.missingResistor, detail: `GPIO current: ${analysis.currentMa} mA.` }
    );
  } else {
    checks.push(
      { label: 'Fault resolved safely', passed: analysis.status === 'ok' && analysis.litLedIds.length > 0, detail: analysis.message }
    );
  }

  if (correctDiagnosisId) {
    const diagOk = selectedDiagnosisId === correctDiagnosisId;
    checks.push({
      label: 'Fault diagnosis confirmed',
      passed: diagOk,
      detail: diagOk ? 'Root cause correctly identified.' : 'Check voltage, polarity, and series resistance.',
    });
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / Math.max(checks.length, 1)) * 100);
  const passed = score === 100;

  return {
    challengeId,
    challengeTitle,
    labId: 'electronics',
    difficulty,
    passed,
    score,
    status: passed ? 'Nominal' : analysis.status === 'error' ? 'Fault' : 'Suboptimal',
    summary: `Electronics ${challengeTitle} — ${score}%`,
    metricsSummary: `${analysis.sourceV.toFixed(1)} V · ${analysis.loopOhms} Ω · ${analysis.currentMa} mA`,
    checks,
    errorsEncountered: analysis.faults.map((f) => f.title),
    troubleshootingCorrect: correctDiagnosisId ? selectedDiagnosisId === correctDiagnosisId : undefined,
    feedback: passed
      ? 'Circuit verified safely using Ohm’s law. Ready for the next workshop challenge!'
      : 'Inspect the multimeter readings and failed check(s) above, then adjust your breadboard wiring.',
  };
}
