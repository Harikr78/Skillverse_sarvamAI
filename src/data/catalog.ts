import type {
  LanguageOption,
  LearningCycleStage,
  SkillModule,
  WorldId,
  WorldMeta,
} from '../types/skillverse';

export const HERO_IMAGE_URL = '/src/assets/images/hero_skillverse_lab_1798259642379.jpg';

export const LEARNING_STAGES: LearningCycleStage[] = [
  'LEARN',
  'EXPLORE',
  'PRACTISE',
  'TROUBLESHOOT',
  'CREATE',
  'ASSESS',
  'REFLECT',
];

export const STAGE_LABELS: Record<LearningCycleStage, string> = {
  LEARN: 'Learn',
  EXPLORE: 'Explore',
  PRACTISE: 'Practise',
  TROUBLESHOOT: 'Troubleshoot',
  CREATE: 'Create',
  ASSESS: 'Assess',
  REFLECT: 'Reflect',
};

export const INDIAN_LANGUAGES: LanguageOption[] = [
  { code: 'en-IN', label: 'English (India)', nativeName: 'English' },
  { code: 'hi-IN', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'ta-IN', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te-IN', label: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'bn-IN', label: 'Bengali', nativeName: 'বাংলা' },
  { code: 'mr-IN', label: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu-IN', label: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn-IN', label: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml-IN', label: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'pa-IN', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'od-IN', label: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
];

export const BULBUL_SPEAKERS = [
  { id: 'simran_en_customer', label: 'Simran — Clear English' },
  { id: 'shubh_enhi_ads', label: 'Shubh — English & Hindi' },
  { id: 'kavya_hi_conversational', label: 'Kavya — Conversational Hindi' },
  { id: 'roopa_hi_narration', label: 'Roopa — Warm Narration' },
  { id: 'ishita_hi_devotional', label: 'Ishita — Calm Tone' },
];

export const RESOURCE_OPTIONS = [
  'Laptop / Desktop browser',
  'Smartphone only',
  'Basic multimeter / breadboard kit',
  'ESP32 / Arduino board',
  'University mechanical workshop',
  'College wet-lab / biotech lab',
  'Sketchbook / drawing tablet',
  'Camera / audio microphone',
];

export const WORLDS_META: Record<WorldId, WorldMeta> = {
  engineering: {
    id: 'engineering',
    title: 'Engineering & Technical',
    shortTitle: 'Engineering',
    subtitle: 'Core specialization skills across six engineering branches',
    description:
      'Build deep practical intuition in biotechnology, mechanical, electronics, computer science, civil, and chemical systems through hands-on labs.',
    accentText: 'text-cyan-300',
    borderHover: 'hover:border-cyan-400/60',
    surfaceTint: 'bg-cyan-500/8',
    imageUrl: '/src/assets/images/world_engineering_lab_1798259643474.jpg',
    disciplines: ['Biotechnology', 'Mechanical', 'Electronics', 'Computer Science', 'Civil', 'Chemical'],
  },
  'ai-future': {
    id: 'ai-future',
    title: 'AI & Future Skills',
    shortTitle: 'AI & Future',
    subtitle: 'Modern computation, intelligent systems, and product creation',
    description:
      'Acquire Python, machine learning, generative AI literacy, IoT, robotics, digital twins, and engineering entrepreneurship.',
    accentText: 'text-violet-300',
    borderHover: 'hover:border-violet-400/60',
    surfaceTint: 'bg-violet-500/8',
    imageUrl: '/src/assets/images/world_ai_future_1798259644168.jpg',
    disciplines: ['Generative AI', 'Python & Data', 'Robotics & IoT', 'Digital Twins', 'Product'],
  },
  interdisciplinary: {
    id: 'interdisciplinary',
    title: 'Interdisciplinary Fusion',
    shortTitle: 'Interdisciplinary',
    subtitle: 'Break branch silos where real breakthroughs happen',
    description:
      'Combine two or more disciplines to design biosensors, smart farming systems, digital health tools, and sustainable infrastructure.',
    accentText: 'text-blue-300',
    borderHover: 'hover:border-blue-400/60',
    surfaceTint: 'bg-blue-500/8',
    imageUrl: '/src/assets/images/world_interdisciplinary_1798259643630.jpg',
    disciplines: ['Biosensors', 'Intelligent Mfg', 'Smart Farming', 'Computational Bio', 'Digital Health'],
  },
  creative: {
    id: 'creative',
    title: 'Creative & Human',
    shortTitle: 'Creative',
    subtitle: 'Artistic expression, communication, and human fulfillment',
    description:
      'Engineers are whole humans with imagination and emotion. Explore illustration, photography, sound design, writing, and storytelling for pure joy or craft.',
    accentText: 'text-emerald-300',
    borderHover: 'hover:border-emerald-400/60',
    surfaceTint: 'bg-emerald-500/8',
    imageUrl: '/src/assets/images/world_creative_studio_1798259645405.jpg',
    disciplines: ['Illustration', 'Photography', 'Sound Design', 'Storytelling', '3D & Motion'],
  },
};

export const SKILL_CATALOG: SkillModule[] = [
  {
    id: 'biotech-pcr',
    title: 'PCR & Thermal Cycling Workflows',
    world: 'engineering',
    subField: 'Biotechnology',
    difficulty: 'Beginner',
    durationHours: 3,
    simulationId: 'pcr',
    summary:
      'Assemble reaction components, program thermal cycler stages, and diagnose amplification failures inside a 2D virtual PCR laboratory.',
    introduction:
      'Polymerase Chain Reaction (PCR) copies a targeted DNA segment exponentially through repeated heating and cooling cycles. Practise workflow ordering and temperature control here when wet-lab reagents or thermal cyclers are inaccessible.',
    prerequisites: ['Basic DNA base-pairing (A-T, G-C)', 'High-school biology'],
    objectives: [
      'Identify the six essential reagents and thermal cycler components',
      'Sequence denaturation, annealing, and extension phases accurately',
      'Diagnose thermal failures such as primer mismatch or Taq inactivation',
    ],
    requiredKnowledge: ['Hydrogen bonding in dsDNA', 'Heat-stable enzyme kinetics'],
    applications: ['Clinical diagnostics (RT-PCR)', 'Genetic cloning', 'Forensic DNA profiling'],
    learnKeyPoints: [
      'Denaturation (94–98 °C) breaks hydrogen bonds so double-stranded DNA separates into two templates.',
      'Annealing (52–65 °C) cools the mix so short forward and reverse primers hybridize selectively to target flanks.',
      'Extension (72 °C) allows Taq DNA polymerase to add complementary dNTPs, doubling the target region each cycle.',
    ],
    exploreItems: [
      { name: 'DNA Template', role: 'Carries the target genetic sequence to be copied.' },
      { name: 'Forward & Reverse Primers', role: 'Define the exact start and end boundaries of amplification.' },
      { name: 'dNTPs (A, T, C, G)', role: 'Provide nucleotide building blocks for nascent strands.' },
      { name: 'Taq Polymerase & Thermal Cycler', role: 'Heat-tolerant enzyme driven by automated temperature ramps.' },
    ],
    troubleshootScenario: {
      symptom: 'Gel check shows zero amplified bands after 30 cycles.',
      cause: 'Annealing temperature was set above 68 °C, preventing primers from forming stable hydrogen bonds.',
      fix: 'Lower annealing to ~55–60 °C (matching primer Tm − 3–5 °C) and confirm all four core reagents are added.',
    },
    createBrief: {
      title: 'Design a 30-Cycle Diagnostic Protocol',
      deliverable: 'Run and save a nominal thermal profile inside the Virtual PCR Lab.',
      checklist: [
        'All four core reagents added to the PCR tube',
        'Thermal order verified: Denaturation → Annealing → Extension',
        'Yield reaches theoretical exponential plateau without fault warnings',
      ],
    },
    reflectPrompt:
      'Which temperature parameter caused the biggest shift in amplification efficiency, and how would you verify real wet-lab contamination?',
    stages: {
      LEARN: 'Review how denaturation, annealing, and extension drive exponential DNA copying.',
      EXPLORE: 'Inspect DNA template, primers, dNTPs, Taq polymerase, reaction tube, and thermal cycler.',
      PRACTISE: 'Load the PCR tube and run a 30-cycle protocol inside the Virtual PCR Lab.',
      TROUBLESHOOT: 'Load a faulty preset (high annealing or overheated denaturation) and fix it.',
      CREATE: 'Tune a clean 30-cycle protocol and log the nominal run in your portfolio.',
      ASSESS: 'Answer two conceptual PCR checks to confirm your reasoning.',
      REFLECT: 'Summarize what changed your simulated amplification yield and note wet-lab safety limits.',
    },
    assessments: [
      {
        prompt: 'Why does primer annealing fail when the annealing step is set to 85 °C?',
        options: [
          'Taq polymerase instantly breaks down into amino acids at 85 °C',
          'Thermal energy exceeds typical primer melting temperatures, preventing stable hybridization',
          'Nucleotides evaporate out of the sealed PCR tube',
          'Double-stranded DNA cannot separate above 72 °C',
        ],
        correctIndex: 1,
        explanation:
          'At 85 °C, hydrogen bonds between short primers and the template strand are unstable, preventing primer binding.',
      },
      {
        prompt: 'Which reagent directly determines the exact DNA region that gets copied during PCR?',
        options: [
          'Water in the buffer',
          'Forward and reverse primers flanking the target sequence',
          'Polypropylene tube wall',
          'Cooling fan speed inside the thermal cycler',
        ],
        correctIndex: 1,
        explanation:
          'DNA polymerase can only extend from a bound primer, so primer sequences define the amplified amplicon boundaries.',
      },
    ],
  },
  {
    id: 'ece-breadboard',
    title: 'Breadboard Circuitry & Sensors',
    world: 'engineering',
    subField: 'Electrical & Electronics',
    difficulty: 'Beginner',
    durationHours: 2.5,
    simulationId: 'electronics',
    summary:
      'Wire 5 V power rails, current-limiting resistors, LEDs, and light sensors on an interactive 2D breadboard with live electrical measurements.',
    introduction:
      'Every embedded prototype—from ESP32 sensor nodes to alarm circuits—begins on a solderless breadboard. Practise safe current-limited layouts, read Ohm’s Law values live, and diagnose common wiring faults.',
    prerequisites: ['Ohm’s Law (V = I × R)'],
    objectives: [
      'Navigate breadboard vertical terminal buses and the center IC gap',
      'Construct a resistor-protected LED indicator circuit and compare resistor values',
      'Detect reversed LED polarity, open loops, and over-current mistakes',
    ],
    requiredKnowledge: ['Voltage, current, resistance', 'Diode anode and cathode orientation'],
    applications: ['ESP32 & Arduino prototyping', 'Analog sensor testing', 'Field hardware debugging'],
    learnKeyPoints: [
      'On a breadboard, holes along the same column on one side of the center gap share an internal metal clip.',
      'LEDs are directional diodes; forward current flows from Anode (+) to Cathode (−) only above ~2 V drop.',
      'A series resistor drops excess supply voltage: R = (Vs − Vf) / I, protecting the LED junction from burnout.',
    ],
    exploreItems: [
      { name: '5 V Supply', role: 'Provides potential difference between positive (+) and ground (−).' },
      { name: '220 Ω / 330 Ω Resistors', role: 'Limit LED current safely to ~9–14 mA at 5 V.' },
      { name: 'Red LED', role: 'Emits light when forward-biased with safe current.' },
      { name: 'LDR Photoresistor', role: 'Changes resistance based on ambient light intensity.' },
    ],
    troubleshootScenario: {
      symptom: 'LED remains dark even though power is ON and wires reach both supply rails.',
      cause: 'Either the LED is reverse-biased or one leg terminates across the unconnected center isolation gap.',
      fix: 'Confirm anode-to-cathode direction and ensure series components share columns on the same side of the gap.',
    },
    createBrief: {
      title: 'Build a Light-Responsive LED Circuit',
      deliverable: 'Verify both a fixed-resistor LED loop and an LDR sensor loop in the Electronics Lab.',
      checklist: [
        '5 V supply, resistor/LDR, and LED form a closed loop',
        'No over-current or reverse-polarity warnings',
        'Estimated current remains within typical 5–20 mA safe LED range',
      ],
    },
    reflectPrompt:
      'How did switching from a 220 Ω to a 330 Ω resistor or LDR sensor change current draw and brightness?',
    stages: {
      LEARN: 'Review breadboard bus continuity, diode polarity, and Ohm’s Law sizing.',
      EXPLORE: 'Identify the 5 V supply, resistors, LED, LDR sensor, and jumper wires.',
      PRACTISE: 'Wire a protected LED circuit and check live current and power measurements.',
      TROUBLESHOOT: 'Run the fault presets to diagnose reversed polarity and missing-resistor faults.',
      CREATE: 'Build and verify an LDR light-sensing LED circuit inside the lab.',
      ASSESS: 'Complete two circuit safety and Ohm’s Law checks.',
      REFLECT: 'Log how current limiting protects real components during hardware prototyping.',
    },
    assessments: [
      {
        prompt: 'What happens if a standard 2 V red LED is wired straight across a 5 V supply without a series resistor?',
        options: [
          'It glows dimly at half brightness',
          'Excessive current flows through the LED, overheating and damaging the junction',
          'The voltage supply automatically drops to 2 V',
          'Nothing flows because LEDs behave as open switches',
        ],
        correctIndex: 1,
        explanation:
          'Above its forward threshold voltage, an LED has very little dynamic resistance. A series resistor limits current safely.',
      },
      {
        prompt: 'With a 5 V supply and 2 V LED drop, what approximate current flows through a 330 Ω series resistor?',
        options: ['~9.1 mA', '~91 mA', '~1.5 A', '~0.2 mA'],
        correctIndex: 0,
        explanation: 'I = (Vs − Vf) / R = (5 V − 2 V) / 330 Ω ≈ 0.0091 A, or ~9.1 mA.',
      },
    ],
  },
  {
    id: 'mech-cad-cnc',
    title: 'CAD Modelling & CNC Fundamentals',
    world: 'engineering',
    subField: 'Mechanical',
    difficulty: 'Intermediate',
    durationHours: 4,
    summary:
      'Translate parametric constraints and geometric tolerances into manufacturable CNC milling and lathe toolpaths.',
    introduction:
      'Designing parts that look crisp on screen is only half of mechanical engineering. Learn how sketch constraints, corner radii, and spindle speeds govern real subtractive manufacturing.',
    prerequisites: ['Basic engineering drawing', 'Cartesian coordinates'],
    objectives: [
      'Apply full parametric constraints to avoid fragile CAD assemblies',
      'Match internal fillet radii to standard CNC end-mill diameters',
      'Estimate material removal rates and surface finish tradeoffs',
    ],
    requiredKnowledge: ['Orthographic projection', 'Basic material machinability'],
    applications: ['Custom robotics brackets', 'Jigs and fixtures', 'Medical enclosure prototyping'],
    learnKeyPoints: [
      'Fully constrained sketches anchor geometry to datum planes so later edits do not break downstream features.',
      'Cylindrical end mills cannot cut sharp 90° internal vertical corners—design pocket fillets larger than the tool radius.',
      'Depth of cut, spindle RPM, and feed rate determine cutting force, heat buildup, and surface finish.',
    ],
    exploreItems: [
      { name: 'Datum Planes & Sketch Constraints', role: 'Keep parametric dimensions predictable under revision.' },
      { name: 'Flat & Ball End Mills', role: 'Remove stock in pockets, contours, and 3D sculpted faces.' },
      { name: 'Workholding Vise', role: 'Prevents chatter and part shift under cutting loads.' },
      { name: 'Vernier Caliper / Micrometer', role: 'Verifies finished dimensions against engineering tolerances.' },
    ],
    troubleshootScenario: {
      symptom: 'CAM toolpath warns of leftover material or tool deflection inside deep pockets.',
      cause: 'Internal corner radius is smaller than the selected end mill radius, or depth-to-diameter ratio is excessive.',
      fix: 'Enlarge internal fillets slightly above tool radius and switch to multiple shallow roughing passes.',
    },
    createBrief: {
      title: 'Manufacturability Checklist for a Sensor Bracket',
      deliverable: 'Outline dimensions, corner radii, tolerances, and mounting datum for one simple bracket.',
      checklist: [
        'All internal vertical pockets specify radii ≥ end-mill radius',
        'Datum edges clearly identified for vise setup',
        'Material and critical tolerance callout recorded',
      ],
    },
    reflectPrompt:
      'Which design decision would save the most machining time on a real aluminum bracket?',
    stages: {
      LEARN: 'Compare additive 3D printing tolerances with subtractive CNC machining.',
      EXPLORE: 'Study sketch constraints, datum planes, end mills, and measurement tools.',
      PRACTISE: 'Ask the Sarvam tutor to critique a bracket fillet design for a 6 mm end mill.',
      TROUBLESHOOT: 'Diagnose why sharp internal pocket corners fail on milling machines.',
      CREATE: 'Draft a manufacturability checklist for one mechanical assembly.',
      ASSESS: 'Answer the CNC tool-geometry and constraint check.',
      REFLECT: 'Document one tolerance tradeoff between cost and precision.',
    },
    assessments: [
      {
        prompt: 'Why should internal vertical pockets in CNC-milled parts include rounded corner fillets?',
        options: [
          'Round rotating cutting tools cannot machine a perfectly sharp 90° internal corner',
          'Sharp corners make aluminum magnetic',
          'Fillets always increase machining time tenfold',
          'CAD software refuses to save straight lines',
        ],
        correctIndex: 0,
        explanation:
          'A cylindrical end mill always leaves a radius equal to at least half its diameter in internal vertical corners.',
      },
    ],
  },
  {
    id: 'civil-structural',
    title: 'Structural Load Paths & Surveying',
    world: 'engineering',
    subField: 'Civil',
    difficulty: 'Beginner',
    durationHours: 3,
    summary:
      'Trace dead, live, and wind loads from slabs through beams and columns down to soil foundations alongside level surveying essentials.',
    introduction:
      'Safe structures channel gravity and lateral forces continuously to the ground without excessive deflection. Explore load paths and elevation levelling essentials.',
    prerequisites: ['Statics basics (equilibrium equations)'],
    objectives: [
      'Differentiate tension, compression, shear, and bending stress',
      'Trace a complete residential frame load path',
      'Compute elevation differences from backsight and foresight readings',
    ],
    requiredKnowledge: ['Free-body diagrams', 'Units of force and pressure'],
    applications: ['Building frame design', 'Bridge inspection', 'Site grading and drainage'],
    learnKeyPoints: [
      'Gravity loads travel Slab → Beam → Column → Footing → Soil; every discontinuity creates high stress.',
      'Downward bending compresses top fibers and puts bottom fibers of a simply-supported beam in tension.',
      'Elevation difference = Backsight (BS) − Foresight (FS) between consecutive level staff readings.',
    ],
    exploreItems: [
      { name: 'Reinforced Concrete Slab & Beam', role: 'Transfer floor loads horizontally while resisting bending.' },
      { name: 'Structural Column & Footing', role: 'Carry axial compression down and spread pressure on soil.' },
      { name: 'Auto Level & Staff', role: 'Measure vertical elevation offsets across a site.' },
    ],
    troubleshootScenario: {
      symptom: 'Visible diagonal cracks appear near beam-to-column supports under load.',
      cause: 'High shear forces near supports exceeded unreinforced concrete capacity.',
      fix: 'Space shear stirrups closer near beam ends where shear force diagrams peak.',
    },
    createBrief: {
      title: 'Two-Point Slope Elevation Sheet',
      deliverable: 'Record hypothetical BS/FS readings and trace the load path of one campus shelter.',
      checklist: [
        'Slab → beam → column → footing path identified',
        'Tension vs compression zones marked',
        'Drainage slope direction verified',
      ],
    },
    reflectPrompt:
      'Where would you place primary reinforcement steel inside a cantilever balcony versus a mid-span beam?',
    stages: {
      LEARN: 'Understand axial, shear, and bending stresses in framed buildings.',
      EXPLORE: 'Inspect structural frame elements and levelling instruments.',
      PRACTISE: 'Work through a beam reaction problem with the Sarvam AI tutor.',
      TROUBLESHOOT: 'Identify discontinuous load paths and shear crack zones.',
      CREATE: 'Map a simple site surveying elevation table.',
      ASSESS: 'Complete the structural tension/compression check.',
      REFLECT: 'Record one key insight connecting statics equations to real buildings.',
    },
    assessments: [
      {
        prompt: 'In a typical reinforced-concrete simply-supported beam, where does tensile stress peak under downward load?',
        options: [
          'Along the bottom fibers near mid-span',
          'At the very top edge near the supports',
          'Uniformly across the entire cross-section',
          'Outside the beam entirely',
        ],
        correctIndex: 0,
        explanation:
          'Downward bending stretches the bottom fibers near mid-span, where primary tensile steel bars are placed.',
      },
    ],
  },
  {
    id: 'chem-reactor',
    title: 'Reactor Design & Process Balances',
    world: 'engineering',
    subField: 'Chemical',
    difficulty: 'Intermediate',
    durationHours: 3.5,
    summary:
      'Apply mass conservation and residence-time intuition to compare batch, CSTR, and plug-flow chemical reactors.',
    introduction:
      'Chemical plants transform raw feedstocks efficiently by balancing conversion, selectivity, and heat removal. Start with steady-state material balances.',
    prerequisites: ['Stoichiometry and molar flow rates'],
    objectives: [
      'Write steady-state mass balance equations across a reactor boundary',
      'Compare mixing behavior in CSTR versus plug-flow reactors',
      'Evaluate exothermic runaway risks when cooling fails',
    ],
    requiredKnowledge: ['Reaction order basics', 'Energy conservation'],
    applications: ['Bioreactor scale-up', 'Water treatment plants', 'Pharmaceutical synthesis'],
    learnKeyPoints: [
      'General mass balance: Input − Output + Generation − Consumption = Accumulation.',
      'A well-mixed CSTR operates at uniform exit concentration, while a PFR transitions continuously along its length.',
      'Exothermic reactors require heat-removal capacity exceeding heat generation to prevent runaway temperatures.',
    ],
    exploreItems: [
      { name: 'Batch Reactor', role: 'Closed vessel suited for small-volume, flexible specialty runs.' },
      { name: 'CSTR (Continuous Stirred Tank)', role: 'Steady continuous mixing with uniform temperature control.' },
      { name: 'Plug-Flow Reactor (PFR)', role: 'Tubular reactor achieving high conversion per volume for positive-order kinetics.' },
    ],
    troubleshootScenario: {
      symptom: 'Continuous tank output conversion drops suddenly below target.',
      cause: 'Feed flow rate rose sharply, reducing mean residence time (τ = V / Q) below required reaction time.',
      fix: 'Restore volumetric flow rate, verify impeller mixing, or increase reactor volume/temperature safely.',
    },
    createBrief: {
      title: 'Reactor Selection Justification Note',
      deliverable: 'Choose Batch, CSTR, or PFR for a water-treatment or fermentation step with clear rationale.',
      checklist: [
        'Steady-state mass balance boundary drawn',
        'Mixing and heat-transfer constraints explained',
        'One failure mode and safety control identified',
      ],
    },
    reflectPrompt:
      'Why does strong mixing sometimes help temperature safety even when it lowers concentration driving force?',
    stages: {
      LEARN: 'Review mass conservation and ideal reactor behavior.',
      EXPLORE: 'Compare batch vessels, CSTRs, and tubular plug-flow reactors.',
      PRACTISE: 'Solve a steady-state conversion balance with Sarvam 105B.',
      TROUBLESHOOT: 'Diagnose short-circuiting and low residence time failures.',
      CREATE: 'Write a short reactor selection note for a real chemical process.',
      ASSESS: 'Pass the mass-balance conceptual check.',
      REFLECT: 'Capture one key tradeoff between conversion, safety, and scale-up cost.',
    },
    assessments: [
      {
        prompt: 'For a steady-state continuous reactor with no accumulation, what holds true for total mass?',
        options: [
          'Total mass flow rate entering equals total mass flow rate leaving',
          'Output mass always exceeds input mass',
          'Mass vanishes proportional to reaction rate',
          'Temperature determines total mass conservation',
        ],
        correctIndex: 0,
        explanation:
          'At steady state with zero accumulation, mass conservation ensures total mass flow in equals total mass flow out.',
      },
    ],
  },
  {
    id: 'cs-cyber-cloud',
    title: 'Cybersecurity & Cloud Architecture',
    world: 'engineering',
    subField: 'Computer Science',
    difficulty: 'Intermediate',
    durationHours: 3,
    summary:
      'Protect APIs, secrets, and user inputs across modern full-stack web services using least-privilege boundaries.',
    introduction:
      'Building reliable software means designing secure trust boundaries from day one: keeping keys strictly server-side, validating inputs, and handling failures gracefully.',
    prerequisites: ['Basic HTTP and REST API knowledge'],
    objectives: [
      'Separate client-side UI state from privileged server-side API credentials',
      'Apply input allowlisting, length bounds, and safe error handling',
      'Design stateless backend gateways with timeout protection',
    ],
    requiredKnowledge: ['JSON APIs', 'HTTP status codes'],
    applications: ['SaaS backends', 'IoT cloud ingestion', 'API gateways'],
    learnKeyPoints: [
      'Anything sent to browser JavaScript can be inspected—private API keys must remain strictly on the server.',
      'Validate input types, lengths, and allowlisted enum values on every backend route.',
      'Return friendly mapped errors rather than raw stack traces or upstream headers.',
    ],
    exploreItems: [
      { name: 'Environment Secrets', role: 'Inject privileged keys at runtime without committing them to Git.' },
      { name: 'Backend Proxy Route', role: 'Authenticates requests and mediates third-party API calls.' },
      { name: 'Request Validation Layer', role: 'Rejects oversized, malformed, or unexpected payloads early.' },
    ],
    troubleshootScenario: {
      symptom: 'A third-party API key appears inside browser DevTools network logs.',
      cause: 'The frontend called the external API directly using a public env variable.',
      fix: 'Move the API call behind a server-side endpoint reading process.env and revoke the leaked key.',
    },
    createBrief: {
      title: 'Minimal Threat Checklist for a Full-Stack App',
      deliverable: 'Document entry points, secret locations, and validation rules for one project.',
      checklist: [
        'All private secrets isolated to server process.env',
        'Payload bounds and allowlists documented',
        'Timeout and graceful failure behavior defined',
      ],
    },
    reflectPrompt:
      'Which trust boundary in your own projects would be easiest to overlook under hackathon time pressure?',
    stages: {
      LEARN: 'Map browser, server, and external API trust boundaries.',
      EXPLORE: 'Inspect secret storage, proxy routes, and validation layers.',
      PRACTISE: 'Ask Sarvam 105B to review a sample REST handler for missing validation.',
      TROUBLESHOOT: 'Trace how accidental VITE_ prefixes expose secrets publicly.',
      CREATE: 'Write a concise threat checklist for one project idea.',
      ASSESS: 'Complete the API secret-handling check.',
      REFLECT: 'Record one security habit you will apply to every future repository.',
    },
    assessments: [
      {
        prompt: 'Where should private third-party AI API keys live in a full-stack web application?',
        options: [
          'In React component state for faster requests',
          'In server-side environment variables accessed only by backend routes',
          'Inside index.html meta tags',
          'In public VITE_ environment variables',
        ],
        correctIndex: 1,
        explanation:
          'Frontend bundles are readable by any visitor. Keep private credentials strictly on the server behind validated proxy routes.',
      },
    ],
  },
  {
    id: 'ai-genai-literacy',
    title: 'Generative AI & Critical AI Literacy',
    world: 'ai-future',
    subField: 'Generative AI',
    difficulty: 'Beginner',
    durationHours: 2.5,
    summary:
      'Understand how large language models work, structure reliable prompts, verify outputs, and recognize hallucination risks.',
    introduction:
      'Effective engineers do not blindly copy AI output. Learn to direct multilingual models thoughtfully, ground claims in evidence, and design human-in-the-loop workflows.',
    prerequisites: ['None — open to all engineering branches'],
    objectives: [
      'Distinguish probabilistic token generation from verified factual lookup',
      'Use role, context, constraints, and verification steps in technical prompts',
      'Spot fabricated constants or citations before using AI output in designs',
    ],
    requiredKnowledge: ['Basic logical evaluation'],
    applications: ['Technical documentation', 'Code review assistance', 'Multilingual knowledge access'],
    learnKeyPoints: [
      'LLMs predict plausible next tokens from learned patterns rather than querying a guaranteed truth ledger.',
      'Supplying discipline, level, exact constraints, and active context dramatically boosts answer usefulness.',
      'Always verify numerical constants, safety thresholds, and references against authoritative standards.',
    ],
    exploreItems: [
      { name: 'System Instructions', role: 'Define educator persona, safety boundaries, and language tone.' },
      { name: 'Temperature Parameter', role: 'Controls determinism vs creative variation in token sampling.' },
      { name: 'Verification Loop', role: 'Cross-checks AI claims using datasheets, math, or simulation.' },
    ],
    troubleshootScenario: {
      symptom: 'AI response gives a polished explanation but cites an incorrect material yield strength.',
      cause: 'Probabilistic recall filled a numerical gap without external datasheet grounding.',
      fix: 'Demand units and uncertainty labels, then confirm safety-critical values in official standards.',
    },
    createBrief: {
      title: 'Discipline-Specific Verification Prompt',
      deliverable: 'Draft one reusable structured prompt template tailored to your own branch.',
      checklist: [
        'Explicit role and learner level included',
        'Output structure constrained clearly',
        'Uncertainty disclosure explicitly requested',
      ],
    },
    reflectPrompt:
      'Where did structured context change the quality of Sarvam 105B answers compared to a vague one-line question?',
    stages: {
      LEARN: 'Understand token prediction, context windows, and hallucination risks.',
      EXPLORE: 'Examine system prompts, temperature, and verification habits.',
      PRACTISE: 'Test two prompt styles inside the Skillverse AI Companion.',
      TROUBLESHOOT: 'Identify where fluent prose can mask fabricated numbers.',
      CREATE: 'Build a reusable prompt template for your core discipline.',
      ASSESS: 'Complete the AI verification judgment check.',
      REFLECT: 'Note one rule you follow before trusting AI-generated numbers.',
    },
    assessments: [
      {
        prompt: 'What is the safest engineering practice when an AI model outputs a material stress constant?',
        options: [
          'Trust it automatically whenever the explanation is polite',
          'Verify the numerical value and units against an authoritative datasheet or standard',
          'Lower the browser brightness before reading it',
          'Ask the same prompt in uppercase letters',
        ],
        correctIndex: 1,
        explanation:
          'Language models can generate plausible-sounding but incorrect numbers; critical values must be independently checked.',
      },
    ],
  },
  {
    id: 'ai-digital-twins',
    title: 'Python, IoT & Digital Twins',
    world: 'ai-future',
    subField: 'Automation & Robotics',
    difficulty: 'Intermediate',
    durationHours: 4,
    summary:
      'Link live sensor telemetry with virtual simulation models to forecast wear, drift, and thermal anomalies before failure.',
    introduction:
      'Digital twins pair real-world equipment with live virtual counterparts. By combining Python analysis, sensor feeds, and simulation logic, engineers unlock predictive maintenance.',
    prerequisites: ['Basic Python syntax', 'Introductory sensors'],
    objectives: [
      'Architect the three-layer Physical → Telemetry → Virtual Twin stack',
      'Design sensible anomaly thresholds that balance false alarms and recall',
      'Translate mechanical or chemical faults into actionable operator alerts',
    ],
    requiredKnowledge: ['Time-series signals', 'Basic statistics (mean, variance)'],
    applications: ['EV battery monitoring', 'Wind turbine maintenance', 'Smart factory lines'],
    learnKeyPoints: [
      'A digital twin updates continuously with real telemetry from its physical counterpart.',
      'Smoothing filters (moving average) reduce noisy spikes without hiding genuine sustained drift.',
      'Separating data loss (stale timestamps) from equipment faults prevents false emergency shutdowns.',
    ],
    exploreItems: [
      { name: 'Edge Sensor Node (e.g., ESP32)', role: 'Samples temperature, current, or vibration.' },
      { name: 'Telemetry Ingestion Pipeline', role: 'Validates, timestamps, and streams measurements.' },
      { name: 'Virtual State Model', role: 'Compares observed behavior against expected physical limits.' },
    ],
    troubleshootScenario: {
      symptom: 'Operator dashboard triggers 40 overheating alarms every hour despite normal machine temperature.',
      cause: 'Single raw sensor threshold reacted to electromagnetic noise spikes.',
      fix: 'Apply a short moving-average window and require persistence over N consecutive samples.',
    },
    createBrief: {
      title: 'Minimal Digital Twin Blueprint',
      deliverable: 'Sketch the three layers and two key failure indicators for a machine or bioreactor.',
      checklist: [
        'Sensors, sampling rate, and units listed',
        'Normal operating envelope vs fault alert defined',
        'Sensor-dropout fallback behavior described',
      ],
    },
    reflectPrompt:
      'What is the costliest mistake in setting an anomaly threshold too tight or too loose on a real asset?',
    stages: {
      LEARN: 'Differentiate static 3D models from telemetry-linked digital twins.',
      EXPLORE: 'Study sensors, telemetry streams, and state comparison models.',
      PRACTISE: 'Ask Sarvam 105B for a concise Python moving-average filter.',
      TROUBLESHOOT: 'Diagnose false alarms caused by sensor noise or packet loss.',
      CREATE: 'Design a digital twin blueprint for one piece of lab hardware.',
      ASSESS: 'Complete the digital twin architecture check.',
      REFLECT: 'Record how you would validate a twin before deploying it live.',
    },
    assessments: [
      {
        prompt: 'What makes a Digital Twin fundamentally different from a static 3D CAD model?',
        options: [
          'A digital twin is synced with live or periodic operational data from its physical counterpart',
          'A digital twin cannot represent geometric dimensions',
          'Static CAD models only work on mobile devices',
          'Digital twins never rely on sensors',
        ],
        correctIndex: 0,
        explanation:
          'Ongoing telemetry synchronization turns a static model into a live mirror for monitoring and prediction.',
      },
    ],
  },
  {
    id: 'ai-product-dev',
    title: 'Engineering Entrepreneurship & Product',
    world: 'ai-future',
    subField: 'Product Development',
    difficulty: 'Beginner',
    durationHours: 3,
    summary:
      'Turn prototypes into useful human products through problem discovery, rapid scoping, validation metrics, and clear iteration.',
    introduction:
      'Strong technical execution succeeds when anchored to a real human bottleneck. Learn how to move from hackathon idea to durable, user-tested solution.',
    prerequisites: ['None'],
    objectives: [
      'Frame problem statements around observed user constraints rather than buzzwords',
      'Scope a testable minimum viable prototype within tight time limits',
      'Gather qualitative feedback without leading interviewees',
    ],
    requiredKnowledge: ['Basic empathy interviewing'],
    applications: ['Campus startups', 'Open-source hardware tools', 'R&D proposal pitches'],
    learnKeyPoints: [
      'Test the riskiest assumption first before building peripheral polish.',
      'Ask open behavioral questions ("Walk me through the last time…") instead of "Would you use this?"',
      'Constraint-driven scoping beats trying to ship every feature at once.',
    ],
    exploreItems: [
      { name: 'Problem Statement Canvas', role: 'Clarifies user, bottleneck, frequency, and current workaround.' },
      { name: 'MVP Scope Slice', role: 'Targets one end-to-end working loop that proves real value.' },
      { name: 'Validation Log', role: 'Captures observed friction rather than polite opinions.' },
    ],
    troubleshootScenario: {
      symptom: 'Users praise the prototype demo enthusiastically but never return to use it.',
      cause: 'Nice-to-have novelty masked a weak underlying workflow pain point.',
      fix: 'Observe real usage unprompted and anchor around a recurring weekly need.',
    },
    createBrief: {
      title: 'One-Page Problem Validation Brief',
      deliverable: 'Write a focused brief identifying one real constraint for engineering learners or communities.',
      checklist: [
        'Specific user group and bottleneck named',
        'Existing workaround identified',
        'Single smallest testable prototype defined',
      ],
    },
    reflectPrompt:
      'Which feature would you cut first from your current project idea to ship twice as fast?',
    stages: {
      LEARN: 'Compare technology-push pitches with problem-pull discovery.',
      EXPLORE: 'Review discovery canvases, MVP slicing, and feedback loops.',
      PRACTISE: 'Stress-test your hypothesis with the Sarvam companion.',
      TROUBLESHOOT: 'Spot feature creep and polite-feedback bias early.',
      CREATE: 'Write a crisp one-page validation brief.',
      ASSESS: 'Complete the prototype prioritization check.',
      REFLECT: 'Record one assumption you plan to test with real users.',
    },
    assessments: [
      {
        prompt: 'What should a first engineering prototype primarily aim to test?',
        options: [
          'Every possible future feature at once',
          'The single riskiest assumption about whether the solution solves the core user problem',
          'Custom logo animations',
          'Multi-region enterprise billing',
        ],
        correctIndex: 1,
        explanation:
          'Focused prototypes validate the core assumption rapidly so teams iterate using real evidence.',
      },
    ],
  },
  {
    id: 'inter-biosensors',
    title: 'Biotech + Electronics: Biosensors',
    world: 'interdisciplinary',
    subField: 'Bio-Instrumentation',
    difficulty: 'Intermediate',
    durationHours: 3.5,
    simulationId: 'electronics',
    summary:
      'Bridge biochemical recognition elements with electronic transducers and indicator circuits for accessible diagnostics.',
    introduction:
      'Biosensors convert molecular interactions—like glucose oxidation or pathogen binding—into measurable electrical signals suitable for portable devices.',
    prerequisites: ['Basic circuit intuition', 'Introductory biology'],
    objectives: [
      'Trace the analyte → bioreceptor → transducer → readout signal chain',
      'Prototype a threshold indicator circuit inside the Electronics Lab',
      'Evaluate sensitivity, specificity, and drift tradeoffs',
    ],
    requiredKnowledge: ['Voltage dividers', 'Enzyme/antibody specificity'],
    applications: ['Continuous glucose monitors', 'Portable water quality probes', 'Wearable sweat sensors'],
    learnKeyPoints: [
      'Bioreceptors (enzymes, antibodies, aptamers) provide selectivity toward the target analyte.',
      'Transducers translate biological binding into current, voltage, optical, or impedance change.',
      'Signal conditioning keeps weak micro-signals readable without amplifying environmental noise.',
    ],
    exploreItems: [
      { name: 'Bioreceptor Layer', role: 'Binds specifically to the molecule of interest.' },
      { name: 'Transducer Electrode / Optical Cell', role: 'Converts biochemical change to electrical output.' },
      { name: 'Readout Indicator (Breadboard Lab)', role: 'Models threshold alert feedback with safe current limiting.' },
    ],
    troubleshootScenario: {
      symptom: 'Sensor baseline drifts steadily upward over 20 minutes with zero analyte change.',
      cause: 'Temperature variation, electrode fouling, or unstable reference ground.',
      fix: 'Add differential reference readings and recalibrate baseline before measurement.',
    },
    createBrief: {
      title: 'Low-Cost Biosensor Signal Chain',
      deliverable: 'Verify the LDR indicator readout in the Electronics Lab and outline the bioreceptor front-end.',
      checklist: [
        'Analyte and bioreceptor match specified',
        'Transducer output linked conceptually to electronic readout',
        'Noise/drift mitigation step included',
      ],
    },
    reflectPrompt:
      'How did understanding both biology and electronics simplify troubleshooting compared to viewing them separately?',
    stages: {
      LEARN: 'Trace the analyte → bioreceptor → transducer → readout pipeline.',
      EXPLORE: 'Connect concepts from the PCR Lab and Breadboard Lab.',
      PRACTISE: 'Wire an LDR-driven LED indicator inside the Electronics Lab.',
      TROUBLESHOOT: 'Identify drift, noise, and reversed indicator polarity.',
      CREATE: 'Propose one low-cost biosensor concept for local healthcare or water testing.',
      ASSESS: 'Complete the biosensor transducer check.',
      REFLECT: 'Capture what interdisciplinary link felt most impactful.',
    },
    assessments: [
      {
        prompt: 'What is the core role of the transducer inside a point-of-care biosensor?',
        options: [
          'To replace the sample collection swab',
          'To convert a biochemical binding or reaction event into a measurable electrical signal',
          'To sterilize laboratory glassware',
          'To boost Wi-Fi transmission range',
        ],
        correctIndex: 1,
        explanation:
          'The transducer bridges biology and electronics by converting molecular interactions into readable electrical values.',
      },
    ],
  },
  {
    id: 'inter-smart-farming',
    title: 'Electronics + Agriculture: Smart Farming',
    world: 'interdisciplinary',
    subField: 'AgriTech & IoT',
    difficulty: 'Beginner',
    durationHours: 3,
    simulationId: 'electronics',
    summary:
      'Design soil-moisture sensing, hysteresis relay logic, and multilingual voice alerts tailored for small-scale farms.',
    introduction:
      'Low-cost electronics paired with local-language voice alerts help farmers conserve groundwater and respond early to irrigation stress.',
    prerequisites: ['Basic circuit concepts'],
    objectives: [
      'Compare resistive versus capacitive soil moisture probes for durability',
      'Apply ON/OFF hysteresis to protect irrigation pumps from chatter',
      'Design voice-first regional language alert flows',
    ],
    requiredKnowledge: ['Analog thresholds', 'Relay switching'],
    applications: ['Automated drip irrigation', 'Greenhouse climate monitoring', 'Voice-enabled advisory'],
    learnKeyPoints: [
      'Capacitive soil probes resist corrosion far better than exposed copper resistive probes.',
      'Separate ON (dry) and OFF (wet) hysteresis thresholds stop pumps from chattering near one cutoff value.',
      'Spoken local-language alerts improve accessibility across varied literacy levels.',
    ],
    exploreItems: [
      { name: 'Capacitive Soil Sensor', role: 'Measures dielectric constant changes caused by moisture.' },
      { name: 'Relay Driver Module', role: 'Isolates low-power microcontrollers from high-current pump motors.' },
      { name: 'Voice Alert Channel (Bulbul TTS)', role: 'Delivers clear action prompts in regional languages.' },
    ],
    troubleshootScenario: {
      symptom: 'Water pump rapidly clicks ON and OFF every few seconds around dusk.',
      cause: 'Single moisture threshold reacted to tiny sensor noise fluctuations.',
      fix: 'Add hysteresis (e.g., pump ON below 35%, pump OFF above 55% moisture).',
    },
    createBrief: {
      title: 'Two-Threshold Irrigation Alert Plan',
      deliverable: 'Prototype an indicator alert in the Electronics Lab and draft one spoken alert message.',
      checklist: [
        'Low and high moisture cutoffs defined clearly',
        'Power protection and enclosure weatherproofing noted',
        'Regional-language alert drafted via Sarvam AI',
      ],
    },
    reflectPrompt:
      'Why does clear multilingual communication matter just as much as accurate sensor hardware in AgriTech?',
    stages: {
      LEARN: 'Review soil probe physics and hysteresis pump control.',
      EXPLORE: 'Inspect probes, relay isolation, and voice advisory channels.',
      PRACTISE: 'Build a threshold LED indicator in the Electronics Lab.',
      TROUBLESHOOT: 'Eliminate relay chatter with deadband hysteresis.',
      CREATE: 'Draft a farmer-friendly advisory message in your preferred Indian language.',
      ASSESS: 'Pass the AgriTech control-loop check.',
      REFLECT: 'Log one real constraint faced by rural solar-powered sensors.',
    },
    assessments: [
      {
        prompt: 'Why do smart irrigation controllers use separate ON and OFF moisture thresholds (hysteresis)?',
        options: [
          'To keep water pumps running continuously overnight',
          'To stop the pump from rapidly toggling on and off due to small sensor fluctuations',
          'To disable soil sensor calibration',
          'To draw extra current from the battery',
        ],
        correctIndex: 1,
        explanation:
          'Hysteresis introduces a protective deadband so small noise oscillations do not wear out relays and pumps.',
      },
    ],
  },
  {
    id: 'inter-intelligent-mfg',
    title: 'Mechanical + AI: Intelligent Manufacturing',
    world: 'interdisciplinary',
    subField: 'Industry 4.0',
    difficulty: 'Intermediate',
    durationHours: 3.5,
    summary:
      'Combine vibration mechanics, machining tolerances, and vision-based anomaly inspection to modernize shop floors.',
    introduction:
      'Modern factories pair mechanical precision with machine learning inspection to spot tool wear and surface defects before scrap piles up.',
    prerequisites: ['Basic manufacturing concepts', 'AI literacy'],
    objectives: [
      'Identify where vibration and thermal sensors mount near cutting zones',
      'Define precision versus recall tradeoffs in automated defect detection',
      'Prioritize human-readable alerts on noisy factory floors',
    ],
    requiredKnowledge: ['Basic statistics', 'Machining fundamentals'],
    applications: ['Tool wear forecasting', 'Automated optical inspection', 'Energy optimization'],
    learnKeyPoints: [
      'Controlled lighting and mechanical fixtures often matter more than larger neural networks in optical QA.',
      'Worn cutting tools raise spindle current draw, heat, and high-frequency vibration signatures.',
      'Balance false rejects (precision) against escaped defective parts (recall).',
    ],
    exploreItems: [
      { name: 'Ring Light & Camera Rig', role: 'Eliminates glare and shadows for repeatable inspection.' },
      { name: 'Accelerometer / Current Clamp', role: 'Tracks tool wear signatures non-invasively.' },
      { name: 'Edge Inference Unit', role: 'Flags suspect parts immediately without cloud latency.' },
    ],
    troubleshootScenario: {
      symptom: 'Good aluminum parts are suddenly flagged as cracked each afternoon.',
      cause: 'Sunlight shifting across the workbench changed glare on shiny metal surfaces.',
      fix: 'Enclose the optical station and switch to constant diffused illumination.',
    },
    createBrief: {
      title: 'Shop-Floor Retrofit Monitoring Plan',
      deliverable: 'Outline sensor placement, lighting setup, and operator alert rules for one legacy lathe or mill.',
      checklist: [
        'Two physical signals selected with units',
        'Environmental interference identified',
        'Clear operator action rule written',
      ],
    },
    reflectPrompt:
      'Why should mechanical setup stability be solved before scaling AI model complexity?',
    stages: {
      LEARN: 'Connect physical tool wear signatures with automated QA metrics.',
      EXPLORE: 'Review lighting rigs, vibration clamps, and edge inference units.',
      PRACTISE: 'Discuss edge-vs-cloud latency tradeoffs with Sarvam 105B.',
      TROUBLESHOOT: 'Diagnose afternoon glare false positives on optical stations.',
      CREATE: 'Write a retrofit plan for one workshop machine.',
      ASSESS: 'Complete the optical inspection reliability check.',
      REFLECT: 'Record one shop-floor constraint AI alone cannot fix.',
    },
    assessments: [
      {
        prompt: 'In automated surface defect inspection, what happens if lighting fluctuates unpredictably?',
        options: [
          'Vision models may trigger false positives or miss real cracks',
          'Spindle horsepower doubles automatically',
          'All machined parts become smoother',
          'Sensor calibration is no longer needed',
        ],
        correctIndex: 0,
        explanation:
          'Consistent diffused lighting is foundational for dependable optical defect detection.',
      },
    ],
  },
  {
    id: 'inter-comp-bio',
    title: 'Biotech + AI: Computational Biology',
    world: 'interdisciplinary',
    subField: 'Bioinformatics',
    difficulty: 'Intermediate',
    durationHours: 4,
    summary:
      'Explore how string algorithms, sequence alignment, and machine learning accelerate biological discovery.',
    introduction:
      'DNA and protein sequences can be analysed computationally—allowing engineers with coding backgrounds to contribute to healthcare and molecular research.',
    prerequisites: ['Basic Python intuition', 'DNA/protein basics'],
    objectives: [
      'Represent nucleotide sequences and compute GC content conceptually',
      'Understand why alignment scoring rewards matches and penalizes gaps',
      'Recognize dataset bias challenges in biological prediction models',
    ],
    requiredKnowledge: ['Pattern matching', 'Basic probability'],
    applications: ['Primer design', 'Pathogen variant tracking', 'Protein structure prediction'],
    learnKeyPoints: [
      'G-C pairs form three hydrogen bonds versus two for A-T, raising duplex melting temperature (Tm).',
      'Primer GC% typically targets 40–60% for balanced binding specificity.',
      'Alignment algorithms balance sequence matches, mismatches, and evolutionary gap penalties.',
    ],
    exploreItems: [
      { name: 'FASTA Sequence Format', role: 'Simple text representation of DNA/protein strings.' },
      { name: 'GC Content Analyzer', role: 'Guides primer melting temperature estimation.' },
      { name: 'Sequence Alignment Matrix', role: 'Highlights conserved functional motifs across species.' },
    ],
    troubleshootScenario: {
      symptom: 'Designed primer shows unstable annealing and frequent self-dimers.',
      cause: 'Extreme GC content (>75%) or palindromic sequence regions created internal hairpins.',
      fix: 'Shift primer window slightly to balance 40–60% GC content and eliminate self-complementary tails.',
    },
    createBrief: {
      title: 'Primer Check Mini-Workflow',
      deliverable: 'Work out GC% and length checks for one hypothetical 20-nucleotide DNA primer.',
      checklist: [
        'Base count and GC% calculated correctly',
        'Length falls within ~18–25 nt range',
        'Link back to PCR annealing temperature explained',
      ],
    },
    reflectPrompt:
      'How do computational checks reduce wasted reagents before anyone enters a wet lab?',
    stages: {
      LEARN: 'Link base-pair hydrogen bonding to computational GC% scoring.',
      EXPLORE: 'Inspect FASTA strings, alignment concepts, and primer rules.',
      PRACTISE: 'Walk through a Python GC% helper using Sarvam 105B.',
      TROUBLESHOOT: 'Identify hairpin loops and GC imbalance traps.',
      CREATE: 'Validate one short primer window conceptually.',
      ASSESS: 'Complete the GC-content thermodynamic check.',
      REFLECT: 'Record how coding and biology reinforced each other here.',
    },
    assessments: [
      {
        prompt: 'Why is GC content important when designing PCR primers computationally?',
        options: [
          'G-C pairs form three hydrogen bonds, directly influencing primer melting temperature (Tm)',
          'A-T pairs only exist inside plant cells',
          'GC content changes the plastic color of the PCR tube',
          'High GC content eliminates the need for Taq polymerase',
        ],
        correctIndex: 0,
        explanation:
          'Three hydrogen bonds make G-C bonds thermally stronger than two-bond A-T pairs, raising melting temperature.',
      },
    ],
  },
  {
    id: 'creative-sketching',
    title: 'Drawing & Engineering Illustration',
    world: 'creative',
    subField: 'Illustration & Visual Art',
    difficulty: 'Beginner',
    durationHours: 2,
    simulationId: 'drawing',
    summary:
      'Relax, observe, and communicate ideas visually using progressive guided exercises, shading, and freehand expression in the Creative Studio.',
    introduction:
      'Drawing is both a sharp spatial design skill and a deeply restorative human outlet. Move progressively from isometric construction cubes to perspective rooms and freeform shading—purely for craft and joy.',
    prerequisites: ['None — open to everyone'],
    objectives: [
      'Build spatial confidence using progressive geometric guide overlays',
      'Balance line weight, brush size, contrast, and directional shadow',
      'Create, save, revisit, and iterate on drawings in your creative portfolio',
    ],
    requiredKnowledge: ['Curiosity and patience'],
    applications: ['Product ideation sketching', 'Visual thinking notes', 'Personal artistic expression'],
    learnKeyPoints: [
      'Start lightly with large basic volumes (cube, cylinder, cone) before adding small surface details.',
      'Consistent light direction creates convincing 3D form via light, midtone, and shadow faces.',
      'Drawing freely without judging perfection builds calm observation and visual fluency.',
    ],
    exploreItems: [
      { name: 'Pencil & Eraser', role: 'Explore light construction strokes and clean revisions.' },
      { name: 'Color Swatches & Picker', role: 'Pair cool shadows with warm highlights for depth.' },
      { name: 'Progressive Guide Overlays', role: 'Isometric, One-Point, Mechanical Shading, and Two-Point grids.' },
    ],
    troubleshootScenario: {
      symptom: 'A sketched object looks flat or tilted awkwardly.',
      cause: 'Edges drift off shared vanishing points or all faces share identical brightness.',
      fix: 'Toggle a perspective or isometric guide and shade one side noticeably darker than the lit face.',
    },
    createBrief: {
      title: 'Personal Three-Tone Sketch',
      deliverable: 'Complete one guided challenge inside the Creative Drawing Studio and save it to your gallery.',
      checklist: [
        'Light structure established first',
        'At least two distinct values (lit side vs shaded side)',
        'Saved with a meaningful title and revisited in Portfolio',
      ],
    },
    reflectPrompt:
      'Did sketching feel calmer once you focused on simple shapes instead of perfecting every edge immediately?',
    stages: {
      LEARN: 'Study how complex forms reduce to simple volumes and light directions.',
      EXPLORE: 'Test brushes, colors, undo, and progressive guide overlays.',
      PRACTISE: 'Complete Level 1 Isometric Form and Level 2 Perspective warm-ups.',
      TROUBLESHOOT: 'Correct skewed proportions and flat uniform shading.',
      CREATE: 'Finish one structured drawing challenge and save it to your Creative Portfolio.',
      ASSESS: 'Complete the visual construction principle check.',
      REFLECT: 'Note what you enjoyed expressing visually beyond technical rules.',
    },
    assessments: [
      {
        prompt: 'Why do artists sketch light construction shapes before drawing fine final lines?',
        options: [
          'To resolve proportions, balance, and perspective early before committing bold strokes',
          'Because erasers cannot remove dark pixels',
          'To make the canvas load faster',
          'To restrict drawings to monochrome gray',
        ],
        correctIndex: 0,
        explanation:
          'Starting lightly lets you solve scale and structure comfortably before layering darker expressive details.',
      },
    ],
  },
  {
    id: 'creative-storytelling',
    title: 'Creative Writing & Storytelling',
    world: 'creative',
    subField: 'Communication & Narrative',
    difficulty: 'Beginner',
    durationHours: 2,
    summary:
      'Craft moving stories, clear engineering pitches, and spoken narratives—and listen back to your prose in Indian languages.',
    introduction:
      'Emotion and clarity turn technical work into ideas people remember. Practise pacing, vivid imagery, and authentic voice—for fiction, short films, or clear human presentations.',
    prerequisites: ['None'],
    objectives: [
      'Structure narratives around human tension, discovery, and resolution',
      'Translate dense jargon into vivid, accessible imagery',
      'Hear rhythm and pacing using Bulbul v4 Flash spoken playback',
    ],
    requiredKnowledge: ['None'],
    applications: ['Hackathon storytelling', 'Essays & short fiction', 'Filmmaking & podcasts'],
    learnKeyPoints: [
      'Concrete sensory scenes connect faster than abstract adjectives.',
      'Reading aloud—or listening with TTS—immediately reveals clunky phrasing.',
      'Open with human context before introducing specialized technical terms.',
    ],
    exploreItems: [
      { name: 'Narrative Arc', role: 'Setup → Tension → Insight → Resolution.' },
      { name: 'Plain-Language Reframer', role: 'Turns dense jargon into relatable analogies.' },
      { name: 'Spoken Playback (Bulbul TTS)', role: 'Checks cadence and emotional warmth aloud.' },
    ],
    troubleshootScenario: {
      symptom: 'Listeners lose focus halfway through your explanation.',
      cause: 'Too many technical acronyms stacked before establishing why the problem matters.',
      fix: 'Anchor the opening sentence on one relatable person or tangible moment.',
    },
    createBrief: {
      title: '150-Word Human-First Narrative',
      deliverable: 'Draft one short story or project pitch and hear it aloud in your preferred language.',
      checklist: [
        'Clear opening scene with human stakes',
        'No unexplained jargon walls',
        'Read aloud or tested with Bulbul TTS',
      ],
    },
    reflectPrompt:
      'Which sentence changed most noticeably once you heard it spoken aloud?',
    stages: {
      LEARN: 'Compare dry feature summaries with concrete human storytelling.',
      EXPLORE: 'Explore narrative arcs, plain-language framing, and pacing.',
      PRACTISE: 'Draft an opening paragraph inside the AI Companion.',
      TROUBLESHOOT: 'Trim filler words and unexplained jargon clusters.',
      CREATE: 'Write a 150-word story or pitch in your preferred Indian language.',
      ASSESS: 'Complete the audience clarity check.',
      REFLECT: 'Record how voice rhythm influenced your writing.',
    },
    assessments: [
      {
        prompt: 'What helps an audience connect immediately with an unfamiliar engineering idea?',
        options: [
          'Starting with a relatable human situation and concrete outcome before diving into jargon',
          'Listing every equation on slide one in tiny text',
          'Speaking rapidly without pauses',
          'Hiding why the project matters',
        ],
        correctIndex: 0,
        explanation:
          'Starting with human experience builds shared context before technical depth is introduced.',
      },
    ],
  },
  {
    id: 'creative-sound-photo',
    title: 'Photography & Sound Design Foundations',
    world: 'creative',
    subField: 'Visual & Audio Arts',
    difficulty: 'Beginner',
    durationHours: 2.5,
    summary:
      'Explore framing, natural light, acoustic atmosphere, and layered sound—bridging engineering perception with artistic emotion.',
    introduction:
      'Cameras and microphones are instruments of physics guided by feeling. Learn how exposure, shadow direction, and acoustic texture shape mood in photography and filmmaking.',
    prerequisites: ['None'],
    objectives: [
      'Compose balanced frames using negative space and leading lines',
      'Relate aperture, shutter speed, and ISO to motion and depth of field',
      'Layer ambience, dialogue, and subtle rhythm for expressive audio',
    ],
    requiredKnowledge: ['None'],
    applications: ['Documentary photography', 'Short films & reels', 'Game & interactive audio'],
    learnKeyPoints: [
      'Wider apertures (f/1.8) admit more light and create shallow background blur; narrower apertures (f/11) keep landscapes sharp.',
      'Directional side light carves texture and emotion far better than flat frontal light.',
      'Ambient room tone, foley detail, and silence shape mood as powerfully as melody.',
    ],
    exploreItems: [
      { name: 'Exposure Triangle', role: 'Balances aperture, shutter speed, and ISO.' },
      { name: 'Composition Grid', role: 'Places subjects along balanced thirds and leading lines.' },
      { name: 'Audio Layers', role: 'Blends clear foreground voice with quiet natural ambience.' },
    ],
    troubleshootScenario: {
      symptom: 'Indoor portrait looks harsh, flat, and slightly noisy.',
      cause: 'Direct overhead flash flattened shadow shape while high ISO introduced grain.',
      fix: 'Move beside a window for soft directional side light and lower ISO.',
    },
    createBrief: {
      title: 'Light & Sound Mood Study',
      deliverable: 'Describe one composed frame paired with three acoustic layers you hear nearby.',
      checklist: [
        'Light source angle and shadow mood noted',
        'Aperture / depth-of-field intent stated',
        'Foreground, midground, and background sound layers listed',
      ],
    },
    reflectPrompt:
      'What quiet background sound around you did you only notice after listening intentionally?',
    stages: {
      LEARN: 'Review light direction, exposure physics, and acoustic layering.',
      EXPLORE: 'Observe framing grids and ambient sound around your space.',
      PRACTISE: 'Discuss one exposure-triangle tradeoff with Sarvam 105B.',
      TROUBLESHOOT: 'Fix harsh flat lighting and clipped highlights.',
      CREATE: 'Write a paired photography + soundscape mood note.',
      ASSESS: 'Complete the aperture and depth-of-field check.',
      REFLECT: 'Record one observation about light or sound that shifted your perception.',
    },
    assessments: [
      {
        prompt: 'Which camera adjustment widens background blur (shallower depth of field) for a portrait?',
        options: [
          'Using a wider aperture (lower f-number like f/1.8)',
          'Raising ISO to its maximum limit',
          'Using a narrower aperture like f/16',
          'Turning off the screen brightness',
        ],
        correctIndex: 0,
        explanation:
          'A wider aperture (lower f-number) lets more light in and narrows the plane of sharp focus.',
      },
    ],
  },
];
