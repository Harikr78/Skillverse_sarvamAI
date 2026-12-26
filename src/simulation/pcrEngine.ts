import type { SimulationEvaluation, SimulationFault } from './types';

export type TemplateId = 'target-500' | 'target-1200' | 'ntc-water' | 'contaminated';
export type PrimerId = 'fwd-60' | 'rev-60' | 'rev-mismatch' | 'fwd-dimer';
export type PolymeraseId = 'taq-standard' | 'taq-expired';

export interface PcrReagentItem {
  id: string;
  name: string;
  shortName: string;
  category: 'template' | 'primer' | 'dntp' | 'buffer' | 'enzyme' | 'water';
  defaultVolumeUl: number;
  unitLabel: string;
  role: string;
  storage: string;
  tmC?: number;
  expectedBp?: number;
  isForward?: boolean;
  color: string;
}

export const PCR_REAGENTS: PcrReagentItem[] = [
  {
    id: 'tpl-500',
    name: 'DNA Template (500 bp target)',
    shortName: 'DNA 500bp',
    category: 'template',
    defaultVolumeUl: 2,
    unitLabel: '2 µL (25 ng)',
    role: 'Clean double-stranded genomic DNA containing a 500 bp target region.',
    storage: '-20 °C',
    expectedBp: 500,
    color: '#22D3EE',
  },
  {
    id: 'tpl-1200',
    name: 'DNA Template (1200 bp target)',
    shortName: 'DNA 1.2kb',
    category: 'template',
    defaultVolumeUl: 2,
    unitLabel: '2 µL (30 ng)',
    role: 'Longer amplicon template requiring longer extension time (~60–75 s).',
    storage: '-20 °C',
    expectedBp: 1200,
    color: '#38BDF8',
  },
  {
    id: 'tpl-ntc',
    name: 'No-Template Control (Water)',
    shortName: 'NTC (H₂O)',
    category: 'template',
    defaultVolumeUl: 2,
    unitLabel: '2 µL',
    role: 'Negative control lacking DNA to verify reagents are free of contamination.',
    storage: '4 °C',
    expectedBp: 0,
    color: '#94A3B8',
  },
  {
    id: 'tpl-contam',
    name: 'Suspect DNA Tube (Bench Stock)',
    shortName: 'DNA Stock?',
    category: 'template',
    defaultVolumeUl: 2,
    unitLabel: '2 µL',
    role: 'Unverified bench stock that may contain trace carry-over amplicon.',
    storage: '-20 °C',
    expectedBp: 500,
    color: '#FB7185',
  },
  {
    id: 'pr-fwd-60',
    name: 'Forward Primer F1 (Tm 60 °C)',
    shortName: 'FWD F1 (60°)',
    category: 'primer',
    defaultVolumeUl: 1.25,
    unitLabel: '1.25 µL (10 µM)',
    role: 'Specific 20-nt forward primer matched to the 5′ flank of the target.',
    storage: '-20 °C',
    tmC: 60,
    isForward: true,
    color: '#FBBF24',
  },
  {
    id: 'pr-rev-60',
    name: 'Reverse Primer R1 (Tm 60 °C)',
    shortName: 'REV R1 (60°)',
    category: 'primer',
    defaultVolumeUl: 1.25,
    unitLabel: '1.25 µL (10 µM)',
    role: 'Specific 21-nt reverse primer matched to the 3′ flank of the target.',
    storage: '-20 °C',
    tmC: 60,
    isForward: false,
    color: '#F59E0B',
  },
  {
    id: 'pr-rev-48',
    name: 'Reverse Primer R2 (Low Tm 48 °C)',
    shortName: 'REV R2 (48°)',
    category: 'primer',
    defaultVolumeUl: 1.25,
    unitLabel: '1.25 µL (10 µM)',
    role: 'Poorly matched primer with significant Tm difference and weak 3′ specificity.',
    storage: '-20 °C',
    tmC: 48,
    isForward: false,
    color: '#FB923C',
  },
  {
    id: 'dntps',
    name: 'dNTP Mix (10 mM each A/T/C/G)',
    shortName: 'dNTPs',
    category: 'dntp',
    defaultVolumeUl: 0.5,
    unitLabel: '0.5 µL',
    role: 'Deoxynucleotide building blocks polymerized onto growing DNA strands.',
    storage: '-20 °C',
    color: '#A78BFA',
  },
  {
    id: 'buffer',
    name: '10× PCR Buffer + Mg²⁺ (1.5 mM final)',
    shortName: '10× Buffer',
    category: 'buffer',
    defaultVolumeUl: 2.5,
    unitLabel: '2.5 µL',
    role: 'Maintains pH and provides essential Mg²⁺ cofactor ions for Taq polymerase.',
    storage: '-20 °C',
    color: '#60A5FA',
  },
  {
    id: 'taq',
    name: 'Taq DNA Polymerase (5 U/µL)',
    shortName: 'Taq Pol',
    category: 'enzyme',
    defaultVolumeUl: 0.25,
    unitLabel: '0.25 µL (1.25 U)',
    role: 'Thermostable DNA polymerase from Thermus aquaticus; optimal at 72 °C.',
    storage: '-20 °C (keep on ice)',
    color: '#34D399',
  },
  {
    id: 'water',
    name: 'Nuclease-Free Water',
    shortName: 'NF Water',
    category: 'water',
    defaultVolumeUl: 17.25,
    unitLabel: 'to 25 µL total',
    role: 'Brings the final PCR reaction volume accurately to 25 µL.',
    storage: 'Room temp',
    color: '#CBD5E1',
  },
];

export const PCR_EQUIPMENT = [
  {
    id: 'pipette',
    name: 'Micropipette (P20 / P2)',
    role: 'Delivers precise microlitre volumes (0.2–20 µL) using sterile disposable tips.',
  },
  {
    id: 'tips',
    name: 'Filter Pipette Tip Box',
    role: 'Fresh tips prevent aerosol carry-over contamination between reagents and samples.',
  },
  {
    id: 'rack',
    name: 'Chilled Tube Rack',
    role: 'Keeps Taq polymerase, dNTPs, and primers cold during setup to limit non-specific priming.',
  },
  {
    id: 'pcr-tube',
    name: '0.2 mL Thin-Wall PCR Tube',
    role: 'Maximizes thermal conduction inside the heated block (standard mix: 25 µL).',
  },
  {
    id: 'cycler',
    name: 'Thermal Cycler',
    role: 'Heats and cools the reaction through initial denaturation, repeated cycles, and final extension.',
  },
  {
    id: 'gel',
    name: 'Agarose Gel Tank',
    role: 'Separates negatively charged DNA fragments by length under DC voltage alongside a ladder.',
  },
];

export interface PcrMixVolumes {
  [reagentId: string]: number;
}

export interface PcrProtocol {
  initialDenatureTemp: number;
  initialDenatureSec: number;
  denatureTemp: number;
  denatureSec: number;
  annealTemp: number;
  annealSec: number;
  extendTemp: number;
  extendSec: number;
  finalExtendTemp: number;
  finalExtendSec: number;
  cycles: number;
  stepOrder: Array<'Denaturation' | 'Annealing' | 'Extension'>;
  mgCl2Mm: number;
  contaminatedSample: boolean;
  reusedTip: boolean;
}

export interface GelBand {
  bp: number;
  intensity: number; // 0..1
  label: string;
  kind: 'target' | 'off-target' | 'dimer' | 'contamination';
  smeared?: boolean;
}

export interface TempPoint {
  timeSec: number;
  temp: number;
  label: string;
}

export interface PcrSimulationResult {
  status: 'Nominal' | 'Suboptimal' | 'Fault';
  totalVolumeUl: number;
  efficiencyPerCycle: number; // 0..1
  expectedBp: number;
  yieldCopies: number;
  yieldLabel: string;
  ctEstimate: number | null;
  curvePoints: Array<{ cycle: number; copies: number; fluorescence: number }>;
  tempProfile: TempPoint[];
  sampleBands: GelBand[];
  ntcBands: GelBand[];
  posControlBands: GelBand[];
  faults: SimulationFault[];
  gelInterpretation: string;
  primerTmSummary: string;
  isValidMix: boolean;
  warnings: string[];
}

export const DEFAULT_PCR_MIX: PcrMixVolumes = {
  'tpl-500': 0,
  'tpl-1200': 0,
  'tpl-ntc': 0,
  'tpl-contam': 0,
  'pr-fwd-60': 0,
  'pr-rev-60': 0,
  'pr-rev-48': 0,
  dntps: 0,
  buffer: 0,
  taq: 0,
  water: 0,
};

export const NOMINAL_PCR_MIX: PcrMixVolumes = {
  ...DEFAULT_PCR_MIX,
  'tpl-500': 2,
  'pr-fwd-60': 1.25,
  'pr-rev-60': 1.25,
  dntps: 0.5,
  buffer: 2.5,
  taq: 0.25,
  water: 17.25,
};

export const DEFAULT_PCR_PROTOCOL: PcrProtocol = {
  initialDenatureTemp: 95,
  initialDenatureSec: 180,
  denatureTemp: 95,
  denatureSec: 30,
  annealTemp: 56,
  annealSec: 30,
  extendTemp: 72,
  extendSec: 45,
  finalExtendTemp: 72,
  finalExtendSec: 300,
  cycles: 30,
  stepOrder: ['Denaturation', 'Annealing', 'Extension'],
  mgCl2Mm: 1.5,
  contaminatedSample: false,
  reusedTip: false,
};

const CORRECT_ORDER: Array<'Denaturation' | 'Annealing' | 'Extension'> = [
  'Denaturation',
  'Annealing',
  'Extension',
];

export function getTotalMixVolume(mix: PcrMixVolumes): number {
  const sum = Object.values(mix).reduce((acc, v) => acc + (Number.isFinite(v) && v > 0 ? v : 0), 0);
  return Math.round(sum * 100) / 100;
}

export function buildTempTimeSeries(protocol: PcrProtocol): TempPoint[] {
  const pts: TempPoint[] = [];
  let t = 0;
  pts.push({ timeSec: t, temp: 25, label: 'Start' });
  t += 20;
  pts.push({ timeSec: t, temp: protocol.initialDenatureTemp, label: 'Init Denat' });
  t += protocol.initialDenatureSec;
  pts.push({ timeSec: t, temp: protocol.initialDenatureTemp, label: 'Init Denat' });

  // Represent 2 cycles clearly then final extension
  const shownCycles = 2;
  for (let c = 1; c <= shownCycles; c += 1) {
    for (const step of protocol.stepOrder) {
      if (step === 'Denaturation') {
        t += 15;
        pts.push({ timeSec: t, temp: protocol.denatureTemp, label: `C${c} Denat` });
        t += protocol.denatureSec;
        pts.push({ timeSec: t, temp: protocol.denatureTemp, label: `C${c} Denat` });
      } else if (step === 'Annealing') {
        t += 15;
        pts.push({ timeSec: t, temp: protocol.annealTemp, label: `C${c} Anneal` });
        t += protocol.annealSec;
        pts.push({ timeSec: t, temp: protocol.annealTemp, label: `C${c} Anneal` });
      } else {
        t += 15;
        pts.push({ timeSec: t, temp: protocol.extendTemp, label: `C${c} Extend` });
        t += protocol.extendSec;
        pts.push({ timeSec: t, temp: protocol.extendTemp, label: `C${c} Extend` });
      }
    }
  }

  t += 20;
  pts.push({ timeSec: t, temp: protocol.finalExtendTemp, label: 'Final Ext' });
  t += protocol.finalExtendSec;
  pts.push({ timeSec: t, temp: protocol.finalExtendTemp, label: 'Final Ext' });
  t += 25;
  pts.push({ timeSec: t, temp: 4, label: 'Hold 4 °C' });

  return pts;
}

export function runPcrSimulation(
  mix: PcrMixVolumes,
  protocol: PcrProtocol
): PcrSimulationResult {
  const faults: SimulationFault[] = [];
  const warnings: string[] = [];
  const totalVolumeUl = getTotalMixVolume(mix);

  const hasTpl500 = (mix['tpl-500'] || 0) > 0;
  const hasTpl1200 = (mix['tpl-1200'] || 0) > 0;
  const hasTplNtc = (mix['tpl-ntc'] || 0) > 0;
  const hasTplContam = (mix['tpl-contam'] || 0) > 0;
  const hasAnyTemplate = hasTpl500 || hasTpl1200 || hasTplContam;
  const isNtcOnly = hasTplNtc && !hasAnyTemplate;

  const hasFwd = (mix['pr-fwd-60'] || 0) > 0;
  const hasRev60 = (mix['pr-rev-60'] || 0) > 0;
  const hasRev48 = (mix['pr-rev-48'] || 0) > 0;
  const hasDntps = (mix['dntps'] || 0) > 0;
  const hasBuffer = (mix['buffer'] || 0) > 0;
  const hasTaq = (mix['taq'] || 0) > 0;
  const hasWater = (mix['water'] || 0) > 0;

  const expectedBp = hasTpl1200 ? 1200 : hasTpl500 || hasTplContam ? 500 : 0;
  const contaminated = protocol.contaminatedSample || protocol.reusedTip || hasTplContam;

  let efficiency = 0.96;

  // 1. Reaction mix checks
  if (!hasAnyTemplate && !hasTplNtc) {
    faults.push({
      id: 'missing-template',
      code: 'PCR_NO_TEMPLATE',
      severity: 'error',
      title: 'No DNA template added',
      symptom: 'No target band appears in the sample lane.',
      cause: 'Neither genomic DNA template nor an NTC water control was pipetted into the tube.',
      hint: 'Check the reagent inventory—did you add a template DNA tube?',
    });
    efficiency = 0;
  }

  if (!hasFwd) {
    faults.push({
      id: 'missing-fwd',
      code: 'PCR_NO_FWD_PRIMER',
      severity: 'error',
      title: 'Missing forward primer',
      symptom: 'Zero exponential amplification (flat curve, blank lane).',
      cause: 'Forward primer was omitted; exponential PCR requires both forward and reverse primers.',
      hint: 'Verify both forward (F1) and reverse (R1) primers are inside the reaction tube.',
    });
    efficiency = 0;
  }

  if (!hasRev60 && !hasRev48) {
    faults.push({
      id: 'missing-rev',
      code: 'PCR_NO_REV_PRIMER',
      severity: 'error',
      title: 'Missing reverse primer',
      symptom: 'Amplification flatlines without a visible gel band.',
      cause: 'Reverse primer was omitted, preventing synthesis of the complementary strand.',
      hint: 'Check whether a matched reverse primer was added.',
    });
    efficiency = 0;
  }

  if (!hasDntps) {
    faults.push({
      id: 'missing-dntps',
      code: 'PCR_NO_DNTPS',
      severity: 'error',
      title: 'Missing dNTP mix',
      symptom: 'No amplification occurs despite valid cycling temperatures.',
      cause: 'dNTPs (A, T, C, G) are required nucleotide building blocks for strand extension.',
      hint: 'Inspect the master mix for nucleotide building blocks.',
    });
    efficiency = 0;
  }

  if (!hasBuffer) {
    faults.push({
      id: 'missing-buffer',
      code: 'PCR_NO_BUFFER',
      severity: 'error',
      title: 'Missing PCR buffer & Mg²⁺',
      symptom: 'Enzyme fails to synthesize DNA effectively.',
      cause: '10× PCR buffer stabilizes pH and supplies Mg²⁺ ions essential for Taq activity.',
      hint: 'Ensure buffer with Mg²⁺ is added to the reaction tube.',
    });
    efficiency *= 0.05;
  }

  if (!hasTaq) {
    faults.push({
      id: 'missing-taq',
      code: 'PCR_NO_TAQ',
      severity: 'error',
      title: 'Missing Taq DNA polymerase',
      symptom: 'Flat amplification curve and blank sample lane.',
      cause: 'No thermostable polymerase is present to extend primers.',
      hint: 'Check whether Taq DNA Polymerase was added from the chilled rack.',
    });
    efficiency = 0;
  }

  if (totalVolumeUl < 15 || totalVolumeUl > 55) {
    warnings.push(
      `Unusual total reaction volume (${totalVolumeUl.toFixed(2)} µL). Standard target is ~25 µL.`
    );
    if (totalVolumeUl > 55 || totalVolumeUl < 10) {
      faults.push({
        id: 'volume-out-of-range',
        code: 'PCR_BAD_VOLUME',
        severity: 'warning',
        title: 'Inappropriate reaction volume',
        symptom: 'Weak or inconsistent yield with shifted reagent concentrations.',
        cause: `Final tube volume is ${totalVolumeUl.toFixed(2)} µL (target ~25 µL).`,
        hint: 'Balance the tube to ~25 µL using nuclease-free water.',
      });
      efficiency *= 0.55;
    }
  } else if (!hasWater && totalVolumeUl < 22) {
    warnings.push('No nuclease-free water added—reagents are overly concentrated (~8 µL tube).');
    efficiency *= 0.72;
  }

  // MgCl2 window
  if (hasBuffer && (protocol.mgCl2Mm < 1.0 || protocol.mgCl2Mm > 4.0)) {
    faults.push({
      id: 'mg-range',
      code: 'PCR_MG_IMBALANCE',
      severity: 'warning',
      title: `Mg²⁺ concentration out of range (${protocol.mgCl2Mm.toFixed(1)} mM)`,
      symptom:
        protocol.mgCl2Mm < 1.0
          ? 'Faint or absent target band.'
          : 'Multiple faint non-specific bands appear below and above the target.',
      cause:
        protocol.mgCl2Mm < 1.0
          ? 'Insufficient Mg²⁺ inhibits Taq catalysis.'
          : 'Excess Mg²⁺ stabilizes mismatched primer binding.',
      hint: 'Typical PCR buffer final Mg²⁺ is 1.5–2.5 mM.',
    });
    efficiency *= protocol.mgCl2Mm < 1.0 ? 0.35 : 0.75;
  }

  // 2. Primer Tm analysis
  const fwdTm = hasFwd ? 60 : null;
  const revTm = hasRev60 ? 60 : hasRev48 ? 48 : null;
  const lowerTm = fwdTm !== null && revTm !== null ? Math.min(fwdTm, revTm) : fwdTm ?? revTm ?? 60;
  const tmGap = fwdTm !== null && revTm !== null ? Math.abs(fwdTm - revTm) : 0;
  const primerTmSummary =
    fwdTm !== null && revTm !== null
      ? `FWD ${fwdTm} °C · REV ${revTm} °C (ΔTm = ${tmGap} °C)`
      : fwdTm !== null
        ? `FWD ${fwdTm} °C · REV missing`
        : revTm !== null
          ? `FWD missing · REV ${revTm} °C`
          : 'No primers loaded';

  let primerDimer = false;
  let offTarget = false;

  if (hasRev48 && hasFwd) {
    faults.push({
      id: 'primer-mismatch',
      code: 'PCR_PRIMER_TM_GAP',
      severity: 'warning',
      title: 'Poor primer pair compatibility (ΔTm = 12 °C)',
      symptom: 'Weak target band accompanied by extra spurious fragments or primer-dimer smear.',
      cause: 'Reverse primer R2 has a much lower Tm (48 °C) than Forward primer F1 (60 °C).',
      hint: 'Swap out Reverse Primer R2 for the matched R1 primer (Tm 60 °C).',
    });
    efficiency *= 0.45;
    primerDimer = true;
    offTarget = true;
  }

  // 3. Cycling protocol checks
  const orderMatches = protocol.stepOrder.every((p, idx) => p === CORRECT_ORDER[idx]);
  if (!orderMatches) {
    faults.push({
      id: 'step-order',
      code: 'PCR_BAD_ORDER',
      severity: 'error',
      title: 'Thermal cycling stage order incorrect',
      symptom: 'Very weak or absent amplification.',
      cause: `Stages configured as ${protocol.stepOrder.join(' → ')} instead of Denaturation → Annealing → Extension.`,
      hint: 'Reorder stages so DNA separates first, primers anneal second, and Taq extends third.',
    });
    efficiency *= 0.08;
  }

  if (protocol.initialDenatureTemp < 92 || protocol.initialDenatureSec < 60) {
    warnings.push('Short/cool initial denaturation may leave complex genomic DNA partially double-stranded.');
    efficiency *= 0.82;
  }

  if (protocol.denatureTemp < 90) {
    faults.push({
      id: 'denature-low',
      code: 'PCR_DENATURE_LOW',
      severity: 'error',
      title: 'Denaturation temperature too low',
      symptom: 'Very faint or blank band—template fails to melt.',
      cause: `Denaturation set to ${protocol.denatureTemp} °C (below 90 °C threshold for strand separation).`,
      hint: 'Raise denaturation into the 94–96 °C range.',
    });
    efficiency *= 0.14;
  } else if (protocol.denatureTemp > 98) {
    faults.push({
      id: 'denature-high',
      code: 'PCR_DENATURE_HIGH',
      severity: 'error',
      title: 'Taq polymerase thermal degradation',
      symptom: 'Amplification stalls early; faint band despite complete reagents.',
      cause: `Denaturation at ${protocol.denatureTemp} °C rapidly lowers Taq half-life across cycles.`,
      hint: 'Reduce denaturation to 94–96 °C (and keep duration ~20–30 s).',
    });
    efficiency *= 0.25;
  }

  const deltaTa = protocol.annealTemp - lowerTm;
  if (deltaTa > 6) {
    faults.push({
      id: 'anneal-high',
      code: 'PCR_ANNEAL_HIGH',
      severity: 'error',
      title: 'Annealing temperature exceeds primer Tm',
      symptom: 'Clean lane with zero visible target band (false negative).',
      cause: `Annealing (${protocol.annealTemp} °C) is ${deltaTa.toFixed(0)} °C above the lower primer Tm (${lowerTm} °C), preventing stable binding.`,
      hint: 'Set annealing ~3–5 °C below the lower primer Tm.',
    });
    efficiency *= 0.05;
  } else if (deltaTa < -10) {
    faults.push({
      id: 'anneal-low',
      code: 'PCR_ANNEAL_LOW',
      severity: 'warning',
      title: 'Annealing temperature too low',
      symptom: 'Multiple non-specific bands and background smear on the gel.',
      cause: `Annealing (${protocol.annealTemp} °C) is far below primer Tm (${lowerTm} °C), permitting off-target hybridization.`,
      hint: 'Increase annealing temperature closer to 3–5 °C below the lower primer Tm.',
    });
    efficiency *= 0.65;
    offTarget = true;
    primerDimer = true;
  }

  if (protocol.extendTemp < 65 || protocol.extendTemp > 76) {
    faults.push({
      id: 'extend-temp',
      code: 'PCR_EXTEND_TEMP',
      severity: 'warning',
      title: 'Suboptimal extension temperature',
      symptom: 'Reduced product brightness on the gel.',
      cause: `Extension set to ${protocol.extendTemp} °C; Taq polymerase works fastest near 72 °C.`,
      hint: 'Return extension temperature to ~72 °C.',
    });
    efficiency *= 0.42;
  }

  // Extension duration adequacy (~60 s per kb for standard Taq)
  const requiredExtSec = expectedBp > 0 ? Math.max(20, Math.round((expectedBp / 1000) * 50)) : 30;
  if (expectedBp > 0 && protocol.extendSec < requiredExtSec) {
    faults.push({
      id: 'extend-short',
      code: 'PCR_EXTEND_SHORT',
      severity: 'warning',
      title: 'Extension duration too short for amplicon length',
      symptom: `Incomplete / very faint product for the ${expectedBp} bp target.`,
      cause: `Extension (${protocol.extendSec} s) is below ~${requiredExtSec} s needed for Taq to finish a ${expectedBp} bp fragment.`,
      hint: 'Increase extension time to ~45–60 s per 1 kb of target DNA.',
    });
    efficiency *= Math.max(0.2, protocol.extendSec / requiredExtSec);
  }

  if (protocol.cycles < 18) {
    warnings.push(`Only ${protocol.cycles} cycles configured — amplicon may remain below gel detection threshold.`);
  }

  if (protocol.finalExtendSec < 60) {
    warnings.push('Short final extension may leave incomplete terminal strands.');
  }

  // Contamination check
  if (contaminated) {
    faults.push({
      id: 'contamination',
      code: 'PCR_CONTAMINATION',
      severity: 'error',
      title: 'Carry-over contamination detected',
      symptom: 'Unexpected 500 bp band appears inside the No-Template Control (NTC) lane.',
      cause: protocol.reusedTip
        ? 'Reusing pipette tips transferred target DNA into the water control.'
        : 'Suspect bench stock or cross-contaminated tube introduced stray amplicon.',
      hint: 'Always change to fresh filter pipette tips and replace suspect DNA stock.',
    });
  }

  // 4. Exponential amplification curve with logistic reagent plateau
  const isNtcClean = isNtcOnly && !contaminated;
  const effectiveEff = isNtcClean ? 0 : Math.min(Math.max(efficiency, 0), 0.98);
  const plateauCap = 2.5e10;
  let copies = isNtcOnly ? (contaminated ? 100 : 0) : hasAnyTemplate ? 5000 : 0;

  const curvePoints: Array<{ cycle: number; copies: number; fluorescence: number }> = [];
  let ctEstimate: number | null = null;
  const threshold = 5e6;

  for (let c = 0; c <= protocol.cycles; c += 1) {
    if (c > 0 && effectiveEff > 0 && copies > 0) {
      const saturation = 1 - copies / plateauCap;
      copies = Math.min(plateauCap, copies * (1 + effectiveEff * Math.max(0.02, saturation)));
    }
    const fluorescence = copies <= 0 ? 0 : Math.min(100, (copies / (plateauCap * 0.45)) * 100);
    if (ctEstimate === null && copies >= threshold) {
      ctEstimate = c;
    }
    curvePoints.push({ cycle: c, copies: Math.round(copies), fluorescence: Number(fluorescence.toFixed(1)) });
  }

  const finalCopies = curvePoints[curvePoints.length - 1]?.copies ?? 0;
  const yieldLabel =
    finalCopies <= 0
      ? '0 copies (none detected)'
      : finalCopies >= plateauCap * 0.6
        ? `~${(finalCopies / 1e10).toFixed(1)} × 10¹⁰ copies (plateau)`
        : `${finalCopies.toExponential(2)} copies`;

  // 5. Simulated Gel Bands
  const sampleBands: GelBand[] = [];
  const ntcBands: GelBand[] = [];
  const posControlBands: GelBand[] = [
    { bp: 500, intensity: 0.92, label: '500 bp (Pos Ctrl)', kind: 'target' },
  ];

  const bandStrength = Math.min(1, Math.max(0, Math.log10(Math.max(1, finalCopies)) / 10));

  if (expectedBp > 0 && bandStrength > 0.42 && !isNtcOnly) {
    sampleBands.push({
      bp: expectedBp,
      intensity: Number(bandStrength.toFixed(2)),
      label: `${expectedBp} bp`,
      kind: 'target',
      smeared: offTarget,
    });
  }

  if (offTarget && hasFwd && (hasRev60 || hasRev48) && hasTaq && hasDntps) {
    sampleBands.push(
      { bp: 280, intensity: 0.55, label: '280 bp (non-specific)', kind: 'off-target', smeared: true },
      { bp: 920, intensity: 0.42, label: '920 bp (non-specific)', kind: 'off-target', smeared: true }
    );
  }

  if (primerDimer && hasFwd && (hasRev60 || hasRev48) && hasTaq && hasDntps) {
    sampleBands.push({ bp: 55, intensity: 0.45, label: '~55 bp (primer-dimer)', kind: 'dimer' });
  }

  if (contaminated && hasFwd && (hasRev60 || hasRev48) && hasTaq && hasDntps) {
    ntcBands.push({
      bp: 500,
      intensity: 0.68,
      label: '500 bp (contaminant!)',
      kind: 'contamination',
    });
    if (isNtcOnly) {
      sampleBands.push({
        bp: 500,
        intensity: 0.68,
        label: '500 bp (contaminant!)',
        kind: 'contamination',
      });
    } else if (!sampleBands.some((b) => b.bp === 500)) {
      sampleBands.push({
        bp: 500,
        intensity: 0.6,
        label: '500 bp (contaminant!)',
        kind: 'contamination',
      });
    }
  }

  const hasError = faults.some((f) => f.severity === 'error');
  const status: 'Nominal' | 'Suboptimal' | 'Fault' = hasError
    ? 'Fault'
    : faults.length > 0 || warnings.length > 0 || (finalCopies < 1e7 && !isNtcClean)
      ? 'Suboptimal'
      : 'Nominal';

  let gelInterpretation = '';
  if (isNtcClean) {
    gelInterpretation =
      'Clean No-Template Control (NTC): blank sample lane confirms reagents and tips are free from carry-over DNA.';
  } else if (contaminated) {
    gelInterpretation =
      'Invalid assay: a band appears in the No-Template Control (NTC) lane, indicating carry-over DNA contamination.';
  } else if (sampleBands.length === 0) {
    gelInterpretation =
      'Blank sample lane while the Positive Control shows 500 bp. Suspect missing reagent, enzyme loss, or annealing temperature above primer Tm.';
  } else if (offTarget) {
    gelInterpretation =
      'Non-specific smear / extra bands detected alongside the target. Review annealing temperature, Mg²⁺, or primer Tm match.';
  } else if (status === 'Nominal') {
    gelInterpretation = `Sharp single band at ${expectedBp} bp matching expected size, clean NTC lane, and strong positive control.`;
  } else {
    gelInterpretation = `Weak or suboptimal band near ${expectedBp} bp. Inspect extension duration, cycle count, volume, and reaction conditions.`;
  }

  return {
    status,
    totalVolumeUl,
    efficiencyPerCycle: Number(effectiveEff.toFixed(2)),
    expectedBp,
    yieldCopies: finalCopies,
    yieldLabel,
    ctEstimate,
    curvePoints,
    tempProfile: buildTempTimeSeries(protocol),
    sampleBands,
    ntcBands,
    posControlBands,
    faults,
    gelInterpretation,
    primerTmSummary,
    isValidMix: hasAnyTemplate && hasFwd && (hasRev60 || hasRev48) && hasDntps && hasBuffer && hasTaq,
    warnings,
  };
}

export function evaluatePcrChallenge(
  challengeId: string,
  challengeTitle: string,
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  result: PcrSimulationResult,
  selectedDiagnosisId?: string,
  correctDiagnosisId?: string
): SimulationEvaluation {
  const isNtcChallenge = challengeId === 'pcr-ntc-contam';
  const mixCheck = result.isValidMix || (isNtcChallenge && result.ntcBands.length === 0);
  const volumeCheck = result.totalVolumeUl >= 20 && result.totalVolumeUl <= 30;
  const bandCheck =
    isNtcChallenge
      ? result.ntcBands.length === 0
      : result.sampleBands.some((b) => b.kind === 'target' && b.intensity >= 0.7) &&
        !result.sampleBands.some((b) => b.kind === 'off-target' || b.kind === 'contamination');
  const protocolCheck = !result.faults.some((f) =>
    ['PCR_BAD_ORDER', 'PCR_DENATURE_LOW', 'PCR_DENATURE_HIGH', 'PCR_ANNEAL_HIGH', 'PCR_ANNEAL_LOW', 'PCR_EXTEND_SHORT', 'PCR_EXTEND_TEMP'].includes(f.code)
  );
  const diagnosisCheck =
    correctDiagnosisId !== undefined ? selectedDiagnosisId === correctDiagnosisId : true;

  const checks = [
    {
      label: 'Core reaction mix complete',
      passed: mixCheck,
      detail: mixCheck ? 'Required components present.' : 'One or more essential reagents are missing.',
    },
    {
      label: 'Reaction volume near 25 µL',
      passed: volumeCheck,
      detail: `Measured total: ${result.totalVolumeUl.toFixed(2)} µL.`,
    },
    {
      label: 'Thermal cycling profile valid',
      passed: protocolCheck,
      detail: protocolCheck ? 'Stage order, temperatures, and extension duration valid.' : 'One or more cycling parameters need adjustment.',
    },
    {
      label: isNtcChallenge ? 'Clean NTC lane (no contamination)' : 'Clean target band observed',
      passed: bandCheck,
      detail: result.gelInterpretation,
    },
  ];

  if (correctDiagnosisId) {
    checks.push({
      label: 'Root-cause diagnosis',
      passed: diagnosisCheck,
      detail: diagnosisCheck ? 'Correctly diagnosed the fault mechanism.' : 'Re-inspect the gel lanes and symptoms to identify the root cause.',
    });
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  const passed = score >= 80 && bandCheck && protocolCheck;

  return {
    challengeId,
    challengeTitle,
    labId: 'pcr',
    difficulty,
    passed,
    score,
    status: passed ? 'Nominal' : score >= 50 ? 'Suboptimal' : 'Fault',
    summary: `PCR ${challengeTitle} — ${score}% (${result.status})`,
    metricsSummary: `Yield: ${result.yieldLabel} · ${result.totalVolumeUl.toFixed(1)} µL · ${result.ntcBands.length > 0 ? 'NTC contaminated' : 'NTC clean'}`,
    checks,
    errorsEncountered: result.faults.map((f) => f.title),
    troubleshootingCorrect: correctDiagnosisId ? diagnosisCheck : undefined,
    feedback: passed
      ? 'Strong execution: your pipetting, protocol, and gel outcome match expected molecular biology logic.'
      : 'Inspect the failed check(s) above, adjust your mix or cycling parameters, and re-run the simulation.',
  };
}

export interface PcrLiveFrame {
  stage: 'idle' | 'init-denature' | 'denature' | 'anneal' | 'extend' | 'final-extend' | 'hold';
  stageLabel: string;
  stageNote: string;
  cycle: number;
  blockTemp: number;
  copies: number;
  fluorescence: number;
  strandSeparation: number; // 0..1
  primerBound: number; // 0..1
  extensionProgress: number; // 0..1
  phaseIndex: number; // 0..2 inside cycle
}

/** Virtual playback duration (seconds at 1x speed): ~2.5s init + 1.2s per cycle + 2.0s final + 1s hold */
export function getPcrTotalSimDuration(cycles: number): number {
  return Number((2.5 + cycles * 1.2 + 2.0).toFixed(2));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

/**
 * Computes exact physical state of the thermal cycler and DNA strands at any continuous
 * simulation timestamp `simTime` (0 .. getPcrTotalSimDuration(cycles)).
 */
export function samplePcrTimelineAt(
  protocol: PcrProtocol,
  result: PcrSimulationResult,
  simTime: number
): PcrLiveFrame {
  const initEnd = 2.5;
  const cycleDur = 1.2; // 0.4s per sub-phase
  const cyclesEnd = initEnd + protocol.cycles * cycleDur;
  const finalEnd = cyclesEnd + 2.0;

  if (simTime <= 0.001) {
    return {
      stage: 'idle',
      stageLabel: 'Idle at room temperature (25 °C)',
      stageNote: 'Sample tube loaded in block. Press Start or Step to begin initial denaturation.',
      cycle: 0,
      blockTemp: 25,
      copies: result.curvePoints[0]?.copies ?? 0,
      fluorescence: result.curvePoints[0]?.fluorescence ?? 0,
      strandSeparation: 0,
      primerBound: 0,
      extensionProgress: 0,
      phaseIndex: 0,
    };
  }

  if (simTime < initEnd) {
    const f = simTime / initEnd;
    const ramp = Math.min(1, f / 0.35);
    return {
      stage: 'init-denature',
      stageLabel: 'Initial Denaturation',
      stageNote: `Ramping to ${protocol.initialDenatureTemp} °C (${protocol.initialDenatureSec} s hold) to melt complex double-stranded DNA.`,
      cycle: 0,
      blockTemp: Math.round(lerp(25, protocol.initialDenatureTemp, ramp)),
      copies: result.curvePoints[0]?.copies ?? 0,
      fluorescence: result.curvePoints[0]?.fluorescence ?? 0,
      strandSeparation: Math.min(1, f * 1.4),
      primerBound: 0,
      extensionProgress: 0,
      phaseIndex: 0,
    };
  }

  if (simTime < cyclesEnd) {
    const elapsedCycles = simTime - initEnd;
    const cycleZeroIdx = Math.min(protocol.cycles - 1, Math.floor(elapsedCycles / cycleDur));
    const cycle = cycleZeroIdx + 1;
    const withinCycle = (elapsedCycles - cycleZeroIdx * cycleDur) / cycleDur; // 0..1
    const phaseIndex = Math.min(2, Math.floor(withinCycle * 3));
    const phaseFrac = withinCycle * 3 - phaseIndex; // 0..1 within sub-phase
    const stepName = protocol.stepOrder[phaseIndex];

    const prevCopies = result.curvePoints[cycleZeroIdx]?.copies ?? 0;
    const nextCopies = result.curvePoints[cycle]?.copies ?? prevCopies;
    const prevFl = result.curvePoints[cycleZeroIdx]?.fluorescence ?? 0;
    const nextFl = result.curvePoints[cycle]?.fluorescence ?? prevFl;

    const tempForStep = (name: 'Denaturation' | 'Annealing' | 'Extension') =>
      name === 'Denaturation'
        ? protocol.denatureTemp
        : name === 'Annealing'
          ? protocol.annealTemp
          : protocol.extendTemp;

    const prevStepName =
      phaseIndex > 0
        ? protocol.stepOrder[phaseIndex - 1]
        : cycle === 1
          ? null
          : protocol.stepOrder[2];
    const startTemp = prevStepName ? tempForStep(prevStepName) : protocol.initialDenatureTemp;
    const targetTemp = tempForStep(stepName);
    const blockTemp = Math.round(lerp(startTemp, targetTemp, Math.min(1, phaseFrac / 0.35)));

    const canAnneal =
      result.isValidMix &&
      !result.faults.some((f) => f.code === 'PCR_ANNEAL_HIGH');
    const canExtend = result.isValidMix && result.efficiencyPerCycle > 0;

    if (stepName === 'Denaturation') {
      return {
        stage: 'denature',
        stageLabel: `Cycle ${cycle}/${protocol.cycles} · Denaturation`,
        stageNote: `Hydrogen bonds break near ${protocol.denatureTemp} °C (${protocol.denatureSec} s), exposing single-stranded DNA templates.`,
        cycle,
        blockTemp,
        copies: prevCopies,
        fluorescence: prevFl,
        strandSeparation: lerp(0.35, 1, phaseFrac),
        primerBound: 0,
        extensionProgress: 0,
        phaseIndex,
      };
    }

    if (stepName === 'Annealing') {
      return {
        stage: 'anneal',
        stageLabel: `Cycle ${cycle}/${protocol.cycles} · Annealing`,
        stageNote: canAnneal
          ? `Cooling to ${protocol.annealTemp} °C (${protocol.annealSec} s): primers hybridize to complementary target flanks.`
          : `At ${protocol.annealTemp} °C: primer binding is impaired or reagents are missing—watch the flat amplification curve.`,
        cycle,
        blockTemp,
        copies: prevCopies,
        fluorescence: prevFl,
        strandSeparation: 0.9,
        primerBound: canAnneal ? Math.min(1, phaseFrac * 1.5) : 0,
        extensionProgress: 0,
        phaseIndex,
      };
    }

    return {
      stage: 'extend',
      stageLabel: `Cycle ${cycle}/${protocol.cycles} · Extension`,
      stageNote: canExtend
        ? `Taq polymerase synthesizes complementary strands at ${protocol.extendTemp} °C (${protocol.extendSec} s).`
        : `Extension step reached, but no productive synthesis occurs with the current fault/missing reagent.`,
      cycle,
      blockTemp,
      copies: Math.round(lerp(prevCopies, nextCopies, phaseFrac)),
      fluorescence: Number(lerp(prevFl, nextFl, phaseFrac).toFixed(1)),
      strandSeparation: lerp(0.9, 0.55, phaseFrac),
      primerBound: canAnneal ? 1 : 0,
      extensionProgress: canExtend ? phaseFrac : 0,
      phaseIndex,
    };
  }

  if (simTime < finalEnd) {
    const f = (simTime - cyclesEnd) / 2.0;
    const finalPt = result.curvePoints[result.curvePoints.length - 1];
    return {
      stage: 'final-extend',
      stageLabel: 'Final Extension',
      stageNote: `Holding at ${protocol.finalExtendTemp} °C (${protocol.finalExtendSec} s) so Taq completes any partial 3′ strands.`,
      cycle: protocol.cycles,
      blockTemp: Math.round(lerp(protocol.extendTemp, protocol.finalExtendTemp, Math.min(1, f / 0.3))),
      copies: finalPt?.copies ?? 0,
      fluorescence: finalPt?.fluorescence ?? 0,
      strandSeparation: lerp(0.55, 0.1, f),
      primerBound: 0,
      extensionProgress: result.efficiencyPerCycle > 0 ? 1 : 0,
      phaseIndex: 2,
    };
  }

  const finalPt = result.curvePoints[result.curvePoints.length - 1];
  return {
    stage: 'hold',
    stageLabel: 'Complete · Holding at 4 °C',
    stageNote: 'Thermal cycling finished. Inspect the agarose gel electrophoresis lanes and amplification curve.',
    cycle: protocol.cycles,
    blockTemp: 4,
    copies: finalPt?.copies ?? 0,
    fluorescence: finalPt?.fluorescence ?? 0,
    strandSeparation: 0,
    primerBound: 0,
    extensionProgress: 0,
    phaseIndex: 2,
  };
}

