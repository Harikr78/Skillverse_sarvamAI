import { INDIAN_LANGUAGES, SKILL_CATALOG } from './catalog';
import { SKILL_PREREQUISITES } from './expansion';
import type {
  AssessmentQuestion,
  CourseCategory,
  CourseDefinition,
  CourseStageContent,
  CourseStageId,
  GlossaryEntry,
  SimulationId,
  SkillModule,
  WorldId,
} from '../types/skillverse';

export const UNIVERSAL_STAGES: Array<{ id: CourseStageId; number: string; label: string; short: string }> = [
  { id: 'foundations', number: '01', label: 'Foundations', short: 'Foundations' },
  { id: 'terminology', number: '02', label: 'Core Concepts & Terminology', short: 'Concepts' },
  { id: 'theory', number: '03', label: 'Principles & Theory', short: 'Principles' },
  { id: 'tools', number: '04', label: 'Tools & Equipment', short: 'Tools' },
  { id: 'worked-examples', number: '05', label: 'Worked Examples', short: 'Examples' },
  { id: 'guided-practice', number: '06', label: 'Guided Practice', short: 'Guided' },
  { id: 'independent-exercises', number: '07', label: 'Independent Exercises', short: 'Practice' },
  { id: 'intermediate-advanced', number: '08', label: 'Intermediate & Advanced Techniques', short: 'Advanced' },
  { id: 'troubleshooting', number: '09', label: 'Troubleshooting & Debugging', short: 'Debug' },
  { id: 'real-world-projects', number: '10', label: 'Real-World Projects', short: 'Project' },
  { id: 'assessment', number: '11', label: 'Assessment', short: 'Assess' },
  { id: 'professional-application', number: '12', label: 'Professional & Freelance Application', short: 'Pro Use' },
];

export const ALL_SUPPORTED_LANGUAGES = INDIAN_LANGUAGES.map((l) => l.label);

interface RichCourseSeed {
  id: string;
  title: string;
  world: WorldId;
  category: CourseCategory;
  subField: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationHours: number;
  simulationId?: SimulationId;
  summary: string;
  introduction: string;
  prerequisites: string[];
  prerequisiteCourseIds?: string[];
  objectives: string[];
  requiredSoftware: string[];
  requiredEquipment: string[];
  freeAlternatives: string[];
  applications: string[];
  professionalApplications: string[];
  freelanceUseCases: string[];
  glossary: GlossaryEntry[];
  foundations: string[];
  theory: string[];
  toolsDetail: string[];
  workedExample: string[];
  guidedPractice: string[];
  independentExercises: string[];
  advancedTopics: string[];
  troubleshootSymptom: string;
  troubleshootCause: string;
  troubleshootFix: string;
  projectTitle: string;
  projectDeliverable: string;
  projectChecklist: string[];
  diagnosticQuestions: AssessmentQuestion[];
  assessments: AssessmentQuestion[];
  reflectPrompt: string;
  tags: string[];
  learningResources: Array<{
    title: string;
    type: 'Free Guide' | 'Documentation' | 'Tool' | 'Practice';
    note: string;
  }>;
}

function buildStagesFromSeed(s: RichCourseSeed): CourseStageContent[] {
  return [
    {
      id: 'foundations',
      title: 'Foundations',
      summary: `What ${s.title} solves and how beginners get oriented quickly.`,
      body: s.foundations,
      actionPrompt: `Review why ${s.subField} matters and note which prerequisite feels least familiar.`,
      hint: 'Use the AI Tutor drawer ("Teach from the beginning") if any starting idea feels unfamiliar.',
    },
    {
      id: 'terminology',
      title: 'Core Concepts & Terminology',
      summary: 'Shared vocabulary used by practitioners, teams, and clients.',
      body: s.glossary.map((g) => `${g.term}: ${g.definition}`),
      actionPrompt: 'Say back two terms in your own words to lock them in.',
      hint: 'Open the Glossary tab anytime while working through exercises.',
    },
    {
      id: 'theory',
      title: 'Principles & Theory',
      summary: 'The underlying rules that hold true across every tool or platform.',
      body: s.theory,
      actionPrompt: 'Identify one principle you can apply even if you change software later.',
    },
    {
      id: 'tools',
      title: 'Tools & Equipment',
      summary: 'Recommended tools, hardware, and zero-cost alternatives.',
      body: [
        `Common software: ${s.requiredSoftware.join(', ')}.`,
        `Helpful equipment: ${s.requiredEquipment.join(', ')}.`,
        `Free / accessible alternatives: ${s.freeAlternatives.join(', ')}.`,
      ],
      actionPrompt: 'Pick one free tool you already have access to so you can practice immediately.',
    },
    {
      id: 'worked-examples',
      title: 'Worked Examples',
      summary: 'Step-by-step walkthrough showing decisions, not just finished output.',
      body: s.workedExample,
      actionPrompt: 'Trace why each decision was made before moving to hands-on practice.',
    },
    {
      id: 'guided-practice',
      title: 'Guided Practice',
      summary: 'Structured first hands-on session with clear guardrails.',
      body: s.guidedPractice,
      actionPrompt: s.simulationId
        ? 'Launch the connected interactive studio to complete this guided drill.'
        : 'Follow each numbered step on your own workspace and note one friction point.',
    },
    {
      id: 'independent-exercises',
      title: 'Independent Exercises',
      summary: 'Practice drills you complete without step-by-step handholding.',
      body: s.independentExercises,
      actionPrompt: 'Pick at least one exercise and time-box it to 20–30 minutes.',
    },
    {
      id: 'intermediate-advanced',
      title: 'Intermediate & Advanced Techniques',
      summary: 'Workflows that elevate good student work into dependable craft.',
      body: s.advancedTopics,
      actionPrompt: 'Ask the AI Tutor for an advanced explanation of whichever technique interests you most.',
    },
    {
      id: 'troubleshooting',
      title: 'Troubleshooting & Debugging',
      summary: 'Recognise the most common failure patterns and fix them cleanly.',
      body: [
        `Common symptom: ${s.troubleshootSymptom}`,
        `Likely cause: ${s.troubleshootCause}`,
        `How to fix: ${s.troubleshootFix}`,
      ],
      actionPrompt: 'Write down how you would catch this issue earlier in your workflow.',
    },
    {
      id: 'real-world-projects',
      title: 'Real-World Projects',
      summary: s.projectTitle,
      body: [s.projectDeliverable, ...s.projectChecklist.map((c) => `Checklist: ${c}`)],
      actionPrompt: 'Document your project summary below to save it inside your local portfolio.',
    },
    {
      id: 'assessment',
      title: 'Assessment',
      summary: 'Verify your practical understanding across key scenarios.',
      body: [
        `Complete ${s.assessments.length} scenario-based check${s.assessments.length === 1 ? '' : 's'} below to record your mastery score in browser-local history.`,
      ],
      actionPrompt: 'Answer carefully and review explanations for any missed question.',
    },
    {
      id: 'professional-application',
      title: 'Professional & Freelance Application',
      summary: 'How this skill translates to teams, portfolios, and client work.',
      body: [
        `Industry roles & uses: ${s.professionalApplications.join(' · ')}.`,
        `Freelance deliverables: ${s.freelanceUseCases.join(' · ')}.`,
        s.reflectPrompt,
      ],
      actionPrompt: 'Record your reflection and pick one portfolio-ready piece to share publicly.',
    },
  ];
}

function buildSeedCourse(s: RichCourseSeed): CourseDefinition {
  return {
    id: s.id,
    title: s.title,
    world: s.world,
    category: s.category,
    subField: s.subField,
    difficulty: s.difficulty,
    durationHours: s.durationHours,
    simulationId: s.simulationId,
    summary: s.summary,
    introduction: s.introduction,
    prerequisites: s.prerequisites,
    prerequisiteCourseIds: s.prerequisiteCourseIds,
    objectives: s.objectives,
    requiredKnowledge: s.prerequisites,
    requiredSoftware: s.requiredSoftware,
    requiredEquipment: s.requiredEquipment,
    freeAlternatives: s.freeAlternatives,
    supportedLanguages: ALL_SUPPORTED_LANGUAGES,
    applications: s.applications,
    professionalApplications: s.professionalApplications,
    freelanceUseCases: s.freelanceUseCases,
    learningResources: s.learningResources,
    glossary: s.glossary,
    practicalExercises: s.independentExercises,
    curriculum: buildStagesFromSeed(s),
    diagnosticQuestions: s.diagnosticQuestions,
    assessments: s.assessments,
    createBrief: {
      title: s.projectTitle,
      deliverable: s.projectDeliverable,
      checklist: s.projectChecklist,
    },
    troubleshootScenario: {
      symptom: s.troubleshootSymptom,
      cause: s.troubleshootCause,
      fix: s.troubleshootFix,
    },
    reflectPrompt: s.reflectPrompt,
    tags: s.tags,
  };
}

const EXPANDED_SEEDS: RichCourseSeed[] = [
  // ---------- VISUAL & CREATIVE ----------
  {
    id: 'creative-video-editing',
    title: 'Video Editing: Beginner to Professional',
    world: 'creative',
    category: 'Visual & Creative',
    subField: 'Video Editing',
    difficulty: 'Beginner',
    durationHours: 8,
    simulationId: 'video-editing',
    summary:
      'Master storytelling cuts, multi-track timelines, J/L audio edits, pacing, colour correction, subtitles, and client-ready exports.',
    introduction:
      'Strong video editing is invisible storytelling. Whether editing YouTube tutorials, short-form reels, documentaries, or client promos, this 12-stage path takes you from understanding frame rates and media organisation to sound design, colour grading, and professional delivery.',
    prerequisites: ['Basic laptop or smartphone file management'],
    objectives: [
      'Understand resolution, frame rates, codecs, and clean project folder structures',
      'Build cohesive rough cuts using A-roll, B-roll, J-cuts, L-cuts, and pacing',
      'Balance dialogue, music, and SFX levels with readable subtitles',
      'Apply basic colour correction, export presets, and client revision workflows',
    ],
    requiredSoftware: ['DaVinci Resolve (Free)', 'CapCut Desktop', 'Adobe Premiere Pro (optional)'],
    requiredEquipment: ['Laptop or mid-range smartphone', 'Headphones for audio checks'],
    freeAlternatives: ['DaVinci Resolve Free', 'Kdenlive', 'Skillverse Timeline Lab (conceptual practice)'],
    applications: ['YouTube education', 'Short-form social reels', 'Event films', 'Product explainers'],
    professionalApplications: ['Post-production editor', 'YouTube channel editor', 'Documentary assistant', 'Agency reel specialist'],
    freelanceUseCases: ['Monthly YouTube editing retainers', 'Short-form repurposing packs', 'Podcast video clips', 'Brand launch reels'],
    glossary: [
      { term: 'A-Roll & B-Roll', definition: 'A-roll carries the primary speaker/story; B-roll visually illustrates or covers cuts.' },
      { term: 'J-Cut / L-Cut', definition: 'Audio starts before the next video cut (J-cut) or lingers after the cut (L-cut) for seamless flow.' },
      { term: 'Frame Rate (FPS)', definition: 'Frames displayed per second (24 fps cinematic, 30 fps web/talking head, 60 fps smooth motion/slow-mo).' },
      { term: 'Bitrate', definition: 'Data per second in the exported video; governs visual sharpness versus file size.' },
      { term: 'Timeline Tracks', definition: 'Stacked horizontal layers separating primary video, overlays, voiceover, SFX, and music.' },
    ],
    foundations: [
      'Editing is choosing what to remove so the viewer stays engaged from the first 3 seconds to the payoff.',
      'Every project begins by organising raw footage, audio, music, graphics, and exports into predictable folders before cutting a single frame.',
      'Practice inside the Skillverse Video Editing Timeline Lab to learn track hierarchy, cuts, transitions, and export sizing concepts immediately.',
    ],
    theory: [
      'Cut on action or emotional beats so transitions feel motivated rather than distracting.',
      'Audio matters more than 4K resolution: viewers forgive soft footage faster than harsh, clipping, or uneven dialogue.',
      'Match frame rates intentionally: shoot 60 fps only when you plan to slow motion cleanly on a 24 or 30 fps timeline.',
    ],
    toolsDetail: ['DaVinci Resolve Free', 'Kdenlive', 'CapCut', 'Audacity for dialogue cleanup'],
    workedExample: [
      '1. Import clips into /01_Footage, /02_Audio, /03_B_Roll, /04_Music.',
      '2. Lay down the full voiceover or A-roll first and trim pauses ("radio edit").',
      '3. Add B-roll over jump cuts and insert a J-cut 12 frames before the topic shift.',
      '4. Mix dialogue around −6 dB to −12 dB and lower background music to −24 dB during speech.',
      '5. Export H.264 MP4 at 1080p / 30 fps / 12–16 Mbps for crisp YouTube upload.',
    ],
    guidedPractice: [
      'Open the Video Editing Timeline Lab and inspect the Video, B-Roll, Voiceover, and Music tracks.',
      'Trim dead air from the opening clip, switch transition styles, and compare export file size across 1080p vs 4K.',
      'Notice how lowering music gain keeps the voiceover track clear.',
    ],
    independentExercises: [
      'Cut a 60-second story using only 3 raw phone clips and natural ambient sound.',
      'Edit one talking-head explanation with at least 4 relevant B-roll cutaways and burnt-in captions.',
      'Recreate the pacing of your favourite 30-second educational video by logging every cut timestamp.',
    ],
    advancedTopics: [
      'Speed ramping with optical flow for smooth product transitions.',
      'Color wheels: balance exposure and white balance (correction) before applying creative mood (grading).',
      'Proxy workflows so 4K footage edits smoothly on entry-level laptops.',
      'Client revision control: timestamped review notes (v1_rough, v2_fine, v3_final).',
    ],
    troubleshootSymptom: 'Background music drowns out the speaker on phone speakers and exports look blocky.',
    troubleshootCause: 'Music sits too close to dialogue loudness (−8 dB) and export bitrate was left too low (<4 Mbps for 1080p).',
    troubleshootFix: 'Duck music to roughly −22 to −28 dB under speech, apply a gentle compressor to dialogue, and export 1080p H.264 at 12–16 Mbps.',
    projectTitle: '60-Second Portfolio Story Cut & Delivery Sheet',
    projectDeliverable: 'Plan or edit a 60-second explainer showing hook, B-roll pacing, audio levels, and export specs.',
    projectChecklist: [
      'Clear 3-second opening hook',
      'Audio tracks balanced (dialogue clearly above music)',
      'Subtitles/captions legible with safe margins',
      'Target resolution, FPS, and bitrate recorded',
    ],
    diagnosticQuestions: [
      {
        prompt: 'What is a J-cut used for in editing?',
        options: [
          'Making the audio of the next shot begin slightly before its video appears',
          'Converting horizontal footage into vertical format',
          'Increasing camera ISO in post-production',
          'Deleting silent tracks automatically',
        ],
        correctIndex: 0,
        explanation: 'A J-cut brings the incoming scene’s audio underneath the outgoing picture, creating smoother transitions.',
      },
      {
        prompt: 'Why do editors often organise raw clips into numbered folders before cutting?',
        options: [
          'It doubles CPU rendering speed automatically',
          'It prevents missing-media links and speeds up client revisions',
          'Video platforms require numbered subfolders to upload',
          'It removes background noise automatically',
        ],
        correctIndex: 1,
        explanation: 'Predictable folder structure keeps timelines relinkable, searchable, and safe to hand off.',
      },
    ],
    assessments: [
      {
        prompt: 'A talking-head video has clean lighting, but viewers click away because the music overwhelms the voice. What is the best fix?',
        options: [
          'Lower the background music track beneath −22 dB during speech and keep dialogue peaking around −6 dB',
          'Export the video in 4K 60 fps instead of 1080p',
          'Add faster zoom transitions between sentences',
          'Convert the video to black and white',
        ],
        correctIndex: 0,
        explanation: 'Clear separation between dialogue and music levels ensures comprehension on small phone/laptop speakers.',
      },
      {
        prompt: 'Which frame rate is most practical when you want crisp slow-motion footage played back on a 30 fps timeline?',
        options: ['12 fps', '24 fps', '60 fps', '15 fps'],
        correctIndex: 2,
        explanation: 'Shooting at 60 fps lets you slow footage to 50% smoothly on a 30 fps timeline without choppy frames.',
      },
    ],
    reflectPrompt: 'Which editing habit—cutting silence tightly, balancing audio, or planning B-roll—improved your storytelling most?',
    tags: ['video', 'editing', 'youtube', 'reels', 'timeline', 'creative', 'freelancing', 'content'],
    learningResources: [
      { title: 'DaVinci Resolve Official Free Training', type: 'Free Guide', note: 'Comprehensive free textbook & project files for real desktop editing.' },
      { title: 'Skillverse Video Editing Timeline Lab', type: 'Practice', note: 'Conceptual browser simulator for tracks, pacing, and export estimation.' },
      { title: 'YouTube Upload Encoding Specs', type: 'Documentation', note: 'Reference bitrates and codecs for crisp web delivery.' },
    ],
  },
  {
    id: 'creative-drawing-fundamentals',
    title: 'Drawing & Sketching: Zero to Confident Art',
    world: 'creative',
    category: 'Visual & Creative',
    subField: 'Drawing & Illustration',
    difficulty: 'Beginner',
    durationHours: 7,
    simulationId: 'drawing',
    summary:
      'Build confident hand control, break objects into 3D shapes, master proportion, perspective, light & shadow, and expressive illustration.',
    introduction:
      'Drawing is not a mystical gift—it is visual observation paired with repeatable structure. This path takes you from shoulder-driven warm-up lines to 3D forms, shading values, perspective, and finished illustrations inside the Creative Digital Studio.',
    prerequisites: ['None — open to complete beginners'],
    objectives: [
      'Draw confident lines and ellipses without scratchy wrist hesitation',
      'Construct complex subjects from cubes, cylinders, and spheres',
      'Apply 1-point and 2-point perspective and consistent light direction',
      'Create depth using tonal value contrast and clean composition',
    ],
    requiredSoftware: ['Skillverse Creative Studio', 'Krita (Free)', 'Sketchbook (Free)'],
    requiredEquipment: ['Paper & HB/2B pencil, or mouse/tablet'],
    freeAlternatives: ['A4 copy paper & ballpoint pen', 'Krita', 'Skillverse Creative Digital Studio'],
    applications: ['Product sketching', 'UI wireframes', 'Comics & illustration', 'Storyboarding'],
    professionalApplications: ['Concept artist', 'Industrial design sketcher', 'Storyboard artist', 'Book/editorial illustrator'],
    freelanceUseCases: ['Custom portrait/character commissions', 'Brand mascot design', 'Explainer visual boards', 'Book cover art'],
    glossary: [
      { term: 'Line Confidence', definition: 'Single decisive strokes drawn from the elbow or shoulder rather than slow hairy lines.' },
      { term: 'Value Scale', definition: 'The range from bright white highlight through midtones to deep core and cast shadows.' },
      { term: 'Vanishing Point', definition: 'Point on the horizon line where parallel receding lines appear to converge.' },
      { term: 'Silhouette', definition: 'The outer contour of a subject; readable silhouettes make designs instantly clear.' },
    ],
    foundations: [
      'Everyone begins by seeing symbols (eyes, houses) instead of shapes and angles. Learning to observe real proportions unlocks rapid growth.',
      'Start every session with 3 minutes of loose straight lines, curves, and circles drawn across the whole canvas.',
      'Use separate layers (Construction, Ink, Color/Value) in the Creative Digital Studio to iterate fearlessly.',
    ],
    theory: [
      'All complex objects simplify into boxes, cylinders, cones, and spheres rotated in 3D space.',
      'Light obeys one direction per scene: Highlight → Midtone → Core Shadow → Reflected Light → Cast Shadow.',
      'Contrast draws the viewer’s eye first—save your darkest shadows and crispest edges for the focal point.',
    ],
    toolsDetail: ['Pencil & sketchbook', 'Krita (free)', 'Skillverse 3-layer Creative Studio'],
    workedExample: [
      '1. Lightly block out a coffee mug as a vertical cylinder tilted slightly forward.',
      '2. Check ellipse width: the bottom curve looks slightly rounder than the top opening due to perspective.',
      '3. Place one light source top-left; shade the right side of the cylinder and cast an oval shadow rightward.',
      '4. Reinforce the outer contour slightly darker than interior lines.',
    ],
    guidedPractice: [
      'Launch the Creative Digital Studio on the Construction layer.',
      'Sketch an isometric cube and cylinder using light strokes, then switch to the Ink layer for clean final edges.',
      'Drop onto the Color/Value layer and block one light side and one shadow side.',
    ],
    independentExercises: [
      'Draw 5 everyday desk objects using only basic 3D boxes and cylinders.',
      'Create a 5-step grayscale value strip from white to dark charcoal.',
      'Sketch the same simple room corner in 1-point perspective with a horizon line at eye level.',
    ],
    advancedTopics: [
      'Dynamic line weight: thicker strokes on shadow sides and overlapping foreground edges.',
      'Atmospheric perspective: lower contrast and softer edges for distant background forms.',
      'Gesture drawing: capturing motion and balance in 60-second poses before anatomy details.',
    ],
    troubleshootSymptom: 'Drawings look flat and "stuck to the page" even after lots of shading.',
    troubleshootCause: 'Missing clear value separation and inconsistent light direction across forms.',
    troubleshootFix: 'Squint at your drawing—merge all midtones into 3 crisp value groups (light, mid, dark) and anchor one consistent cast shadow.',
    projectTitle: 'Layered Value & Perspective Study',
    projectDeliverable: 'Save a 3-layer sketch in the Creative Studio demonstrating form, perspective, and clear light/shadow.',
    projectChecklist: [
      'Basic 3D construction drawn cleanly on Layer 1',
      'Confident linework separated onto Layer 2',
      'Consistent light direction with core and cast shadow on Layer 3',
    ],
    diagnosticQuestions: [
      {
        prompt: 'What helps most when complex objects feel overwhelming to draw?',
        options: [
          'Adding tiny texture details first',
          'Breaking the subject down into simple 3D shapes like boxes, cylinders, and spheres',
          'Pressing as hard as possible with the pencil',
          'Drawing only one tiny corner at a time without looking at the whole shape',
        ],
        correctIndex: 1,
        explanation: 'Simple 3D primitives establish accurate proportion and perspective before surface details.',
      },
    ],
    assessments: [
      {
        prompt: 'On a 1-point perspective drawing, where do parallel lines moving directly away from the viewer meet?',
        options: [
          'At a vanishing point on the horizon line',
          'At the bottom-left corner of the page',
          'They curve upward into circles',
          'They stay strictly vertical',
        ],
        correctIndex: 0,
        explanation: 'Parallel receding lines converge at a vanishing point sitting on the viewer’s eye-level horizon line.',
      },
    ],
    reflectPrompt: 'Which change made your sketch feel noticeably more three-dimensional: clean construction shapes or stronger shadow values?',
    tags: ['drawing', 'sketching', 'art', 'illustration', 'creative', 'perspective', 'design'],
    learningResources: [
      { title: 'Skillverse Creative Digital Studio', type: 'Practice', note: 'Built-in 3-layer sketching canvas with guided prompts.' },
      { title: 'Krita Open-Source Painting App', type: 'Tool', note: 'Free professional desktop illustration & sketching suite.' },
    ],
  },
  {
    id: 'creative-graphic-design',
    title: 'Graphic Design & Typography Systems',
    world: 'creative',
    category: 'Visual & Creative',
    subField: 'Graphic Design',
    difficulty: 'Beginner',
    durationHours: 6,
    simulationId: 'design-typography',
    summary:
      'Design legible posters, social graphics, decks, and brand layouts using grid alignment, typographic scale, colour harmony, and WCAG contrast.',
    introduction:
      'Good graphic design makes complex messages effortless to read. Learn how hierarchy, spacing, font pairings, and contrast turn cluttered slides or posters into crisp visual communication.',
    prerequisites: ['None'],
    objectives: [
      'Apply proximity, alignment, repetition, and contrast (PARC) to real layouts',
      'Pair display and body typefaces using intentional scale ratios',
      'Verify foreground/background legibility with WCAG AA contrast ratios',
    ],
    requiredSoftware: ['Skillverse Design & Typography Canvas', 'Figma (Free)', 'Canva (Free)'],
    requiredEquipment: ['Laptop or tablet browser'],
    freeAlternatives: ['Figma Free', 'Penpot (open-source)', 'Inkscape'],
    applications: ['Posters & banners', 'Pitch decks', 'Social carousels', 'Brand identity'],
    professionalApplications: ['Graphic designer', 'Brand identity designer', 'Presentation specialist', 'Marketing designer'],
    freelanceUseCases: ['Social media template packs', 'Startup pitch deck redesigns', 'Event poster kits', 'Brand style guides'],
    glossary: [
      { term: 'Visual Hierarchy', definition: 'Guiding the eye in order: headline first, supporting line second, action or detail last.' },
      { term: 'WCAG Contrast Ratio', definition: 'Luminance ratio between text and background (≥ 4.5:1 for normal body text).' },
      { term: 'Leading / Line Height', definition: 'Vertical spacing between lines of text (1.4–1.65× for comfortable body reading).' },
      { term: 'Grid System', definition: 'Invisible columns and margins aligning every element cleanly across a layout.' },
    ],
    foundations: [
      'Whitespace is not wasted space—it gives the viewer’s eye breathing room to separate important ideas.',
      'Limit most designs to 2 typefaces, 1 dominant accent color, and 3 clear text sizes.',
    ],
    theory: [
      'Use a consistent type scale (such as 1.25× or 1.414×) so headlines and body copy feel mathematically harmonious.',
      'Align every element to a shared grid line—random offsets make even pretty fonts feel amateurish.',
    ],
    toolsDetail: ['Figma', 'Penpot', 'Inkscape', 'Skillverse Design & Typography Canvas'],
    workedExample: [
      'Start with an event poster: 12-column grid, 48 px margin, bold Outfit headline at 44 px, Plus Jakarta Sans body at 15 px, deep slate background with high-contrast off-white text (>12:1 contrast).',
    ],
    guidedPractice: [
      'Open the Design & Typography Canvas and toggle the 12-column grid overlay.',
      'Test three palette harmonies and check the live WCAG contrast readout until both headline and body pass AA.',
    ],
    independentExercises: [
      'Redesign a cluttered college event flyer using only 2 fonts, 1 accent color, and strong alignment.',
      'Create a 3-slide mini pitch deck cover, problem slide, and metric highlight.',
    ],
    advancedTopics: [
      'Optical alignment for rounded letters and icons.',
      'Variable fonts and responsive modular grids for multi-channel campaigns.',
    ],
    troubleshootSymptom: 'A poster looks "busy" and viewers miss the main event date or call to action.',
    troubleshootCause: 'Too many equal-sized elements, centered-everything alignment, and weak luminance contrast.',
    troubleshootFix: 'Cut font families down to 2, push supporting details smaller and lower-contrast, and anchor the primary date/CTA on a clear grid edge.',
    projectTitle: 'Accessible Poster & Typography Spec',
    projectDeliverable: 'Create a balanced layout specification passing WCAG AA contrast with clear hierarchy.',
    projectChecklist: ['Maximum 2 fonts paired', 'Consistent grid alignment', 'Body text contrast ≥ 4.5:1'],
    diagnosticQuestions: [
      {
        prompt: 'What is the minimum WCAG AA contrast ratio recommended for normal body text?',
        options: ['1.5:1', '3.0:1', '4.5:1', '10:1'],
        correctIndex: 2,
        explanation: 'WCAG AA specifies at least 4.5:1 contrast for normal-sized text to remain readable.',
      },
    ],
    assessments: [
      {
        prompt: 'Why is limiting a brand layout to one or two font families usually stronger than using five?',
        options: [
          'It creates visual cohesion and clearer hierarchy',
          'Modern monitors cannot render more than two fonts',
          'It reduces internet download speed by 99%',
          'Typography rules forbid italic styles',
        ],
        correctIndex: 0,
        explanation: 'Restraint helps viewers distinguish headline, body, and metadata effortlessly.',
      },
    ],
    reflectPrompt: 'How did changing spacing or contrast improve readability even without adding extra graphics?',
    tags: ['design', 'graphic', 'typography', 'color', 'poster', 'freelancing', 'branding', 'creative'],
    learningResources: [
      { title: 'Skillverse Design & Typography Canvas', type: 'Practice', note: 'Interactive grid, font-pairing, palette, and contrast lab.' },
      { title: 'Google Fonts Open Library', type: 'Tool', note: 'Free licensed display and body typefaces.' },
    ],
  },
  {
    id: 'creative-photography',
    title: 'Photography & Exposure Mastery',
    world: 'creative',
    category: 'Visual & Creative',
    subField: 'Photography',
    difficulty: 'Beginner',
    durationHours: 5,
    simulationId: 'photography',
    summary:
      'Control aperture, shutter speed, ISO, light direction, and composition rules to capture crisp intentional photographs on any camera.',
    introduction:
      'Moving off Auto mode transforms snapshots into deliberate visual stories. Master the exposure triangle, depth of field, motion control, and framing inside our interactive Exposure Simulator.',
    prerequisites: ['None — smartphone or DSLR/mirrorless works'],
    objectives: [
      'Balance Aperture, Shutter Speed, and ISO for properly exposed shots',
      'Control background blur (bokeh) and motion freeze vs blur intentionally',
      'Frame stronger subjects using rule-of-thirds, leading lines, and clean light',
    ],
    requiredSoftware: ['Skillverse Photography Simulator', 'Snapseed / Darktable (Free)'],
    requiredEquipment: ['Any smartphone (Pro mode) or DSLR/mirrorless camera'],
    freeAlternatives: ['Smartphone manual mode apps', 'Darktable (open-source RAW editor)', 'Snapseed'],
    applications: ['Portraits', 'Product photography', 'Street & travel', 'Thumbnails & B-roll'],
    professionalApplications: ['Portrait/event photographer', 'E-commerce product shooter', 'Visual journalist'],
    freelanceUseCases: ['Product photo packs for small brands', 'Event coverage', 'Creator headshot sessions'],
    glossary: [
      { term: 'Aperture (f-stop)', definition: 'Lens opening size. Lower f-number (f/1.8) lets in more light and blurs the background.' },
      { term: 'Shutter Speed', definition: 'How long the sensor records light. Fast (1/1000s) freezes action; slow (1/15s) adds motion blur.' },
      { term: 'ISO', definition: 'Sensor sensitivity boost. Higher ISO brightens dark scenes but introduces digital grain/noise.' },
      { term: 'Exposure Compensation (EV)', definition: 'Visual indicator showing whether a frame is underexposed (−), balanced (0), or overexposed (+).' },
    ],
    foundations: [
      'Light direction shapes mood more than expensive lenses—side window light gives natural depth.',
      'Master the exposure triangle inside the Photography Simulator before shooting outdoors.',
    ],
    theory: [
      'Double shutter time OR open one full f-stop OR double ISO to add +1 stop (+1 EV) of light.',
      'Keep shutter speed at least 1/focal-length (or ≥ 1/125s handheld for people) to prevent camera shake.',
    ],
    toolsDetail: ['Smartphone Pro mode', 'DSLR/Mirrorless', 'Darktable / Lightroom'],
    workedExample: [
      'Portrait near a sunlit window: set f/2.0 for soft background separation, 1/250s to freeze blinking/movement, ISO 100 for clean skin tones.',
    ],
    guidedPractice: [
      'Open the Photography Exposure Simulator and switch on the Rule-of-Thirds grid.',
      'First create a blurry-background portrait (f/1.8), then switch to f/11 and verify the scene depth sharpens.',
      'Raise ISO to 3200 and observe how digital noise increases while brightness climbs.',
    ],
    independentExercises: [
      'Shoot one everyday object in morning window light vs overhead ceiling light and compare shadows.',
      'Capture 3 versions of a subject: center-framed, rule-of-thirds, and low-angle.',
    ],
    advancedTopics: [
      'Shooting RAW to preserve highlight/shadow recovery range.',
      'Histogram reading to avoid clipped skies.',
    ],
    troubleshootSymptom: 'Indoor family photos look smeared with motion blur and overly orange.',
    troubleshootCause: 'Slow shutter speed (<1/30s) in dim tungsten lighting caused subject/hand blur and warm white balance cast.',
    troubleshootFix: 'Move near a window, raise shutter to ≥ 1/125s, raise ISO modestly as needed, and set white balance cleanly.',
    projectTitle: 'Three-Mood Exposure & Composition Sheet',
    projectDeliverable: 'Log 3 exposure presets (Portrait, Action Freeze, Low-Light Scene) explaining every triangle choice.',
    projectChecklist: ['Exposure balanced near 0 EV', 'Intentional f-stop and shutter choice', 'Clear framing rule applied'],
    diagnosticQuestions: [
      {
        prompt: 'Which aperture setting produces the shallowest depth of field (most background blur)?',
        options: ['f/16', 'f/11', 'f/5.6', 'f/1.8'],
        correctIndex: 3,
        explanation: 'Lower f-numbers correspond to wider lens openings and stronger background blur.',
      },
    ],
    assessments: [
      {
        prompt: 'What is the main visual trade-off of raising ISO from 100 to 6400 on a camera sensor?',
        options: [
          'The lens shrinks physically',
          'Increased digital noise/grain and slightly reduced dynamic range',
          'Background blur completely disappears',
          'Shutter speed locks at 1 second',
        ],
        correctIndex: 1,
        explanation: 'Higher ISO amplifies sensor signal along with noise, trading cleanliness for brightness.',
      },
    ],
    reflectPrompt: 'Which exposure control feels most natural to adjust first when lighting changes?',
    tags: ['photography', 'camera', 'exposure', 'creative', 'lighting', 'thumbnails', 'freelancing'],
    learningResources: [
      { title: 'Skillverse Exposure & Composition Simulator', type: 'Practice', note: 'Interactive f-stop, shutter, ISO, and EV meter sandbox.' },
      { title: 'Darktable Open-Source RAW Editor', type: 'Tool', note: 'Free cross-platform color & exposure editor.' },
    ],
  },
  {
    id: 'creative-ui-ux',
    title: 'UI/UX Design & Wireframing',
    world: 'creative',
    category: 'Visual & Creative',
    subField: 'UI/UX Design',
    difficulty: 'Intermediate',
    durationHours: 6,
    simulationId: 'design-typography',
    summary:
      'Turn messy user problems into calm, accessible flows, wireframes, interactive prototypes, and tested interface systems.',
    introduction:
      'Great UI/UX removes friction so users achieve their goal effortlessly. Move from user journeys and low-fidelity wireframes to design tokens, accessibility checks, and usability testing.',
    prerequisites: ['Basic digital literacy'],
    objectives: [
      'Map core user journeys before jumping into visual polish',
      'Apply progressive disclosure to reduce cognitive overload',
      'Build reusable spacing, colour, and button state systems in Figma',
    ],
    requiredSoftware: ['Figma (Free)', 'Penpot (Open-source)'],
    requiredEquipment: ['Laptop or desktop browser'],
    freeAlternatives: ['Pen & paper wireframes', 'Penpot', 'Figma Starter'],
    applications: ['Web apps', 'Mobile PWAs', 'SaaS dashboards', 'E-commerce'],
    professionalApplications: ['Product designer', 'UX researcher', 'Frontend UI designer'],
    freelanceUseCases: ['Landing page wireframes & Figma mockups', 'App UX audits', 'Design system setup'],
    glossary: [
      { term: 'Progressive Disclosure', definition: 'Showing essential actions first and revealing advanced options only when needed.' },
      { term: 'Wireframe', definition: 'Low-detail structural sketch focusing on flow and layout rather than colour.' },
      { term: 'Affordance', definition: 'Visual cue telling a user what can be clicked, dragged, or typed.' },
    ],
    foundations: ['Always start with the user’s primary question: What am I looking at? What should I do next?'],
    theory: ['Keep touch targets ≥ 44px on mobile and maintain WCAG AA contrast on every interactive control.'],
    toolsDetail: ['Figma', 'Penpot', 'Excalidraw'],
    workedExample: ['Refactor a crowded 9-button nav bar into 5 clear destinations plus 1 primary CTA, cutting decision fatigue immediately.'],
    guidedPractice: ['Sketch 3 screens on paper for a daily habit tracker: Home, Active Task, and Weekly Review.'],
    independentExercises: ['Run a 5-minute usability walkthrough with a friend on any app and list 3 friction points.'],
    advancedTopics: ['Component variants, auto-layout tokens, and empty/loading/error state specs.'],
    troubleshootSymptom: 'First-time users hesitate on the home screen and ask where to click.',
    troubleshootCause: 'Multiple competing primary buttons and heavy decorative borders obscured hierarchy.',
    troubleshootFix: 'Keep one dominant primary CTA per viewport and group secondary info behind calm tabs.',
    projectTitle: 'Three-Screen Progressive Disclosure Prototype',
    projectDeliverable: 'Outline user flow, wireframe structure, and accessibility rules for one app flow.',
    projectChecklist: ['One primary CTA per screen', 'Loading/empty/error states defined', 'WCAG AA contrast checked'],
    diagnosticQuestions: [
      {
        prompt: 'What is the goal of progressive disclosure in interface design?',
        options: [
          'Hiding essential features forever',
          'Revealing complexity gradually so learners focus on one primary task at a time',
          'Adding extra popups when users first visit',
          'Using neon gradients behind every heading',
        ],
        correctIndex: 1,
        explanation: 'Progressive disclosure reduces clutter while keeping deeper tools one click away.',
      },
    ],
    assessments: [
      {
        prompt: 'Why should teams test low-fidelity wireframes before spending days polishing colours?',
        options: [
          'To catch broken user flows and confusing layouts quickly and cheaply',
          'Because wireframes cannot be drawn digitally',
          'Because colour theory is irrelevant in apps',
          'Because developers prefer blank pages',
        ],
        correctIndex: 0,
        explanation: 'Validating flow early avoids costly rework after visual styling and code begin.',
      },
    ],
    reflectPrompt: 'Which extra element could you remove from your favorite app to make it calmer to use?',
    tags: ['ui', 'ux', 'figma', 'design', 'product', 'freelancing', 'web'],
    learningResources: [
      { title: 'Laws of UX Reference', type: 'Free Guide', note: 'Practical cognitive psychology rules for clean interfaces.' },
      { title: 'Penpot Open-Source Design Tool', type: 'Tool', note: 'Free Figma alternative built on open standards.' },
    ],
  },
  {
    id: 'creative-color-filmmaking',
    title: 'Colour Theory, Filmmaking & Motion',
    world: 'creative',
    category: 'Visual & Creative',
    subField: 'Filmmaking & Motion',
    difficulty: 'Intermediate',
    durationHours: 6,
    simulationId: 'video-editing',
    summary:
      'Combine deliberate colour palettes, three-point lighting, camera movement, and keyframed motion graphics for cohesive visual storytelling.',
    introduction:
      'Colour and movement carry emotion before a single word is spoken. Learn complementary harmonies, natural lighting setups, smooth shot sequencing, and readable kinetic type.',
    prerequisites: ['Basic framing or video editing familiarity'],
    objectives: [
      'Select purposeful 60-30-10 colour schemes for mood and readability',
      'Set up key, fill, and rim lighting using everyday lamps or windows',
      'Sequence wide, medium, and close-up shots with smooth easing keyframes',
    ],
    requiredSoftware: ['DaVinci Resolve / Blender (Free)'],
    requiredEquipment: ['Smartphone camera + desk lamp / window light'],
    freeAlternatives: ['Natural window + white poster board reflector', 'DaVinci Resolve Fusion (Free)'],
    applications: ['Brand films', 'Explainer motion graphics', 'Short documentaries'],
    professionalApplications: ['Motion designer', 'Assistant cinematographer', 'Colorist'],
    freelanceUseCases: ['Logo reveal animations', 'Product explainer motion packs', 'Social promo reels'],
    glossary: [
      { term: '60-30-10 Rule', definition: '60% dominant background, 30% structural tone, 10% focal accent colour.' },
      { term: 'Three-Point Lighting', definition: 'Key light (main), fill light (softens shadows), and rim/backlight (separates subject).' },
      { term: 'Easing Curve', definition: 'Non-linear motion acceleration so animated elements glide smoothly instead of stopping abruptly.' },
    ],
    foundations: ['Colour sets mood immediately; motion guides attention when used sparingly.'],
    theory: ['Wide shots establish space, medium shots carry dialogue, close-ups deliver emotion.'],
    toolsDetail: ['DaVinci Resolve', 'Blender', 'Natural lighting + white reflector card'],
    workedExample: ['Shoot an explainer scene using window side light (key), white foam board (fill), and warm desk lamp behind shoulder (rim).'],
    guidedPractice: ['Test complementary vs analogous palettes inside the Design Canvas, then map a 3-shot sequence in the Timeline Lab.'],
    independentExercises: ['Record a 15-second object sequence using Wide → Medium → Close-up → Detail.'],
    advancedTopics: ['Teal-and-orange skin-tone protection and graph-editor bezier motion easing.'],
    troubleshootSymptom: 'Motion graphics feel robotic and flat.',
    troubleshootCause: 'Linear keyframes and equal-speed animations start/stop mechanically.',
    troubleshootFix: 'Switch to ease-out/bezier curves and stagger entrance timing slightly (60–100 ms offset).',
    projectTitle: 'Visual Mood & Shot-List Plan',
    projectDeliverable: 'Create a 5-shot sequence plan specifying colour palette, lighting angle, and camera framing.',
    projectChecklist: ['60-30-10 palette defined', 'Key/fill/rim plan described', 'Wide/medium/close progression used'],
    diagnosticQuestions: [
      {
        prompt: 'What is the purpose of a rim light (backlight) in portrait or product video?',
        options: [
          'To hide the subject completely',
          'To separate the subject’s edges cleanly from the background',
          'To replace microphone audio',
          'To increase video file compression',
        ],
        correctIndex: 1,
        explanation: 'A subtle rim light creates edge separation and depth between subject and background.',
      },
    ],
    assessments: [
      {
        prompt: 'Why do motion designers replace linear keyframes with eased bezier curves?',
        options: [
          'Natural movement accelerates and decelerates smoothly instead of snapping rigidly',
          'Linear keyframes cannot export to MP4',
          'Easing eliminates audio tracks',
          'Linear motion lowers video resolution',
        ],
        correctIndex: 0,
        explanation: 'Real-world physics follows inertia, so eased motion reads as polished and intentional.',
      },
    ],
    reflectPrompt: 'How did changing just one light source angle alter the mood of your shot?',
    tags: ['color', 'filmmaking', 'motion', 'animation', 'creative', 'video', 'lighting'],
    learningResources: [
      { title: 'Blender Free 3D & Motion Suite', type: 'Tool', note: 'Open-source tool for 3D modelling, lighting, and animation.' },
    ],
  },
  {
    id: 'creative-writing-story',
    title: 'Creative Writing, Storytelling & Sound',
    world: 'creative',
    category: 'Visual & Creative',
    subField: 'Storytelling & Audio',
    difficulty: 'Beginner',
    durationHours: 4.5,
    summary:
      'Craft compelling narratives, persuasive scripts, memorable characters, and atmospheric audio pacing for writing, podcasts, and films.',
    introduction:
      'Whether explaining an engineering breakthrough or writing a short film, clear structure and emotional resonance keep audiences listening until the end.',
    prerequisites: ['None'],
    objectives: [
      'Structure stories around tension, turning point, and clear resolution',
      'Replace abstract claims with vivid sensory detail and active verbs',
      'Layer voice, silence, and ambient sound effects purposefully',
    ],
    requiredSoftware: ['Any plain editor', 'Audacity (Free)'],
    requiredEquipment: ['Notebook or phone voice recorder'],
    freeAlternatives: ['Google Docs / Markdown editor', 'Audacity'],
    applications: ['Essays & fiction', 'Podcast scripting', 'Video voiceovers', 'Brand storytelling'],
    professionalApplications: ['Narrative designer', 'Podcast producer', 'Scriptwriter'],
    freelanceUseCases: ['Documentary scriptwriting', 'Founder story decks', 'Podcast editing & soundscapes'],
    glossary: [
      { term: 'Hook', definition: 'Opening question, scene, or tension that earns attention within the first lines.' },
      { term: 'Show, Don’t Tell', definition: 'Convey emotion through concrete actions and details rather than flat adjectives.' },
      { term: 'Soundscape', definition: 'Ambient beds and spot SFX that anchor a listener in physical space.' },
    ],
    foundations: ['Every durable story answers: Who wants something? What blocks them? What changed?'],
    theory: ['Read drafts aloud—your ear catches stiff rhythms and bloated sentences faster than your eyes.'],
    toolsDetail: ['Plain text editor', 'Audacity for multi-track voice & SFX'],
    workedExample: ['Instead of "She was nervous before the launch," write "She refreshed the status tab three times, tapping her pencil until the lead snapped."'],
    guidedPractice: ['Write a 120-word scene using one concrete obstacle and read it aloud to time the natural pauses.'],
    independentExercises: ['Record a 30-second audio postcard using voiceover + 2 natural ambient layers.'],
    advancedTopics: ['Subtext in dialogue, pacing reversals, and room-tone cleanup for clean edits.'],
    troubleshootSymptom: 'Stories wander politely without pulling readers forward.',
    troubleshootCause: 'Missing clear stakes or delayed conflict past the opening paragraph.',
    troubleshootFix: 'Start closer to the moment something shifts, and cut throat-clearing introductions.',
    projectTitle: 'Two-Minute Story Script & Audio Plan',
    projectDeliverable: 'Draft a crisp 250-word script with marked pauses, tone cues, and sound layer notes.',
    projectChecklist: ['Clear hook in first 2 sentences', 'Concrete sensory details used', 'At least 2 audio/pause cues noted'],
    diagnosticQuestions: [
      {
        prompt: 'What is the fastest way to catch clunky rhythm inside a script or essay?',
        options: [
          'Reading it aloud and noticing where you stumble or run out of breath',
          'Adding more adjectives to every sentence',
          'Changing the font to italic',
          'Increasing line spacing to triple',
        ],
        correctIndex: 0,
        explanation: 'Reading aloud immediately exposes unnatural pacing and overly long clauses.',
      },
    ],
    assessments: [
      {
        prompt: 'Which revision best follows "Show, don’t tell"?',
        options: [
          'He was extremely tired after the lab shift.',
          'His eyelids dropped halfway through the third log entry as cold coffee sat untouched beside his notes.',
          'He felt very exhausted and sleepy.',
          'It was a tiring day.',
        ],
        correctIndex: 1,
        explanation: 'Observable details let the reader experience the emotion directly.',
      },
    ],
    reflectPrompt: 'Which cut or pause added the strongest emotional clarity when you read your draft aloud?',
    tags: ['writing', 'storytelling', 'music', 'sound', 'audio', 'podcast', 'creative'],
    learningResources: [
      { title: 'Audacity Free Audio Editor', type: 'Tool', note: 'Open-source tool for recording, noise cleanup, and multi-track mixing.' },
    ],
  },

  // ---------- CONTENT CREATION ----------
  {
    id: 'content-strategy-storyboarding',
    title: 'Content Creation: Strategy, Scripts & Growth',
    world: 'creative',
    category: 'Content Creation',
    subField: 'Content Strategy',
    difficulty: 'Beginner',
    durationHours: 6,
    simulationId: 'content-storyboard',
    summary:
      'Build repeatable audience research, hooks, scripts, storyboards, thumbnails, analytics reviews, and authentic personal branding.',
    introduction:
      'Consistent creators rely on systems rather than random inspiration. Learn how to identify audience pain points, script engaging videos, check thumbnail readability, and measure what actually retains viewers.',
    prerequisites: ['None'],
    objectives: [
      'Define a specific audience persona and repeatable content pillars',
      'Draft Hook → Value Body → Payoff/CTA scripts paired with shot cards',
      'Design clear high-contrast thumbnails paired with honest titles',
      'Interpret retention, CTR, and watch-time metrics to iterate calmly',
    ],
    requiredSoftware: ['Skillverse Storyboard Studio', 'Notion / Google Docs (Free)'],
    requiredEquipment: ['Smartphone or laptop'],
    freeAlternatives: ['Skillverse Content Storyboard Studio', 'Obsidian / Google Docs', 'Canva Free'],
    applications: ['YouTube channels', 'LinkedIn & Instagram education', 'Podcasts & newsletters'],
    professionalApplications: ['Content strategist', 'Social media manager', 'Creator producer'],
    freelanceUseCases: ['Content calendar retainers', 'Scriptwriting packages', 'Thumbnail optimization audits'],
    glossary: [
      { term: 'CTR (Click-Through Rate)', definition: 'Percentage of viewers who click after seeing your thumbnail and title.' },
      { term: 'Audience Retention', definition: 'Percentage of a video watched over time; shows exactly where interest drops.' },
      { term: 'Content Pillars', definition: '3–4 recurring core themes your audience trusts you to cover.' },
      { term: 'Packaging', definition: 'The combination of idea, title, and thumbnail that sets viewer expectation.' },
    ],
    foundations: ['Package before filming: if you cannot summarise a video in one intriguing title + visual idea, tighten the angle first.'],
    theory: ['Keep thumbnails readable at phone width (3 words max, strong subject contrast, zero clutter repeating the title word-for-word).'],
    toolsDetail: ['Skillverse Content Storyboard Studio', 'YouTube Studio Analytics', 'Canva / Figma'],
    workedExample: ['Idea: "How beginners ruin audio" → Title: "Fix Muddy Phone Audio in 3 Minutes" → Thumbnail: clean mic + wave graphic + "STOP ECHO".'],
    guidedPractice: ['Open the Content Storyboard Studio, fill in Hook/Body/CTA, reorder shot cards, and verify thumbnail contrast and title length.'],
    independentExercises: ['Write 5 video ideas addressing real beginner questions in your own engineering or creative niche.'],
    advancedTopics: ['Series formatting, evergreen vs trend balance, and ethical sponsorship integration.'],
    troubleshootSymptom: 'Videos get strong watch time once clicked, yet very few people click them.',
    troubleshootCause: 'Content delivers value, but packaging (title clarity + thumbnail contrast) fails to communicate the payoff quickly.',
    troubleshootFix: 'Simplify thumbnail text to ≤ 3 high-contrast words and rewrite the title around one specific viewer outcome.',
    projectTitle: 'Complete Episode Blueprint & Thumbnail Spec',
    projectDeliverable: 'Produce one script, 4-shot storyboard, title pair, and publication checklist.',
    projectChecklist: ['Audience pain point named', 'Opening 5-second hook matches title', 'Title under 60 characters', 'Thumbnail contrast checked'],
    diagnosticQuestions: [
      {
        prompt: 'When a video has high retention after clicking but very low CTR, what should you improve first?',
        options: [
          'Buy a more expensive camera lens',
          'Revisit the title clarity and thumbnail packaging',
          'Make the intro 2 minutes longer',
          'Switch video file formats',
        ],
        correctIndex: 1,
        explanation: 'High retention proves the video itself works; low CTR points directly to packaging.',
      },
    ],
    assessments: [
      {
        prompt: 'Why should thumbnail text usually complement rather than repeat the entire video title word-for-word?',
        options: [
          'It doubles visual curiosity and keeps text readable on small phone screens',
          'Platforms penalise repeated words automatically',
          'Thumbnails cannot hold more than 10 pixels of text',
          'Titles are hidden on desktop browsers',
        ],
        correctIndex: 0,
        explanation: 'Short complementary text works with the title to communicate the idea instantly at small sizes.',
      },
    ],
    reflectPrompt: 'Which content pillar lets you help real beginners consistently without burning out?',
    tags: ['content', 'youtube', 'branding', 'social', 'script', 'storyboard', 'thumbnail', 'analytics', 'freelancing'],
    learningResources: [
      { title: 'Skillverse Content & Storyboard Studio', type: 'Practice', note: 'Interactive Hook/Body/CTA planner, shot cards, thumbnail checker & pricing tool.' },
    ],
  },

  // ---------- FREELANCING & INCOME SKILLS ----------
  {
    id: 'freelance-web-dev',
    title: 'Freelance Web Development Essentials',
    world: 'ai-future',
    category: 'Freelancing & Income',
    subField: 'Web Development',
    difficulty: 'Beginner',
    durationHours: 10,
    summary:
      'Build responsive client websites with HTML, CSS, JavaScript/React, clear scoping, deployment checklists, and maintenance handoffs.',
    introduction:
      'Small businesses, creators, and startups constantly need fast, trustworthy websites. Learn how to move cleanly from discovery call to responsive layout, SEO basics, deployment, and client handoff.',
    prerequisites: ['Basic familiarity with browsers and code editors'],
    objectives: [
      'Structure semantic, responsive layouts with mobile-first grids',
      'Scope deliverables clearly (pages, revisions, timeline, ownership)',
      'Run launch QA checks for speed, contrast, forms, and mobile viewports',
    ],
    requiredSoftware: ['VS Code (Free)', 'Git & GitHub (Free)', 'Node.js (LTS)'],
    requiredEquipment: ['Laptop with internet connection'],
    freeAlternatives: ['VS Code', 'GitHub Pages / Cloudflare Pages / Netlify Free tiers'],
    applications: ['Portfolio sites', 'Local business landing pages', 'SaaS marketing sites'],
    professionalApplications: ['Frontend developer', 'Independent web freelancer', 'Webflow/no-code builder'],
    freelanceUseCases: ['3–5 page small business sites', 'Creator link hubs & newsletters', 'Landing page optimization'],
    glossary: [
      { term: 'Scope Creep', definition: 'Unplanned client requests expanding work beyond agreed deliverables without budget adjustment.' },
      { term: 'Semantic HTML', definition: 'Using proper tags (<header>, <main>, <nav>, <button>) for accessibility and SEO.' },
      { term: 'Core Web Vitals', definition: 'Real-world loading, interactivity, and visual stability metrics used by search engines.' },
    ],
    foundations: ['Clients buy clarity, speed, and reliability—not flashy animations that break on phones.'],
    theory: ['Write clear deliverables and revision limits inside every proposal before writing line 1 of code.'],
    toolsDetail: ['VS Code', 'Tailwind CSS', 'React/Vite', 'GitHub'],
    workedExample: ['Scope: 1-page bakery site (Hero, Menu, Hours, Map link, WhatsApp contact), 2 revision rounds, 10-day timeline, mobile QA included.'],
    guidedPractice: ['Draft a 4-section responsive wireframe and list every image/copy asset you need from the client before starting.'],
    independentExercises: ['Rebuild a local café or tuition center homepage cleanly with crisp mobile spacing and accessible contrast.'],
    advancedTopics: ['Forms validation, basic structured SEO metadata, analytics privacy, and monthly care retainers.'],
    troubleshootSymptom: 'A finished client project stretches three weeks late due to endless small edits.',
    troubleshootCause: 'No defined content deadline or capped revision rounds in the agreement.',
    troubleshootFix: 'Request final copy/photos upfront, batch feedback into two numbered review rounds, and quote out-of-scope additions separately.',
    projectTitle: 'Client-Ready One-Page Website Brief & Launch Checklist',
    projectDeliverable: 'Prepare a full scope document, sitemap, responsive QA list, and handoff guide.',
    projectChecklist: ['Clear deliverables and revision cap', 'Mobile & desktop test plan', 'SEO title/meta & accessibility checked'],
    diagnosticQuestions: [
      {
        prompt: 'What prevents endless unpaid revisions during a freelance web project?',
        options: [
          'Never showing the site until launch day',
          'Agreeing upfront on exact deliverables, content deadlines, and capped revision rounds',
          'Removing mobile support',
          'Avoiding written communication',
        ],
        correctIndex: 1,
        explanation: 'Clear written scope keeps expectations fair for both client and freelancer.',
      },
    ],
    assessments: [
      {
        prompt: 'Why is semantic HTML important for both freelance clients and users?',
        options: [
          'It improves screen-reader accessibility and helps search engines understand page structure',
          'It automatically creates free domain names',
          'It removes the need for CSS entirely',
          'It encrypts server databases',
        ],
        correctIndex: 0,
        explanation: 'Proper landmarks and headings serve assistive tech and search crawlers reliably.',
      },
    ],
    reflectPrompt: 'What type of real local business or creator could benefit most from a clean 1-page website you build?',
    tags: ['web', 'freelancing', 'income', 'html', 'css', 'react', 'seo', 'client'],
    learningResources: [
      { title: 'MDN Web Docs (Free)', type: 'Documentation', note: 'Authoritative reference for HTML, CSS, JS, and accessibility.' },
    ],
  },
  {
    id: 'freelance-writing-seo',
    title: 'Technical Writing, Copywriting & SEO',
    world: 'interdisciplinary',
    category: 'Freelancing & Income',
    subField: 'Writing & Marketing',
    difficulty: 'Beginner',
    durationHours: 5,
    summary:
      'Turn complex engineering or product ideas into crisp documentation, landing-page copy, and search-friendly articles that drive action.',
    introduction:
      'Engineers and clear thinkers hold a massive edge in technical writing and SEO copywriting. Learn to structure docs, clarify value propositions, research search intent, and pitch editorial clients.',
    prerequisites: ['Comfortable writing clear prose in any language'],
    objectives: [
      'Match content structure directly to reader search intent',
      'Write concise tutorials, READMEs, and product landing pages without fluff',
      'Package writing samples into a clean portfolio that attracts retainers',
    ],
    requiredSoftware: ['Markdown editor / Google Docs', 'Free Search Console basics'],
    requiredEquipment: ['Laptop or phone'],
    freeAlternatives: ['Google Docs', 'Obsidian', 'GitHub Pages portfolio'],
    applications: ['Developer docs', 'B2B SaaS blogs', 'Landing page copy', 'Case studies'],
    professionalApplications: ['Technical writer', 'SEO content strategist', 'Conversion copywriter'],
    freelanceUseCases: ['API/product tutorials', 'Website homepage rewrites', 'Monthly SEO blog packs'],
    glossary: [
      { term: 'Search Intent', definition: 'Whether a reader wants to learn (informational), compare (commercial), or buy (transactional).' },
      { term: 'Value Proposition', definition: 'One crisp line stating who a product helps, what problem it solves, and how.' },
      { term: 'Skimmability', definition: 'Using informative subheadings, short paragraphs, and clear examples for busy readers.' },
    ],
    foundations: ['Clear beats clever: help the reader succeed in 5 minutes rather than sounding academic.'],
    theory: ['Always pair headlines with concrete outcomes instead of vague buzzwords.'],
    toolsDetail: ['Google Docs', 'Markdown', 'Hemingway readability principles'],
    workedExample: ['Rewrite "Next-gen seamless solution" → "Track equipment calibration logs in 2 minutes from any phone."'],
    guidedPractice: ['Write a 300-word getting-started guide for a tool you already know well, testing every step yourself.'],
    independentExercises: ['Collect 3 real search queries beginners type in your field and draft clear H2 outlines for each.'],
    advancedTopics: ['Internal linking maps, technical review cycles with engineers, and conversion headline testing.'],
    troubleshootSymptom: 'Articles rank poorly and readers leave after 15 seconds.',
    troubleshootCause: 'Long throat-clearing intro buried the actual answer and missed the reader’s intent.',
    troubleshootFix: 'Answer the core question immediately in the opening paragraph, then walk through verified steps.',
    projectTitle: 'Two-Piece Writing Sample Pack',
    projectDeliverable: 'Publish one clear technical tutorial and one concise product landing-page rewrite.',
    projectChecklist: ['Search intent identified', 'Skimmable H2/H3 structure', 'Zero fabricated statistics or jargon fluff'],
    diagnosticQuestions: [
      {
        prompt: 'What does "search intent" describe when planning an SEO article?',
        options: [
          'How many emojis appear in the footer',
          'The actual goal or question the reader wants solved when typing a query',
          'The font colour used by the browser',
          'The exact pixel width of the logo',
        ],
        correctIndex: 1,
        explanation: 'Matching structure directly to intent keeps readers engaged and earns trust.',
      },
    ],
    assessments: [
      {
        prompt: 'Which landing-page headline communicates clearest value?',
        options: [
          'Empowering next-generation synergy today',
          'Automated GST invoicing for Indian freelancers in under 60 seconds',
          'Welcome to our digital platform experience',
          'Innovation meets excellence here',
        ],
        correctIndex: 1,
        explanation: 'Specific audience + concrete outcome + timeframe beats generic hype.',
      },
    ],
    reflectPrompt: 'Which technical concept from your own degree could you explain far better than existing blogs online?',
    tags: ['writing', 'copywriting', 'seo', 'marketing', 'technical-writing', 'freelancing', 'income'],
    learningResources: [
      { title: 'Google Technical Writing Courses (Free)', type: 'Free Guide', note: 'Practical exercises for crisp engineering documentation.' },
    ],
  },
  {
    id: 'freelance-ai-automation',
    title: 'AI Workflow Automation & No-Code',
    world: 'ai-future',
    category: 'Freelancing & Income',
    subField: 'Automation & No-Code',
    difficulty: 'Intermediate',
    durationHours: 6,
    summary:
      'Connect forms, spreadsheets, email alerts, and multilingual AI steps to save teams hours every week with reliable human-in-the-loop checks.',
    introduction:
      'Small agencies, clinics, and creators lose hours copying data between tools. Learn to map manual bottlenecks, wire clean webhook/no-code workflows, handle errors safely, and charge transparently for measurable time saved.',
    prerequisites: ['Basic spreadsheet and web form familiarity'],
    objectives: [
      'Diagram Trigger → Transform → Action → Error Alert workflows',
      'Keep private credentials safe and include human approval gates',
      'Estimate ROI honestly in hours saved per week',
    ],
    requiredSoftware: ['n8n / Make / Zapier (free/community tiers)', 'Google Sheets / Airtable'],
    requiredEquipment: ['Laptop with browser'],
    freeAlternatives: ['n8n self-hosted / community', 'Google Apps Script (free)'],
    applications: ['Lead routing', 'Invoice reminders', 'Content repurposing drafts', 'Support triage'],
    professionalApplications: ['Automation consultant', 'Operations specialist', 'No-code builder'],
    freelanceUseCases: ['Lead-to-sheet CRM setups', 'Automated weekly client summaries', 'Multilingual intake triage'],
    glossary: [
      { term: 'Webhook', definition: 'Automatic HTTP message sent from one app to another when an event happens.' },
      { term: 'Human-in-the-Loop', definition: 'Requiring a person to review high-stakes AI outputs before sending them externally.' },
      { term: 'Idempotency', definition: 'Safeguard ensuring a retried automation does not double-send emails or create duplicate rows.' },
    ],
    foundations: ['Never automate a broken process—simplify the manual checklist first, then connect reliable steps.'],
    theory: ['Every production automation needs clear logging, a retry strategy, and a fallback alert if one API goes down.'],
    toolsDetail: ['Google Apps Script', 'n8n', 'Make', 'Airtable'],
    workedExample: ['Client inquiry form → validate required email → save row in sheet → send confirmation draft → notify team channel.'],
    guidedPractice: ['Map a 4-step workflow from your own study or work week and mark which step needs human approval.'],
    independentExercises: ['Calculate hours saved/month for a repetitive weekly report and draft a simple 1-page automation proposal.'],
    advancedTopics: ['Rate-limit handling, deduplication keys, structured JSON parsing, and prompt guardrails.'],
    troubleshootSymptom: 'A workflow silently stopped updating the client spreadsheet two days ago.',
    troubleshootCause: 'An expired token or unexpected empty field threw an unhandled error with no notification route.',
    troubleshootFix: 'Add an error branch sending immediate email/alerts, validate empty fields defensively, and schedule weekly health checks.',
    projectTitle: 'Client Automation Blueprint & ROI Sheet',
    projectDeliverable: 'Document one end-to-end automated workflow with trigger, failure handling, and realistic time savings.',
    projectChecklist: ['Manual baseline vs automated flow mapped', 'Error/alert path defined', 'Human review step included for external sends'],
    diagnosticQuestions: [
      {
        prompt: 'Why should client-facing AI automations include a human-in-the-loop review step for sensitive messages?',
        options: [
          'To catch inaccurate claims or tone errors before reaching real customers',
          'Because webhooks cannot carry text',
          'To slow down every browser tab',
          'Because spreadsheets delete reviewed rows',
        ],
        correctIndex: 0,
        explanation: 'AI drafts accelerate work safely when humans verify sensitive or factual communications.',
      },
    ],
    assessments: [
      {
        prompt: 'What helps prevent an automated retry from emailing the same customer twice?',
        options: [
          'Using a unique idempotency/status check before sending',
          'Increasing screen brightness',
          'Using uppercase subject lines',
          'Removing timestamps completely',
        ],
        correctIndex: 0,
        explanation: 'Checking a sent flag or unique key prevents duplicate side effects on retry.',
      },
    ],
    reflectPrompt: 'Which repetitive 30-minute weekly task would give you the biggest immediate relief if automated?',
    tags: ['automation', 'ai', 'no-code', 'freelancing', 'income', 'workflows', 'sheets'],
    learningResources: [
      { title: 'Google Apps Script Quickstart', type: 'Documentation', note: 'Free built-in automation inside Google Sheets and Docs.' },
    ],
  },
  {
    id: 'freelance-data-management',
    title: 'Data Analysis & Freelance Client Management',
    world: 'interdisciplinary',
    category: 'Freelancing & Income',
    subField: 'Data & Consulting',
    difficulty: 'Beginner',
    durationHours: 6,
    simulationId: 'content-storyboard',
    summary:
      'Clean messy spreadsheets, uncover clear business decisions with visual summaries, scope proposals, price sustainably, and deliver calm client handoffs.',
    introduction:
      'Independent freelancers thrive when strong execution meets clean business habits: reliable data reporting, clear communication, honest pricing, and repeatable delivery checklists.',
    prerequisites: ['Basic spreadsheet navigation'],
    objectives: [
      'Clean duplicates, missing values, and inconsistent units before charting',
      'Communicate findings clearly for non-technical clients in 1-page briefs',
      'Estimate project pricing, hourly floor, revision caps, and payment milestones',
    ],
    requiredSoftware: ['Google Sheets / LibreOffice Calc (Free)', 'Skillverse Pricing & Brief Estimator'],
    requiredEquipment: ['Laptop or tablet'],
    freeAlternatives: ['Google Sheets', 'LibreOffice Calc', 'Looker Studio (Free)'],
    applications: ['Small business reporting', 'Freelance pricing', 'Project tracking'],
    professionalApplications: ['Junior data analyst', 'Freelance project manager', 'Operations consultant'],
    freelanceUseCases: ['Monthly sales dashboard cleanup', 'Client onboarding templates', 'Proposal & scope writing'],
    glossary: [
      { term: 'Scope Statement', definition: 'Written list of exact deliverables, timeline, and exclusions for a project.' },
      { term: 'Milestone Billing', definition: 'Splitting payment cleanly (e.g. 50% upfront to book time, 50% on final delivery).' },
      { term: 'Pivot Summary', definition: 'Grouped table turning raw transaction rows into totals and averages by category.' },
    ],
    foundations: ['Garbage in, garbage out: check date formats, blanks, and duplicate rows before trusting any chart.'],
    theory: ['Always show the key decision recommendation first, then the supporting table—busy clients want clarity fast.'],
    toolsDetail: ['Google Sheets', 'LibreOffice Calc', 'Skillverse Storyboard & Quote Estimator'],
    workedExample: ['Quote: 12 estimated hrs × ₹800/hr + 20% buffer = ₹11,520 fixed scope with 2 revision rounds and 50/50 milestones.'],
    guidedPractice: ['Use the pricing estimator inside the Content & Storyboard Studio to test fixed vs hourly quotes with revision buffers.'],
    independentExercises: ['Clean a sample 20-row expense sheet and write 3 plain-language insights with zero jargon.'],
    advancedTopics: ['Retainer agreements, change-order wording, and client offboarding archives.'],
    troubleshootSymptom: 'Freelance projects feel stressful and underpaid despite working long nights.',
    troubleshootCause: 'Missing buffer for revisions/admin communication and accepting verbal scopes without upfront deposits.',
    troubleshootFix: 'Track real hours per task, add 20% contingency buffer, require written scope + milestone deposit, and communicate weekly.',
    projectTitle: 'Freelance Service Offer & Quote Sheet',
    projectDeliverable: 'Define one clear service package, turnaround time, revision policy, and transparent pricing table.',
    projectChecklist: ['Target client & deliverable clear', 'Buffer & revision cap included', 'Payment milestones stated cleanly'],
    diagnosticQuestions: [
      {
        prompt: 'Why should freelancers typically collect an upfront milestone deposit (e.g., 30–50%) before starting work?',
        options: [
          'It confirms mutual commitment, reserves calendar time, and reduces non-payment risk',
          'It replaces the need for clear deliverables',
          'It guarantees zero revisions forever',
          'Banks require it for email accounts',
        ],
        correctIndex: 0,
        explanation: 'Milestone payments keep cash flow predictable and align commitment from day one.',
      },
    ],
    assessments: [
      {
        prompt: 'Before building a revenue chart from a raw client spreadsheet, what is the most essential first step?',
        options: [
          'Pick a neon rainbow color palette',
          'Inspect and clean duplicates, blank entries, inconsistent dates, and currency units',
          'Delete half the rows randomly',
          'Convert the table into a screenshot first',
        ],
        correctIndex: 1,
        explanation: 'Data cleaning ensures every chart and business recommendation stays accurate.',
      },
    ],
    reflectPrompt: 'Which clear, bounded service package could you realistically deliver to your first paying client?',
    tags: ['freelancing', 'income', 'data', 'analysis', 'marketing', 'management', 'pricing', 'client', 'sheets', 'presentation', 'tutoring'],
    learningResources: [
      { title: 'Google Looker Studio (Free)', type: 'Tool', note: 'Build clean shareable reporting dashboards directly from Sheets.' },
    ],
  },
];

function inferCategory(skill: SkillModule): CourseCategory {
  if (skill.world === 'engineering') return 'Engineering';
  if (skill.world === 'ai-future') return 'AI & Future';
  if (skill.world === 'interdisciplinary') return 'Interdisciplinary';
  return 'Visual & Creative';
}

function adaptSkillToCourse(skill: SkillModule): CourseDefinition {
  const prereqIds = SKILL_PREREQUISITES[skill.id] || [];
  const freeAlts = skill.simulationId
    ? ['Skillverse Interactive 2D Lab (zero hardware required)', 'Browser-based practice workspace']
    : ['Browser + AI Tutor guided walkthrough', 'Free open-source documentation & templates'];

  const curriculum: CourseStageContent[] = [
    {
      id: 'foundations',
      title: 'Foundations',
      summary: skill.summary,
      body: [skill.introduction, `Prerequisites: ${skill.prerequisites.join(', ')}.`],
      actionPrompt: `Confirm you understand the problem ${skill.title} solves before diving deeper.`,
    },
    {
      id: 'terminology',
      title: 'Core Concepts & Terminology',
      summary: `Essential vocabulary inside ${skill.subField}.`,
      body: skill.exploreItems.map((i) => `${i.name}: ${i.role}`),
      actionPrompt: 'Explain one key term in plain language using the Notes or AI Tutor drawer.',
    },
    {
      id: 'theory',
      title: 'Principles & Theory',
      summary: 'Core rules and mechanisms behind how this works.',
      body: skill.learnKeyPoints,
      actionPrompt: skill.stages.LEARN,
    },
    {
      id: 'tools',
      title: 'Tools & Equipment',
      summary: 'Instruments, software, and accessible alternatives.',
      body: [
        `Key components/tools: ${skill.exploreItems.map((i) => i.name).join(', ')}.`,
        `Accessible alternative: ${freeAlts.join(' · ')}.`,
      ],
      actionPrompt: skill.stages.EXPLORE,
    },
    {
      id: 'worked-examples',
      title: 'Worked Examples',
      summary: `Practical real-world uses across ${skill.subField}.`,
      body: skill.applications.map((a) => `Application: ${a}.`),
      actionPrompt: 'Ask the AI Tutor for one worked step-by-step example.',
    },
    {
      id: 'guided-practice',
      title: 'Guided Practice',
      summary: 'Hands-on learning objectives.',
      body: skill.objectives,
      actionPrompt: skill.stages.PRACTISE,
    },
    {
      id: 'independent-exercises',
      title: 'Independent Exercises',
      summary: 'Practice task you can complete on your own.',
      body: [skill.stages.PRACTISE, ...skill.requiredKnowledge.map((k) => `Verify comfort with: ${k}.`)],
      actionPrompt: skill.simulationId
        ? 'Run a clean test inside the interactive simulation lab and record your outcome.'
        : 'Work through a scenario question with the AI Tutor.',
    },
    {
      id: 'intermediate-advanced',
      title: 'Intermediate & Advanced Techniques',
      summary: 'Connecting core knowledge to edge cases and design trade-offs.',
      body: [
        `Real-world depth: ${skill.applications.join(' · ')}.`,
        'Switch the AI Tutor to "Advanced explanation" mode to explore edge cases, limits, and safety margins.',
      ],
      actionPrompt: 'List one constraint you would tighten if scaling this to real production.',
    },
    {
      id: 'troubleshooting',
      title: 'Troubleshooting & Debugging',
      summary: 'Diagnosing a realistic failure mode.',
      body: [
        `Symptom: ${skill.troubleshootScenario.symptom}`,
        `Likely cause: ${skill.troubleshootScenario.cause}`,
        `Fix: ${skill.troubleshootScenario.fix}`,
      ],
      actionPrompt: skill.stages.TROUBLESHOOT,
    },
    {
      id: 'real-world-projects',
      title: 'Real-World Projects',
      summary: skill.createBrief.title,
      body: [
        skill.createBrief.deliverable,
        ...skill.createBrief.checklist.map((c) => `Checklist: ${c}`),
      ],
      actionPrompt: skill.stages.CREATE,
    },
    {
      id: 'assessment',
      title: 'Assessment',
      summary: 'Check your reasoning with targeted questions.',
      body: [`Complete ${skill.assessments.length} check question${skill.assessments.length === 1 ? '' : 's'} below.`],
      actionPrompt: skill.stages.ASSESS,
    },
    {
      id: 'professional-application',
      title: 'Professional & Freelance Application',
      summary: 'Turn lab insight into engineering & portfolio judgement.',
      body: [`Industry contexts: ${skill.applications.join(' · ')}.`, skill.reflectPrompt],
      actionPrompt: skill.stages.REFLECT,
    },
  ];

  const diagnosticQuestions: AssessmentQuestion[] = skill.assessments.slice(0, 1);

  return {
    id: skill.id,
    title: skill.title,
    world: skill.world,
    category: inferCategory(skill),
    subField: skill.subField,
    difficulty: skill.difficulty,
    durationHours: skill.durationHours,
    simulationId: skill.simulationId,
    summary: skill.summary,
    introduction: skill.introduction,
    prerequisites: skill.prerequisites,
    prerequisiteCourseIds: prereqIds,
    objectives: skill.objectives,
    requiredKnowledge: skill.requiredKnowledge,
    requiredSoftware: skill.simulationId
      ? ['Modern web browser (Skillverse 2D Lab)']
      : ['Modern web browser'],
    requiredEquipment:
      skill.simulationId === 'pcr'
        ? ['None required (conceptual simulation replaces wet-lab cycler)']
        : skill.simulationId === 'electronics'
          ? ['None required (virtual breadboard available); optional multimeter kit']
          : ['Laptop or smartphone'],
    freeAlternatives: freeAlts,
    supportedLanguages: ALL_SUPPORTED_LANGUAGES,
    applications: skill.applications,
    professionalApplications: skill.applications,
    freelanceUseCases: [],
    learningResources: [
      {
        title: skill.simulationId ? 'Connected Skillverse Virtual Lab' : 'Guided AI Tutor Walkthrough',
        type: 'Practice',
        note: skill.simulationId
          ? 'Deterministic browser simulation for hands-on experimentation.'
          : 'Multilingual Sarvam 105B contextual Q&A and worked examples.',
      },
    ],
    glossary: skill.exploreItems.map((i) => ({ term: i.name, definition: i.role })),
    practicalExercises: skill.objectives,
    curriculum,
    diagnosticQuestions,
    assessments: skill.assessments,
    createBrief: skill.createBrief,
    troubleshootScenario: skill.troubleshootScenario,
    reflectPrompt: skill.reflectPrompt,
    tags: [
      skill.world,
      skill.subField.toLowerCase(),
      ...skill.applications.map((a) => a.toLowerCase()),
      ...(skill.simulationId ? ['simulation', 'lab'] : []),
    ],
  };
}

export const EXPANDED_COURSES: CourseDefinition[] = EXPANDED_SEEDS.map(buildSeedCourse);

export const ALL_COURSES: CourseDefinition[] = [
  ...SKILL_CATALOG.map(adaptSkillToCourse),
  ...EXPANDED_COURSES,
];

export function findCourseById(id: string): CourseDefinition | undefined {
  return ALL_COURSES.find((c) => c.id === id);
}

export function courseToSkillModule(course: CourseDefinition): SkillModule {
  const existing = SKILL_CATALOG.find((s) => s.id === course.id);
  if (existing) return existing;
  return {
    id: course.id,
    title: course.title,
    world: course.world,
    subField: course.subField,
    difficulty: course.difficulty,
    durationHours: course.durationHours,
    simulationId: course.simulationId,
    summary: course.summary,
    introduction: course.introduction,
    prerequisites: course.prerequisites,
    objectives: course.objectives,
    requiredKnowledge: course.requiredKnowledge,
    applications: course.applications,
    learnKeyPoints: course.curriculum[2]?.body || [],
    exploreItems: course.glossary.map((g) => ({ name: g.term, role: g.definition })),
    troubleshootScenario: course.troubleshootScenario,
    createBrief: course.createBrief,
    reflectPrompt: course.reflectPrompt,
    stages: {
      LEARN: course.curriculum[0]?.summary || course.summary,
      EXPLORE: course.curriculum[3]?.summary || '',
      PRACTISE: course.curriculum[5]?.actionPrompt || '',
      TROUBLESHOOT: course.curriculum[8]?.actionPrompt || '',
      CREATE: course.curriculum[9]?.actionPrompt || '',
      ASSESS: course.curriculum[10]?.actionPrompt || '',
      REFLECT: course.reflectPrompt,
    },
    assessments: course.assessments,
  };
}

/** Quick cross-track diagnostic check used during onboarding Step 3 */
export const ONBOARDING_DIAGNOSTIC_QUESTIONS: Array<{
  id: string;
  area: string;
  courseIdHint: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}> = [
  {
    id: 'diag-elec',
    area: 'Electronics basics',
    courseIdHint: 'ece-breadboard',
    prompt: 'Why is a series resistor placed with a standard LED on a 5 V supply?',
    options: [
      'To limit current so the LED does not overheat and burn out',
      'To turn DC voltage into AC',
      'To make the LED glow ultraviolet',
    ],
    correctIndex: 0,
  },
  {
    id: 'diag-pcr',
    area: 'Biotech PCR',
    courseIdHint: 'biotech-pcr',
    prompt: 'Which PCR step allows short primers to bind to single-stranded DNA templates?',
    options: ['Annealing (~55–65 °C)', 'Denaturation (95 °C)', 'Storage (4 °C)'],
    correctIndex: 0,
  },
  {
    id: 'diag-video',
    area: 'Video Editing',
    courseIdHint: 'creative-video-editing',
    prompt: 'In video editing, what does a J-cut do?',
    options: [
      'Audio from the next clip begins before its picture appears',
      'Deletes silent clips automatically',
      'Changes aspect ratio to square',
    ],
    correctIndex: 0,
  },
  {
    id: 'diag-design',
    area: 'Graphic Design',
    courseIdHint: 'creative-graphic-design',
    prompt: 'What is the minimum WCAG AA contrast ratio recommended for normal body text?',
    options: ['4.5:1', '1.8:1', '2.2:1'],
    correctIndex: 0,
  },
  {
    id: 'diag-freelance',
    area: 'Freelancing & Scope',
    courseIdHint: 'freelance-data-management',
    prompt: 'What protects freelancers best from endless unpaid revision requests?',
    options: [
      'Written deliverables, revision caps, and clear milestone terms upfront',
      'Avoiding contracts completely',
      'Delivering without asking clarifying questions',
    ],
    correctIndex: 0,
  },
];
