import type { SimulationId, WorldId } from '../types/skillverse';

/* ===================== FEATURE 1: MISSION CONTROL ===================== */

export interface MissionBrief {
  id: string;
  code: string;
  domain: 'Biotechnology' | 'Electronics' | 'Interdisciplinary' | 'Creative Design';
  world: WorldId;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  title: string;
  problemStatement: string;
  objectives: string[];
  tools: string[];
  constraints: string[];
  tasks: string[];
  hints: string[];
  failureScenarios: Array<{ scenario: string; consequence: string }>;
  successConditions: string[];
  linkedLabId: SimulationId;
  linkedChallengeId: string;
  linkedSkillIds: string[];
  reportFocus: string;
}

export const MISSIONS_CATALOG: MissionBrief[] = [
  {
    id: 'mission-pcr-500',
    code: 'MSN-01',
    domain: 'Biotechnology',
    world: 'engineering',
    difficulty: 'Beginner',
    estimatedMinutes: 15,
    title: 'Amplify a Clean 500 bp Diagnostic Target',
    problemStatement:
      'A rural clinic needs to verify a 500 bp marker sequence before preparing a field diagnostic assay. Without wet-lab access, validate the reagent volumes and thermal cycling profile virtually to avoid wasted reagents.',
    objectives: [
      'Assemble a balanced 25 µL PCR reaction tube containing every essential cofactor and enzyme.',
      'Program the thermal cycler in exact biological order: Denaturation → Annealing → Extension.',
      'Verify a clean single 500 bp agarose gel band while keeping the NTC negative control blank.',
    ],
    tools: ['0.2 mL PCR tube', 'Micropipette', 'Thermal cycler', 'DNA template (500 bp)', 'Matched primers F1/R1 (Tm 60 °C)', 'dNTPs, Buffer+Mg²⁺, Taq Polymerase', 'Agarose gel readout'],
    constraints: [
      'Final reaction volume must stay between 20 µL and 30 µL.',
      'Do not reuse pipette tips or select suspect bench DNA.',
      'Negative control (NTC) lane must show zero contamination bands.',
    ],
    tasks: [
      'Inspect the reagent rack and verify all six core reagents are loaded into the PCR tube.',
      'Confirm annealing temperature sits 3–5 °C below primer Tm (60 °C → 55–57 °C).',
      'Run the continuous thermal cycler from initial denaturation through the 4 °C hold.',
      'Inspect the live amplification curve and gel lanes, then evaluate the run.',
    ],
    hints: [
      'If total volume drops below 20 µL, balance the tube with nuclease-free water.',
      'Standard 3-step PCR always cools to annealing after 95 °C denaturation and before 72 °C extension.',
    ],
    failureScenarios: [
      { scenario: 'Annealing set above 68 °C', consequence: 'Primers cannot hybridize, producing a flat curve and false-negative blank lane.' },
      { scenario: 'Missing Taq polymerase', consequence: 'Template melts normally, but zero new strands are synthesized.' },
      { scenario: 'Reused pipette tip', consequence: 'Aerosol carry-over triggers a false-positive 500 bp band inside the NTC lane.' },
    ],
    successConditions: [
      'Nominal evaluation score of 100% inside the PCR Virtual Lab.',
      'Exponential curve plateau reached with a single sharp 500 bp target band.',
      'Zero contamination in NTC lane.',
    ],
    linkedLabId: 'pcr',
    linkedChallengeId: 'pcr-standard-500',
    linkedSkillIds: ['biotech-pcr', 'inter-comp-bio'],
    reportFocus: 'Reagent stoichiometry, thermal phase ordering, and NTC contamination hygiene.',
  },
  {
    id: 'mission-pcr-fault',
    code: 'MSN-02',
    domain: 'Biotechnology',
    world: 'engineering',
    difficulty: 'Intermediate',
    estimatedMinutes: 12,
    title: 'Investigate a False-Negative PCR Run',
    problemStatement:
      'A lab partner ran a complete 25 µL PCR reaction, yet the sample gel lane returned completely blank while the positive control worked. Isolate the thermal mistake and recover amplification.',
    objectives: [
      'Interpret why a complete reagent mix can still yield zero target copies.',
      'Match primer Tm metadata against programmed thermal cycler settings.',
      'Confirm root-cause diagnosis and verify recovered 500 bp gel signal.',
    ],
    tools: ['Pre-loaded 25 µL PCR mix', 'Thermal cycler ramp plot', 'Agarose gel analyzer', 'Diagnostic checklist'],
    constraints: [
      'Retain matched F1/R1 primers and balanced total volume (~25 µL).',
      'Select the verified root cause before submitting final evaluation.',
    ],
    tasks: [
      'Run the faulty pre-loaded profile to observe the flat curve and empty sample lane.',
      'Compare primer Tm (60 °C) against the programmed annealing temperature.',
      'Correct annealing into the 55–57 °C range and re-run the simulation.',
      'Confirm the 500 bp band returns and log your root-cause diagnosis.',
    ],
    hints: [
      'Look closely at the annealing plateau on the temperature waveform before touching reagent volumes.',
    ],
    failureScenarios: [
      { scenario: 'Dropping annealing below 46 °C', consequence: 'Non-specific binding introduces off-target bands and smears.' },
      { scenario: 'Blaming missing reagents unnecessarily', consequence: 'Evaluation flags an incorrect root-cause diagnosis.' },
    ],
    successConditions: [
      '500 bp sample lane amplified cleanly.',
      'Correct troubleshooting root cause selected (`Annealing temperature exceeds primer Tm`).',
    ],
    linkedLabId: 'pcr',
    linkedChallengeId: 'pcr-annealing-fault',
    linkedSkillIds: ['biotech-pcr'],
    reportFocus: 'Systematic hypothesis testing separating thermal faults from reagent defects.',
  },
  {
    id: 'mission-elec-led',
    code: 'MSN-03',
    domain: 'Electronics',
    world: 'engineering',
    difficulty: 'Beginner',
    estimatedMinutes: 12,
    title: 'Design a Current-Limited 5 V Status Indicator',
    problemStatement:
      'Your bench prototype needs a reliable 5 V power-ON LED indicator that illuminates brightly without damaging the diode junction or tripping the regulator.',
    objectives: [
      'Route continuous current from +5 V rail across the breadboard center isolation gap to GND.',
      'Apply Ohm’s law I = (Vs − Vf) / R to size a protective series resistor.',
      'Verify safe current (4–22 mA) using both the virtual multimeter and animated charge flow.',
    ],
    tools: ['5 V DC supply', '220 Ω / 330 Ω resistors', 'Red or Green LED', 'Jumper wires', 'Digital multimeter'],
    constraints: [
      'Never wire an LED directly across 5 V and GND without current limiting.',
      'Maintain steady-state LED current between 4 mA and 22 mA.',
    ],
    tasks: [
      'Place a 220 Ω or 330 Ω resistor from the +5 V rail to an upper terminal column.',
      'Bridge the LED across the center isolation gap from that column to the lower column.',
      'Return the lower LED column back to the − GND rail with a jumper wire.',
      'Toggle between Conventional (+→−) and Electron (−→+) flow and confirm multimeter current.',
    ],
    hints: [
      'Using a 220 Ω resistor with a 2.0 V red LED gives I = (5.0 − 2.0) / 220 Ω ≈ 13.6 mA.',
      'All holes in the same column on one side of the center gap share one metal bus clip.',
    ],
    failureScenarios: [
      { scenario: 'Missing resistor', consequence: 'Over-current fault simulates thermal destruction of the LED junction.' },
      { scenario: 'Reversed LED polarity', consequence: 'Reverse-biased diode acts like an open switch (0.0 mA).' },
      { scenario: 'Rail-to-rail jumper wire', consequence: 'Direct short circuit triggers a critical safety warning.' },
    ],
    successConditions: [
      'Closed loop with zero short-circuit or over-current faults.',
      'LED illuminated safely within 4–22 mA and challenge evaluated at 100%.',
    ],
    linkedLabId: 'electronics',
    linkedChallengeId: 'elec-led-basic',
    linkedSkillIds: ['ece-breadboard'],
    reportFocus: 'Resistor sizing, breadboard bus continuity, and polarity verification.',
  },
  {
    id: 'mission-inter-biosensor',
    code: 'MSN-04',
    domain: 'Interdisciplinary',
    world: 'interdisciplinary',
    difficulty: 'Intermediate',
    estimatedMinutes: 18,
    title: 'Condition a Sensor Signal with a 5 V Voltage Divider',
    problemStatement:
      'Optical biosensors and environmental probes often output resistance changes rather than clean voltages. Build a two-resistor 5 V voltage divider to step down and read a predictable midpoint voltage suitable for a microcontroller ADC pin.',
    objectives: [
      'Construct a series resistor ladder spanning +5 V to GND through a shared midpoint node.',
      'Predict midpoint voltage analytically using Vout = Vin × R2 / (R1 + R2).',
      'Measure and confirm the live stepped-down node voltage with the virtual multimeter.',
    ],
    tools: ['5 V DC supply', 'Two 10 kΩ resistors', 'Optional LDR / potentiometer', 'Virtual multimeter (Red/Black probes)'],
    constraints: [
      'No short-circuit jumpers spanning +5 V directly to GND.',
      'Use at least two resistors in series totaling ≥ 1 kΩ to limit quiescent current.',
    ],
    tasks: [
      'Inspect the two 10 kΩ resistors meeting at shared column node TOP_C5.',
      'Attach Red probe to TOP_C5 and Black probe to RAIL_NEG (GND).',
      'Confirm multimeter reads ~2.50 V and loop current reads ~0.25 mA.',
      'Evaluate the circuit and compare against your analytical calculation.',
    ],
    hints: [
      'Two equal 10 kΩ resistors divide 5.0 V evenly to 2.50 V, well inside a 3.3 V ESP32 ADC input range.',
    ],
    failureScenarios: [
      { scenario: 'Measuring across RAIL_POS instead of midpoint', consequence: 'Reads raw 5.0 V instead of divided signal.' },
      { scenario: 'Wiring R1 and R2 across unconnected columns', consequence: 'Open circuit drops measured midpoint to 0.0 V.' },
    ],
    successConditions: [
      'Series divider verified with zero short circuits.',
      'Midpoint voltage matches analytical ratio within model precision.',
    ],
    linkedLabId: 'electronics',
    linkedChallengeId: 'elec-voltage-divider',
    linkedSkillIds: ['inter-biosensors', 'ece-breadboard', 'inter-smart-farming'],
    reportFocus: 'Bridging physical transduction to safe microcontroller ADC input ranges.',
  },
  {
    id: 'mission-creative-iso',
    code: 'MSN-05',
    domain: 'Creative Design',
    world: 'creative',
    difficulty: 'Beginner',
    estimatedMinutes: 15,
    title: 'Illustrate an Isometric Hardware Concept',
    problemStatement:
      'Before machining an enclosure or pitching a biosensor prototype, engineers communicate form visually. Sketch an isometric hardware enclosure with clear three-plane lighting hierarchy across three separate drawing layers.',
    objectives: [
      'Separate construction lines, final line art, and tonal shading across 3 layers.',
      'Align parallel edges cleanly to the 30° isometric guide grid.',
      'Optionally run a focused 5- or 10-minute sketch sprint without forced numeric grading.',
    ],
    tools: ['3-layer canvas', 'Pencil & Ink Pen', 'Isometric Box tool', 'Marker & Highlighter', '30° isometric guide'],
    constraints: [
      'Creative work is NEVER assigned a rigid objective numeric art grade.',
      'Optional Sarvam feedback provides constructive subjective design critique only.',
    ],
    tasks: [
      'Select the Under-sketch layer and map bounding volume lightly along the isometric guide.',
      'Switch to Line Art and draw crisp outer silhouette contours.',
      'Move to Shading & Color to establish distinct light (top), midtone (left), and shadow (right) planes.',
      'Save the artwork to your Creative Gallery and portfolio.',
    ],
    hints: [
      'Lower the Under-sketch layer opacity before finalizing crisp outer ink lines.',
    ],
    failureScenarios: [
      { scenario: 'All three faces share identical brightness', consequence: 'Object reads flat rather than three-dimensional.' },
      { scenario: 'Drawing every detail on a single layer', consequence: 'Revisions require erasing final contour lines alongside construction marks.' },
    ],
    successConditions: [
      'Artwork saved cleanly to your personal Creative Gallery with layer separation.',
    ],
    linkedLabId: 'drawing',
    linkedChallengeId: 'draw-isometric',
    linkedSkillIds: ['creative-sketching', 'mech-cad-cnc', 'ai-product-dev'],
    reportFocus: 'Spatial form communication, lighting hierarchy, and non-destructive layering.',
  },
];

/* ===================== FEATURE 5: VIRTUAL INSTRUMENT EXPLORER ===================== */

export interface InstrumentPart {
  id: string;
  name: string;
  x: number;
  y: number;
  role: string;
}

export interface InstrumentSpec {
  id: string;
  name: string;
  category: 'Biotech' | 'Electronics';
  workingPrinciple: string;
  accentHex: string;
  parts: InstrumentPart[];
  safetyPrecautions: string[];
  operatingProcedure: string[];
  commonErrors: Array<{ error: string; impact: string; fix: string }>;
  knowledgeCheck: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  linkedLabId?: SimulationId;
}

export const INSTRUMENTS_CATALOG: InstrumentSpec[] = [
  {
    id: 'pcr-cycler',
    name: 'PCR Thermal Cycler',
    category: 'Biotech',
    workingPrinciple:
      'Uses Peltier thermoelectric modules to heat and cool a metal sample block rapidly through programmed denaturation (~95 °C), annealing (~52–65 °C), and extension (~72 °C) cycles while a heated lid (~105 °C) prevents evaporation.',
    accentHex: '#22D3EE',
    parts: [
      { id: 'lid', name: 'Heated Lid (105 °C)', x: 210, y: 78, role: 'Maintains lid temperature above block temperature so tiny 25 µL droplets do not evaporate and condense inside tube caps.' },
      { id: 'block', name: '96-Well Peltier Block', x: 210, y: 150, role: 'Holds 0.2 mL PCR tubes snugly and drives rapid heating/cooling ramps across DNA melting and binding stages.' },
      { id: 'display', name: 'Protocol Display & Ramp UI', x: 322, y: 176, role: 'Shows real-time block temperature, active cycle count, hold timer, and stage progression.' },
      { id: 'vent', name: 'Cooling Heat-Sink Vent', x: 105, y: 204, role: 'Exhausts thermal load during fast cool-downs from 95 °C denaturation down to ~55 °C annealing.' },
    ],
    safetyPrecautions: [
      'Never open the heated lid while block temperature exceeds 70 °C—risk of burn or tube pressure pop.',
      'Seat PCR tubes symmetrically and close caps tightly to prevent aerosol contamination.',
      'Always keep exhaust vents unobstructed so Peltier cooling stays accurate.',
    ],
    operatingProcedure: [
      'Load balanced PCR tubes containing matched primers, buffer, dNTPs, template, and Taq.',
      'Verify tube caps are sealed completely and place tubes firmly in block wells.',
      'Program Initial Denaturation → Cycles (Denat/Anneal/Extend) → Final Extension → 4 °C Hold.',
      'Confirm heated lid is set to 105 °C and start the run.',
    ],
    commonErrors: [
      { error: 'Annealing set too high above primer Tm', impact: 'Zero primer binding and blank gel lane.', fix: 'Set annealing 3–5 °C below lower primer Tm.' },
      { error: 'Heated lid disabled', impact: 'Evaporation shifts salt/Mg²⁺ concentration severely.', fix: 'Enable 105 °C heated lid for micro-volume tubes.' },
      { error: 'Unsealed tube cap', impact: 'Aerosol leakage contaminates future NTC runs.', fix: 'Use strip caps and separate pre-/post-PCR benches.' },
    ],
    knowledgeCheck: {
      question: 'Why does a modern PCR thermal cycler heat its lid to roughly 105 °C?',
      options: [
        'To prevent condensation and evaporation inside tiny reaction tubes',
        'To speed up cooling from 95 °C down to 4 °C',
        'To activate fluorescent gel stains during cycling',
        'To sterilize outside gloves automatically',
      ],
      correctIndex: 0,
      explanation: 'Keeping the lid warmer than the reaction liquid prevents water vapor from condensing on the cap and concentrating reagents.',
    },
    linkedLabId: 'pcr',
  },
  {
    id: 'micropipette',
    name: 'Single-Channel Micropipette',
    category: 'Biotech',
    workingPrinciple:
      'Operates on air displacement: pressing a precision plunger moves an internal piston to expel a calibrated air pocket, then releasing draws the exact microliter volume into a disposable tip.',
    accentHex: '#38BDF8',
    parts: [
      { id: 'plunger', name: 'Two-Stop Plunger Button', x: 220, y: 48, role: 'First stop draws/expels the set volume accurately; second stop clears residual droplet clinging inside the tip.' },
      { id: 'dial', name: 'Volume Adjustment Dial & Window', x: 220, y: 112, role: 'Sets target microliter volume strictly within the pipette’s rated range (e.g. P20: 2–20 µL).' },
      { id: 'ejector', name: 'Tip Ejector Button', x: 266, y: 98, role: 'Releases disposable tips safely without touching contaminated polypropylene ends.' },
      { id: 'tip', name: 'Disposable Filter Tip', x: 220, y: 232, role: 'Creates sterile contact with reagent; hydrophobic filter barrier stops DNA aerosols entering the shaft.' },
    ],
    safetyPrecautions: [
      'Never dial a micropipette above its maximum or below its minimum rated volume—damages calibration.',
      'Hold vertically while aspirating and never lay flat with liquid inside the tip.',
      'Use a fresh filter tip for every reagent to avoid cross-contamination.',
    ],
    operatingProcedure: [
      'Verify pipette range covers target volume and dial smoothly to set µL value.',
      'Firmly press a clean disposable tip onto the shaft without slamming.',
      'Press plunger to the FIRST stop before entering liquid; dip tip 2–3 mm below surface and release slowly.',
      'Dispense against tube wall to FIRST stop, then push gently to SECOND stop to clear residual droplet.',
    ],
    commonErrors: [
      { error: 'Aspirating from the second stop', impact: 'Draws extra uncalibrated volume (~10–25% overdose).', fix: 'Always aspirate from the first stop only.' },
      { error: 'Reusing tips between template and NTC', impact: 'Severe carry-over contamination in negative controls.', fix: 'Eject and replace tip after every reagent transfer.' },
      { error: 'Releasing plunger rapidly', impact: 'Creates air bubbles and sprays liquid inside shaft.', fix: 'Release thumb steadily over 1–2 seconds.' },
    ],
    knowledgeCheck: {
      question: 'When aspirating a reagent with an air-displacement micropipette, how far should you press the plunger before entering the liquid?',
      options: [
        'To the FIRST stop only',
        'All the way past the SECOND stop',
        'Halfway down the ejector button',
        'Do not press it before entering the liquid',
      ],
      correctIndex: 0,
      explanation: 'Pressing to the first stop displaces the exact calibrated air volume corresponding to the window readout.',
    },
    linkedLabId: 'pcr',
  },
  {
    id: 'centrifuge',
    name: 'Benchtop Microcentrifuge',
    category: 'Biotech',
    workingPrinciple:
      'Spins a balanced rotor at high angular speed so centrifugal force (RCF = 1.118 × 10⁻⁵ × r × RPM²) pellets denser cells, precipitates, or DNA complexes toward the tube bottom.',
    accentHex: '#60A5FA',
    parts: [
      { id: 'rotor', name: 'Angled Rotor & Wells', x: 220, y: 120, role: 'Holds microcentrifuge tubes symmetrically at fixed angle so opposing forces cancel cleanly.' },
      { id: 'lid-lock', name: 'Safety Lid Interlock', x: 220, y: 66, role: 'Prevents rotor spinning while open and keeps lid locked until RPM reaches zero.' },
      { id: 'rpm', name: 'RPM / RCF & Timer Panel', x: 320, y: 194, role: 'Configures angular speed (or g-force) and spin duration.' },
      { id: 'base', name: 'Weighted Vibration Base', x: 220, y: 215, role: 'Dampens minor acoustic vibration during rapid acceleration and braking.' },
    ],
    safetyPrecautions: [
      'ALWAYS balance opposing tubes by equal mass (volume + liquid density), not just visual count.',
      'Never override the lid interlock or attempt to slow a spinning rotor by hand.',
      'Stop immediately if abnormal thumping vibration occurs—re-balance before restarting.',
    ],
    operatingProcedure: [
      'Place tubes across from each other with matched water balance tubes if sample count is odd.',
      'Close inner rotor lid securely, then latch the outer safety lid.',
      'Set required RPM/RCF and spin timer for the protocol.',
      'Wait for complete stop (0 RPM) before opening lid and retrieving pellets carefully.',
    ],
    commonErrors: [
      { error: 'Running an unbalanced rotor', impact: 'Severe shaft wobble, bearing damage, or tube breakage.', fix: 'Always pair tubes directly opposite with equal liquid volume.' },
      { error: 'Confusing RPM with RCF (× g)', impact: 'Under- or over-spinning when switching rotor radii.', fix: 'Convert protocols using RCF (× g) rather than raw RPM.' },
    ],
    knowledgeCheck: {
      question: 'You have 3 equal microcentrifuge tubes to spin in a 12-slot rotor. What is the safest configuration?',
      options: [
        'Space them symmetrically (slots 1, 5, 9) or add 1 matching water balance tube opposite the unpaired slot',
        'Cluster all 3 tubes side-by-side (slots 1, 2, 3)',
        'Place 2 adjacent and leave 1 empty slot between them',
        'Leave the rotor lid off so you can watch them balance',
      ],
      correctIndex: 0,
      explanation: 'Symmetric triangular spacing (1, 5, 9) or adding a matched balance tube keeps the center of mass on the rotor axis.',
    },
  },
  {
    id: 'oscilloscope',
    name: 'Digital Oscilloscope',
    category: 'Electronics',
    workingPrinciple:
      'Samples input voltage millions of times per second and plots instantaneous voltage (vertical Y-axis, V/div) versus time (horizontal X-axis, s/div) to visualize waveforms, ripple, PWM, and transient glitches.',
    accentHex: '#A78BFA',
    parts: [
      { id: 'screen', name: 'Graticule Waveform Display', x: 155, y: 125, role: 'Shows live voltage-vs-time divisions alongside automated peak-to-peak, frequency, and RMS readouts.' },
      { id: 'vdiv', name: 'Vertical Scale (V/div)', x: 300, y: 105, role: 'Controls volts per grid row so tiny sensor ripples or tall 5 V logic pulses fill the screen clearly.' },
      { id: 'tdiv', name: 'Horizontal Timebase (ms/div)', x: 300, y: 162, role: 'Stretches or compresses time per column to inspect fast edges or slow cycles.' },
      { id: 'trig', name: 'Trigger Level & Probe BNC', x: 300, y: 214, role: 'Locks repeating waveforms horizontally at a chosen voltage crossing; matches 1×/10× probe attenuation.' },
    ],
    safetyPrecautions: [
      'Remember standard oscilloscope ground clips are tied to mains earth—never clip GND onto a live non-isolated high node.',
      'Use 10× probe attenuation when probing fast signals or higher voltages to reduce capacitive loading.',
      'Keep input voltage below the front-panel CAT rating.',
    ],
    operatingProcedure: [
      'Set probe switch (1× or 10×) to match the oscilloscope channel attenuation setting.',
      'Attach ground clip firmly to circuit GND (0 V reference) first.',
      'Touch probe tip to the test node and adjust V/div and timebase until 2–4 clean cycles appear.',
      'Set trigger level midway along the rising edge to stabilize the trace.',
    ],
    commonErrors: [
      { error: '10× probe mismatched to 1× scope setting', impact: 'All voltage readings appear 10× smaller than reality.', fix: 'Match channel attenuation setting to the physical probe switch.' },
      { error: 'Missing or floating ground clip', impact: 'Waveform flooded with 50 Hz mains hum.', fix: 'Clip ground lead securely to circuit ground reference.' },
    ],
    knowledgeCheck: {
      question: 'A 5 V peak-to-peak square wave suddenly reads only 0.5 V on screen. What is the most likely oscilloscope setup mistake?',
      options: [
        'Physical probe is set to 10× while channel attenuation is still set to 1×',
        'Trigger slope is set to Rising instead of Falling',
        'Screen brightness is turned too high',
        'Timebase is set too fast',
      ],
      correctIndex: 0,
      explanation: 'A 10× divider probe attenuates input voltage by ten; if the scope stays on 1×, readings appear one-tenth actual value.',
    },
    linkedLabId: 'electronics',
  },
  {
    id: 'multimeter',
    name: 'Digital Multimeter (DMM)',
    category: 'Electronics',
    workingPrinciple:
      'Acts as a high-impedance voltmeter (parallel), low-burden ammeter (series), ohmmeter (injects tiny test current on unpowered circuits), or acoustic continuity checker.',
    accentHex: '#FBBF24',
    parts: [
      { id: 'lcd', name: 'Numeric Measurement LCD', x: 220, y: 84, role: 'Displays voltage (V), current (mA), resistance (Ω), or continuity status with polarity sign.' },
      { id: 'dial', name: 'Rotary Mode Selector Dial', x: 220, y: 158, role: 'Switches safely between DC V, AC V, Resistance Ω, Continuity beep, and Current mA.' },
      { id: 'com', name: 'COM (Black Probe Jack)', x: 185, y: 218, role: 'Common negative/ground reference terminal used for every measurement mode.' },
      { id: 'vjack', name: 'V / Ω / mA (Red Probe Jack)', x: 255, y: 218, role: 'Positive sensing terminal; dedicated high-current fused jacks are used for large amp ranges.' },
    ],
    safetyPrecautions: [
      'NEVER measure resistance (Ω) or continuity on an energized powered circuit.',
      'NEVER connect ammeter mode (mA/A) in parallel across a voltage source—it creates a direct short circuit.',
      'Move the red probe back from mA/A jack into V/Ω immediately after current checks.',
    ],
    operatingProcedure: [
      'Plug black probe into COM and red probe into V/Ω (or mA if measuring series current).',
      'Select mode BEFORE touching probes to the circuit.',
      'Measure voltage IN PARALLEL across two nodes; measure current IN SERIES by breaking the loop.',
      'Confirm power is OFF before resistance/continuity checks.',
    ],
    commonErrors: [
      { error: 'Measuring current in parallel across 5 V rail', impact: 'Blows internal protection fuse or shorts power supply.', fix: 'Break one wire leg and place DMM probes in series.' },
      { error: 'Testing ohms on a powered circuit', impact: 'Erratic negative readings and potential meter damage.', fix: 'Power off supply completely before reading Ω.' },
    ],
    knowledgeCheck: {
      question: 'How must a digital multimeter be connected to measure current flowing through an LED?',
      options: [
        'In series by breaking one leg of the LED loop so current passes through the meter',
        'In parallel directly across the +5 V and GND power rails',
        'Set to Resistance (Ω) while power stays ON',
        'Only using the Black COM probe',
      ],
      correctIndex: 0,
      explanation: 'An ammeter has very low internal resistance and must be placed in series with the load to measure loop current safely.',
    },
    linkedLabId: 'electronics',
  },
  {
    id: 'breadboard',
    name: 'Solderless Breadboard',
    category: 'Electronics',
    workingPrinciple:
      'Internal spring-loaded brass clips link holes mechanically and electrically without solder: long horizontal power rails run top/bottom, while vertical 5-hole terminal strips stop at the central isolation trough.',
    accentHex: '#34D399',
    parts: [
      { id: 'rails', name: 'Power Rails (+ / −)', x: 220, y: 66, role: 'Run horizontally along the board edges to distribute +5 V/+3.3 V and GND cleanly to multiple columns.' },
      { id: 'strips', name: 'Vertical 5-Hole Terminal Columns', x: 165, y: 120, role: 'Five adjacent holes in the same column share an internal metal clip—ideal for connecting series leads.' },
      { id: 'gap', name: 'Center Isolation Trench (DIP Gap)', x: 220, y: 158, role: 'Electrically separates upper columns from lower columns so dual-inline ICs, buttons, and LEDs straddle cleanly.' },
      { id: 'lower', name: 'Lower Terminal Columns', x: 275, y: 196, role: 'Independent from upper columns across the center gap unless bridged by a component or jumper.' },
    ],
    safetyPrecautions: [
      'Double-check rail wiring for accidental +5 V to GND bridges before powering ON.',
      'Seat component leads firmly without forcing oversized wire gauges that spring clips permanently.',
      'Disconnect supply power before rewiring dense jumper bundles.',
    ],
    operatingProcedure: [
      'Connect supply (+) to red rail and GND (−) to blue rail.',
      'Keep series junctions on the same column on one side of the center gap.',
      'Bridge directional parts (LEDs, buttons, ICs) neatly across separate columns or across the center gap.',
      'Trace closed loop visually from (+) back to (−) before energizing.',
    ],
    commonErrors: [
      { error: 'Putting both LED legs in the same connected column', impact: 'Short-circuits the LED completely so zero light emits.', fix: 'Place anode and cathode in separate columns or across the center trench.' },
      { error: 'Assuming upper and lower columns connect directly', impact: 'Unexpected open circuit across the center DIP gap.', fix: 'Bridge intentionally with a jumper wire or component.' },
    ],
    knowledgeCheck: {
      question: 'Why do solderless breadboards include a center trough dividing upper and lower hole rows?',
      options: [
        'To isolate opposing pins of DIP integrated circuits, switches, and LEDs placed across the gap',
        'To collect spilled solder during prototyping',
        'To act as a heat sink for high-power resistors',
        'To connect +5 V directly to GND',
      ],
      correctIndex: 0,
      explanation: 'The isolation trench prevents opposing component pins from shorting together inside the same vertical column strip.',
    },
    linkedLabId: 'electronics',
  },
];

/* ===================== FEATURE 3: VIRTUAL PROJECT FORGE ===================== */

export interface ForgeSolutionOption {
  id: string;
  name: string;
  tradeoff: string;
  architecture: string;
}

export interface ForgeProjectBlueprint {
  id: string;
  title: string;
  domain: 'Interdisciplinary' | 'AI & IoT' | 'Biotech Systems' | 'Sustainability';
  world: WorldId;
  summary: string;
  problemStatement: string;
  candidateSolutions: ForgeSolutionOption[];
  requiredSkillIds: string[];
  prototypeChecklist: Array<{ id: string; label: string }>;
  linkedSimulations: Array<{ labId: SimulationId; challengeId: string; label: string }>;
  suggestedDeliverable: string;
}

export const FORGE_PROJECTS: ForgeProjectBlueprint[] = [
  {
    id: 'forge-smart-biosensor',
    title: 'Smart Biosensor Readout Unit',
    domain: 'Interdisciplinary',
    world: 'interdisciplinary',
    summary:
      'Combine biochemical recognition intuition, a current-limited analog indicator, and a 5 V voltage divider readout suitable for portable water or glucose testing.',
    problemStatement:
      'Small clinics and rural water testers often lack expensive spectrophotometers. Design a low-cost, modular readout prototype that translates a variable biological transducer resistance into a safe, human-readable alert.',
    candidateSolutions: [
      {
        id: 'sol-divider-led',
        name: 'Voltage Divider + Threshold LED',
        tradeoff: 'Lowest cost and easiest to calibrate; limited resolution without an ADC.',
        architecture: 'Sensor resistance + fixed reference resistor → 2.5 V midpoint → protected LED alert.',
      },
      {
        id: 'sol-esp32-voice',
        name: 'ESP32 ADC + Multilingual Voice Alert',
        tradeoff: 'Higher usability for varied literacy; requires regulated 3.3 V logic protection.',
        architecture: '5 V-to-3.3 V safe divider → ESP32 ADC pin → JSON alert → Bulbul regional TTS readout.',
      },
    ],
    requiredSkillIds: ['inter-biosensors', 'biotech-pcr', 'ece-breadboard', 'ai-digital-twins'],
    prototypeChecklist: [
      { id: 'c1', label: 'Define target analyte and selective bioreceptor layer' },
      { id: 'c2', label: 'Verify safe 5 V → 2.5 V voltage divider inside Breadboard Lab' },
      { id: 'c3', label: 'Confirm LED indicator current stays safely within 4–22 mA' },
      { id: 'c4', label: 'Document baseline drift & calibration strategy before real testing' },
    ],
    linkedSimulations: [
      { labId: 'electronics', challengeId: 'elec-voltage-divider', label: 'Test Voltage Divider' },
      { labId: 'pcr', challengeId: 'pcr-standard-500', label: 'Validate PCR Assay Context' },
    ],
    suggestedDeliverable: 'A verified voltage divider readout design + documented analyte-to-alert architecture report.',
  },
  {
    id: 'forge-iot-env',
    title: 'IoT Environmental Monitoring System',
    domain: 'AI & IoT',
    world: 'ai-future',
    summary:
      'Architect a field-ready sensor node monitoring light, soil moisture, or air quality with noise filtering, safe GPIO current limits, and localized alerts.',
    problemStatement:
      'Smallholder farms and campus greenhouses waste water and energy because sensors chatter near single cutoff thresholds and send jargon-heavy English alerts.',
    candidateSolutions: [
      {
        id: 'sol-hysteresis',
        name: 'Local Hysteresis Relay + Indicator',
        tradeoff: 'Runs completely offline and eliminates pump chatter; no cloud history.',
        architecture: 'LDR/Moisture divider → Dual ON/OFF deadband threshold → Status LED / Relay.',
      },
      {
        id: 'sol-twin',
        name: 'Digital Twin Telemetry Stream',
        tradeoff: 'Predicts drift and alerts proactively; requires reliable timestamping and power.',
        architecture: 'ESP32 edge node → Moving-average filter → Anomaly envelope → Operator alert.',
      },
    ],
    requiredSkillIds: ['inter-smart-farming', 'ai-digital-twins', 'ece-breadboard', 'cs-cyber-cloud'],
    prototypeChecklist: [
      { id: 'c1', label: 'Select sensor type and define physical units & sampling rate' },
      { id: 'c2', label: 'Verify LDR ambient-light loop responsiveness in Electronics Lab' },
      { id: 'c3', label: 'Test ESP32 3.3 V GPIO LED driver within safe pin current limits' },
      { id: 'c4', label: 'Define stale-data fallback & hysteresis deadband thresholds' },
    ],
    linkedSimulations: [
      { labId: 'electronics', challengeId: 'elec-ldr-sensor', label: 'Run LDR Sensor Lab' },
      { labId: 'electronics', challengeId: 'elec-esp32-gpio', label: 'Verify ESP32 3.3 V Driver' },
    ],
    suggestedDeliverable: 'Three-layer edge-to-twin monitoring blueprint with verified simulated sensor loop.',
  },
  {
    id: 'forge-lab-inventory',
    title: 'Automated Laboratory Inventory Workflow',
    domain: 'Biotech Systems',
    world: 'engineering',
    summary:
      'Design a safe, traceable reagent tracking workflow minimizing expired enzymes, wasted PCR master mixes, and aerosol cross-contamination errors.',
    problemStatement:
      'Shared college wet labs frequently waste expensive Taq polymerase and primers because teams lose track of freeze-thaw counts, primer Tm specs, and tip stockouts.',
    candidateSolutions: [
      {
        id: 'sol-qr-sheet',
        name: 'Batch QR + Checklist Protocol',
        tradeoff: 'Zero hardware capex; relies on disciplined manual scanning at bench entry.',
        architecture: 'Tube rack ID → Tm & expiration check → Pre-run volume balance sheet.',
      },
      {
        id: 'sol-vision-ocr',
        name: 'Document AI Worksheet Intake',
        tradeoff: 'Captures handwritten bench notes automatically; requires human review of OCR.',
        architecture: 'Worksheet photo → Sarvam Document AI extraction → Structured reagent audit log.',
      },
    ],
    requiredSkillIds: ['biotech-pcr', 'cs-cyber-cloud', 'ai-genai-literacy', 'ai-product-dev'],
    prototypeChecklist: [
      { id: 'c1', label: 'Map mandatory PCR reagent categories & target 25 µL volume balance' },
      { id: 'c2', label: 'Document primer ΔTm mismatch check prior to cycling' },
      { id: 'c3', label: 'Test handwritten/printed protocol upload in AI Vision Workspace' },
      { id: 'c4', label: 'Define server-side validation rules keeping API keys hidden' },
    ],
    linkedSimulations: [
      { labId: 'pcr', challengeId: 'pcr-missing-reagent', label: 'Simulate Missing Reagent Case' },
      { labId: 'pcr', challengeId: 'pcr-ntc-contam', label: 'Simulate NTC Contamination' },
    ],
    suggestedDeliverable: 'End-to-end reagent QA checklist linked with contamination & missing-enzyme failure records.',
  },
  {
    id: 'forge-sustainable-proto',
    title: 'Sustainable Engineering Prototype',
    domain: 'Sustainability',
    world: 'creative',
    summary:
      'Pair low-power mechanical/electronic engineering with expressive isometric concept sketching and human-centered storytelling.',
    problemStatement:
      'Many green-tech student projects fail to gain adoption because enclosures are unmanufacturable or users cannot intuitively understand how the device saves energy.',
    candidateSolutions: [
      {
        id: 'sol-solar-enclosure',
        name: 'Modular Serviceable Enclosure',
        tradeoff: 'Easy repairs and lower e-waste; slightly bulkier geometry for CNC/3D print.',
        architecture: 'CNC-friendly fillets → Snap-fit serviceable lid → Low-current LED status feedback.',
      },
      {
        id: 'sol-story-first',
        name: 'Visual-First Community Co-Design',
        tradeoff: 'Aligns prototype to real daily habits; requires iterative sketching sessions.',
        architecture: 'Isometric concept sketch → User storytelling check → Iterative MVP refinement.',
      },
    ],
    requiredSkillIds: ['creative-sketching', 'creative-storytelling', 'mech-cad-cnc', 'ai-product-dev'],
    prototypeChecklist: [
      { id: 'c1', label: 'Sketch modular hardware concept inside Creative Drawing Studio' },
      { id: 'c2', label: 'Check CNC internal pocket radii & datum edges for manufacturability' },
      { id: 'c3', label: 'Estimate steady-state power draw of indicator LEDs or sensors' },
      { id: 'c4', label: 'Draft a 150-word plain-language narrative explaining community benefit' },
    ],
    linkedSimulations: [
      { labId: 'drawing', challengeId: 'draw-isometric', label: 'Open Isometric Studio' },
      { labId: 'electronics', challengeId: 'elec-led-basic', label: 'Check Power Indicator Draw' },
    ],
    suggestedDeliverable: 'Saved isometric enclosure concept paired with low-power verification and sustainability trade-off log.',
  },
];

/* ===================== SKILL GRAPH PREREQUISITES ===================== */

export const SKILL_PREREQUISITES: Record<string, string[]> = {
  'biotech-pcr': [],
  'ece-breadboard': [],
  'mech-cad-cnc': ['creative-sketching'],
  'civil-structural': ['mech-cad-cnc'],
  'chem-reactor': ['biotech-pcr'],
  'cs-cyber-cloud': [],
  'ai-genai-literacy': ['cs-cyber-cloud'],
  'ai-digital-twins': ['ece-breadboard', 'cs-cyber-cloud'],
  'ai-product-dev': ['creative-storytelling'],
  'inter-biosensors': ['biotech-pcr', 'ece-breadboard'],
  'inter-smart-farming': ['ece-breadboard', 'ai-digital-twins'],
  'inter-intelligent-mfg': ['mech-cad-cnc', 'ai-genai-literacy'],
  'inter-comp-bio': ['biotech-pcr', 'ai-genai-literacy'],
  'creative-sketching': [],
  'creative-storytelling': [],
  'creative-sound-photo': ['creative-sketching'],
};
