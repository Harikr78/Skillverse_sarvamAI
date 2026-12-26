import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  Trash2,
} from 'lucide-react';
import { findCourseById } from '../data/courses';
import type {
  CourseEntryMode,
  CourseProgress,
  CourseStageId,
  DiagnosticAttempt,
  LearningCycleStage,
  LearningNote,
  SimulationId,
  SkillModule,
  SkillProgress,
  TutorActionId,
  TutorHandoffContext,
} from '../types/skillverse';

interface SkillDetailPageProps {
  skill: SkillModule;
  progress?: SkillProgress;
  courseProgress?: CourseProgress;
  notes?: LearningNote[];
  onBack: () => void;
  onToggleStage: (skillId: string, stage: LearningCycleStage) => void;
  onUpdateCourseProgress?: (next: CourseProgress) => void;
  onSaveDiagnostic?: (attempt: DiagnosticAttempt) => void;
  onAddNote?: (note: { title: string; content: string; courseId?: string; courseTitle?: string }) => void;
  onDeleteNote?: (noteId: string) => void;
  onCompleteAssessment: (
    skillId: string,
    skillTitle: string,
    score: number,
    correctCount: number,
    totalCount: number
  ) => void;
  onSaveReflection: (skillId: string, skillTitle: string, note: string) => void;
  onSubmitProject: (skill: SkillModule, note: string) => void;
  onOpenLab: (simId: SimulationId) => void;
  onAskTutor: (ctx: TutorHandoffContext) => void;
}

type AssistTab = 'tutor' | 'glossary' | 'notes' | 'hints' | 'details';

export const SkillDetailPage: React.FC<SkillDetailPageProps> = ({
  skill,
  progress,
  courseProgress,
  notes = [],
  onBack,
  onUpdateCourseProgress,
  onSaveDiagnostic,
  onAddNote,
  onDeleteNote,
  onCompleteAssessment,
  onSaveReflection,
  onSubmitProject,
  onOpenLab,
  onAskTutor,
}) => {
  const course = useMemo(() => findCourseById(skill.id), [skill.id]);

  const curriculum = course?.curriculum || [];
  const defaultStageId: CourseStageId = courseProgress?.currentStageId || 'foundations';

  const [activeStageId, setActiveStageId] = useState<CourseStageId>(defaultStageId);
  const [focusMode, setFocusMode] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [assistTab, setAssistTab] = useState<AssistTab>('tutor');

  // Interactive states
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [assessmentSubmitted, setAssessmentSubmitted] = useState(false);
  const [showDiag, setShowDiag] = useState(false);
  const [diagAnswers, setDiagAnswers] = useState<Record<number, number>>({});
  const [diagResult, setDiagResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [projectNote, setProjectNote] = useState(progress?.projectNote || '');
  const [projectSaved, setProjectSaved] = useState(false);
  const [reflectionText, setReflectionText] = useState(progress?.reflectionNote || '');
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  if (!course) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-4">
        <p className="text-slate-300">Course not found.</p>
        <button type="button" onClick={onBack} className="text-cyan-300 cursor-pointer">
          Back to library
        </button>
      </div>
    );
  }

  const completedIds = courseProgress?.completedStageIds || [];
  const skippedIds = courseProgress?.skippedStageIds || [];
  const activeIdx = Math.max(0, curriculum.findIndex((s) => s.id === activeStageId));
  const activeStage = curriculum[activeIdx] || curriculum[0];
  const isDone = completedIds.includes(activeStage.id);
  const isSkipped = skippedIds.includes(activeStage.id);
  const courseNotes = notes.filter((n) => n.courseId === course.id);

  const persistProgress = (patch: Partial<CourseProgress>) => {
    const next: CourseProgress = {
      courseId: course.id,
      entryMode: courseProgress?.entryMode || 'zero',
      completedStageIds: completedIds,
      skippedStageIds: skippedIds,
      currentStageId: activeStageId,
      diagnosticPassed: courseProgress?.diagnosticPassed,
      lastUpdated: new Date().toISOString(),
      ...patch,
    };
    onUpdateCourseProgress?.(next);
  };

  const goToStage = (id: CourseStageId) => {
    setActiveStageId(id);
    setShowDiag(false);
    persistProgress({ currentStageId: id });
  };

  const handleToggleDone = (id: CourseStageId) => {
    const nextDone = completedIds.includes(id)
      ? completedIds.filter((x) => x !== id)
      : [...completedIds, id];
    persistProgress({ completedStageIds: nextDone, currentStageId: id });
  };

  const handleEntryMode = (mode: CourseEntryMode) => {
    if (mode === 'diagnostic') {
      setShowDiag(true);
      return;
    }
    setShowDiag(false);
    if (mode === 'zero') {
      goToStage('foundations');
      persistProgress({ entryMode: 'zero', currentStageId: 'foundations' });
    } else if (mode === 'projects') {
      goToStage('real-world-projects');
      persistProgress({ entryMode: 'projects', currentStageId: 'real-world-projects' });
    } else {
      const firstIncomplete =
        curriculum.find((s) => !completedIds.includes(s.id) && !skippedIds.includes(s.id))?.id ||
        'foundations';
      goToStage(firstIncomplete);
      persistProgress({ entryMode: 'continue', currentStageId: firstIncomplete });
    }
  };

  const handleDiagnosticSubmit = () => {
    const qs = course.diagnosticQuestions;
    if (qs.length === 0) return;
    const correct = qs.reduce((sum, q, i) => sum + (diagAnswers[i] === q.correctIndex ? 1 : 0), 0);
    const score = Math.round((correct / qs.length) * 100);
    const passed = score >= 70;
    setDiagResult({ score, passed });
    onSaveDiagnostic?.({
      id: `diag-${course.id}-${Date.now()}`,
      courseId: course.id,
      courseTitle: course.title,
      score,
      correctCount: correct,
      totalCount: qs.length,
      passed,
      weakTopics: passed ? [] : [course.subField],
      timestamp: new Date().toISOString(),
    });
    if (passed) {
      const skipList: CourseStageId[] = ['foundations', 'terminology', 'theory'];
      persistProgress({
        entryMode: 'diagnostic',
        diagnosticPassed: true,
        skippedStageIds: Array.from(new Set([...skippedIds, ...skipList])),
        currentStageId: 'guided-practice',
      });
    }
  };

  const handleTutorMode = (action: TutorActionId) => {
    onAskTutor({
      skillId: course.id,
      skillTitle: course.title,
      lessonTitle: activeStage.title,
      stage: activeStage.id === 'troubleshooting' ? 'TROUBLESHOOT' : 'LEARN',
      stageLabel: activeStage.title,
      note: `${activeStage.summary} ${activeStage.actionPrompt}`,
      suggestedAction: action,
    });
  };

  const handleAssessmentSubmit = () => {
    const total = course.assessments.length;
    const correct = course.assessments.reduce(
      (sum, q, idx) => sum + (answers[idx] === q.correctIndex ? 1 : 0),
      0
    );
    const score = Math.round((correct / total) * 100);
    setAssessmentSubmitted(true);
    onCompleteAssessment(course.id, course.title, score, correct, total);
    if (!completedIds.includes('assessment')) {
      persistProgress({ completedStageIds: [...completedIds, 'assessment'] });
    }
  };

  const pct = Math.round(
    (new Set([...completedIds, ...skippedIds]).size / Math.max(1, curriculum.length)) * 100
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Calm Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" /> Courses
          </button>
          <span className="text-slate-700">·</span>
          <span className="text-sm font-semibold text-white truncate">{course.title}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono text-cyan-300 tabular-nums mr-1">{pct}%</span>
          {!focusMode && (
            <>
              <button
                type="button"
                onClick={() => setLeftDrawerOpen((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#0B1122] text-slate-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PanelLeft className="w-3.5 h-3.5" /> Curriculum
              </button>
              <button
                type="button"
                onClick={() => setRightDrawerOpen((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#0B1122] text-slate-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PanelRight className="w-3.5 h-3.5" /> Help & Notes
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setFocusMode((f) => {
                const next = !f;
                if (next) {
                  setLeftDrawerOpen(false);
                  setRightDrawerOpen(false);
                } else {
                  setLeftDrawerOpen(true);
                }
                return next;
              });
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-slate-200 hover:border-cyan-400/60 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {focusMode ? 'Exit focus' : 'Focus mode'}
          </button>
        </div>
      </div>

      {/* Responsive 3-Column Progressive Workspace */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LAYER 3: Collapsible Curriculum & Entry Modes */}
        {leftDrawerOpen && !focusMode && (
          <aside className="w-full lg:w-72 shrink-0 rounded-xl border border-slate-800 bg-[#0B1122] p-4 space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white">Choose entry path</p>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleEntryMode('zero')}
                  className="px-2 py-1.5 rounded border border-slate-800 hover:border-cyan-400/50 text-slate-200 cursor-pointer"
                >
                  Start from zero
                </button>
                <button
                  type="button"
                  onClick={() => handleEntryMode('diagnostic')}
                  className="px-2 py-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 cursor-pointer"
                >
                  Test knowledge
                </button>
                <button
                  type="button"
                  onClick={() => handleEntryMode('continue')}
                  className="px-2 py-1.5 rounded border border-slate-800 hover:border-cyan-400/50 text-slate-200 cursor-pointer"
                >
                  Continue level
                </button>
                <button
                  type="button"
                  onClick={() => handleEntryMode('projects')}
                  className="px-2 py-1.5 rounded border border-slate-800 hover:border-cyan-400/50 text-slate-200 cursor-pointer"
                >
                  By projects
                </button>
              </div>
            </div>

            <nav className="space-y-1 pt-2 border-t border-slate-800">
              {curriculum.map((st, idx) => {
                const active = st.id === activeStageId && !showDiag;
                const done = completedIds.includes(st.id);
                const skipped = skippedIds.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => goToStage(st.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-800 text-white font-medium'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/50'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] w-5 shrink-0 ${
                        done ? 'text-emerald-400' : skipped ? 'text-cyan-400' : 'text-slate-500'
                      }`}
                    >
                      {done ? '✓' : skipped ? '»' : String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate">{st.title}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        )}

        {/* LAYER 1: Focused Learning Stage */}
        <main className="flex-1 min-w-0 w-full max-w-3xl mx-auto rounded-2xl border border-slate-800 bg-[#0B1122] p-6 sm:p-10 space-y-6">
          {showDiag ? (
            <div className="space-y-6">
              <div className="space-y-1">
                <p className="text-xs text-cyan-300 font-medium">Diagnostic check</p>
                <h1 className="text-2xl font-bold text-white">Test what you already know</h1>
                <p className="text-xs text-slate-400">
                  Score 70% or higher to skip Foundations, Terminology, and Principles and jump
                  straight to Guided Practice.
                </p>
              </div>

              {course.diagnosticQuestions.map((q, qIdx) => (
                <div key={qIdx} className="space-y-2.5 pb-4 border-b border-slate-800">
                  <p className="text-sm font-medium text-white">
                    {qIdx + 1}. {q.prompt}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs cursor-pointer ${
                          diagAnswers[qIdx] === optIdx
                            ? 'border-cyan-400 bg-cyan-500/10 text-white'
                            : 'border-slate-800 bg-[#070B19] text-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`diag-${qIdx}`}
                          checked={diagAnswers[qIdx] === optIdx}
                          onChange={() => setDiagAnswers((p) => ({ ...p, [qIdx]: optIdx }))}
                          className="mt-0.5 accent-cyan-400"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              {diagResult && (
                <div
                  className={`p-4 rounded-lg border text-xs space-y-2 ${
                    diagResult.passed
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <p className="font-semibold">
                    Score: {diagResult.score}% —{' '}
                    {diagResult.passed
                      ? 'Basics skipped! You can jump directly to Guided Practice.'
                      : 'We recommend starting from Foundations to fill in key concepts.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => goToStage(diagResult.passed ? 'guided-practice' : 'foundations')}
                    className="underline font-medium cursor-pointer"
                  >
                    {diagResult.passed ? 'Go to Guided Practice' : 'Start from Foundations'}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDiagnosticSubmit}
                  disabled={Object.keys(diagAnswers).length < course.diagnosticQuestions.length}
                  className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Check score
                </button>
                <button
                  type="button"
                  onClick={() => setShowDiag(false)}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Stage Header */}
              <div className="space-y-2 border-b border-slate-800/80 pb-5">
                <p className="text-xs text-slate-400 font-mono tabular-nums">
                  Stage {activeIdx + 1} of {curriculum.length}
                  {isSkipped ? ' · Skipped via diagnostic' : isDone ? ' · Completed' : ''}
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {activeStage.title}
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">{activeStage.summary}</p>
              </div>

              {/* Lesson Prose */}
              <div className="space-y-4 text-sm text-slate-200 leading-relaxed">
                {activeStage.body.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              {/* Stage-specific interactive panel */}
              {(activeStage.id === 'guided-practice' || activeStage.id === 'independent-exercises' || activeStage.id === 'troubleshooting') &&
                course.simulationId && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenLab(course.simulationId!)}
                      className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
                    >
                      Launch interactive practice studio
                    </button>
                  </div>
                )}

              {activeStage.id === 'real-world-projects' && (
                <div className="space-y-3 pt-2">
                  <textarea
                    rows={4}
                    value={projectNote}
                    onChange={(e) => {
                      setProjectNote(e.target.value);
                      setProjectSaved(false);
                    }}
                    placeholder="Record your project plan, tools used, or result summary..."
                    className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={!projectNote.trim()}
                      onClick={() => {
                        onSubmitProject(skill, projectNote.trim());
                        setProjectSaved(true);
                        if (!completedIds.includes('real-world-projects')) {
                          persistProgress({ completedStageIds: [...completedIds, 'real-world-projects'] });
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
                    >
                      Save project to portfolio
                    </button>
                    {projectSaved && <span className="text-xs text-emerald-300">Saved locally.</span>}
                  </div>
                </div>
              )}

              {activeStage.id === 'assessment' && (
                <div className="space-y-5 pt-2">
                  {course.assessments.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-2.5 pb-4 border-b border-slate-800 last:border-0">
                      <p className="text-sm font-medium text-white">
                        {qIdx + 1}. {q.prompt}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs cursor-pointer ${
                              answers[qIdx] === optIdx
                                ? 'border-cyan-400 bg-cyan-500/10 text-white'
                                : 'border-slate-800 bg-[#070B19] text-slate-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`a-${course.id}-${qIdx}`}
                              checked={answers[qIdx] === optIdx}
                              onChange={() => {
                                setAnswers((p) => ({ ...p, [qIdx]: optIdx }));
                                setAssessmentSubmitted(false);
                              }}
                              className="mt-0.5 accent-cyan-400"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                      {assessmentSubmitted && (
                        <p className={`text-xs ${answers[qIdx] === q.correctIndex ? 'text-emerald-300' : 'text-amber-200'}`}>
                          <strong>{answers[qIdx] === q.correctIndex ? 'Correct: ' : 'Review: '}</strong>
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={Object.keys(answers).length < course.assessments.length}
                    onClick={handleAssessmentSubmit}
                    className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Submit assessment
                  </button>
                </div>
              )}

              {activeStage.id === 'professional-application' && (
                <div className="space-y-3 pt-2">
                  <textarea
                    rows={3}
                    value={reflectionText}
                    onChange={(e) => {
                      setReflectionText(e.target.value);
                      setReflectionSaved(false);
                    }}
                    placeholder="Capture your key takeaway or next real-world project idea..."
                    className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={!reflectionText.trim()}
                      onClick={() => {
                        onSaveReflection(course.id, course.title, reflectionText.trim());
                        setReflectionSaved(true);
                        if (!completedIds.includes('professional-application')) {
                          persistProgress({ completedStageIds: [...completedIds, 'professional-application'] });
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
                    >
                      Save reflection
                    </button>
                    {reflectionSaved && <span className="text-xs text-emerald-300">Saved locally.</span>}
                  </div>
                </div>
              )}

              {/* Clear Next Step Box */}
              <div className="rounded-lg border border-slate-800 bg-[#070B19] px-4 py-3 text-xs text-slate-300 flex items-start gap-2.5">
                <BookOpen className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                <span>{activeStage.actionPrompt}</span>
              </div>

              {/* Navigation Footer */}
              <div className="pt-5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  disabled={activeIdx === 0}
                  onClick={() => goToStage(curriculum[activeIdx - 1].id)}
                  className="text-slate-400 hover:text-white disabled:opacity-30 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleDone(activeStage.id)}
                  className={`px-3.5 py-2 rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                    isDone
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 text-slate-200 hover:border-cyan-400/50'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isDone ? 'Completed' : 'Mark complete'}
                </button>

                <button
                  type="button"
                  disabled={activeIdx >= curriculum.length - 1}
                  onClick={() => goToStage(curriculum[activeIdx + 1].id)}
                  className="text-cyan-300 hover:text-cyan-200 font-semibold disabled:opacity-30 inline-flex items-center gap-1 cursor-pointer"
                >
                  Next stage <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}
        </main>

        {/* LAYER 2: Collapsible Contextual Assistance Drawer */}
        {rightDrawerOpen && !focusMode && (
          <aside className="w-full lg:w-80 shrink-0 rounded-xl border border-slate-800 bg-[#0B1122] p-4 space-y-4 text-xs">
            <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#070B19] border border-slate-800">
              {(
                [
                  { id: 'tutor', label: 'Tutor' },
                  { id: 'glossary', label: 'Glossary' },
                  { id: 'notes', label: 'Notes' },
                  { id: 'hints', label: 'Hints' },
                  { id: 'details', label: 'Details' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAssistTab(t.id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                    assistTab === t.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {assistTab === 'tutor' && (
              <div className="space-y-2">
                <p className="text-slate-400 leading-relaxed">
                  Launch the AI Tutor with full context for <strong>{activeStage.title}</strong>:
                </p>
                {(
                  [
                    { id: 'explain_concept', label: 'Explain this concept' },
                    { id: 'show_example', label: 'Give me an example' },
                    { id: 'teach_from_beginning', label: 'Teach from the beginning' },
                    { id: 'give_hint', label: 'Give me a hint' },
                    { id: 'test_knowledge', label: 'Test my knowledge' },
                    { id: 'advanced_explanation', label: 'Advanced explanation' },
                    { id: 'real_world_applications', label: 'Real-world applications' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleTutorMode(m.id)}
                    className="w-full text-left px-3 py-2 rounded-lg border border-slate-800 bg-[#070B19] hover:border-cyan-400/50 text-slate-200 cursor-pointer"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {assistTab === 'glossary' && (
              <div className="space-y-3">
                {course.glossary.map((g) => (
                  <div key={g.term} className="space-y-0.5 pb-2 border-b border-slate-800/70 last:border-0">
                    <p className="font-semibold text-white">{g.term}</p>
                    <p className="text-slate-400 leading-relaxed">{g.definition}</p>
                  </div>
                ))}
              </div>
            )}

            {assistTab === 'notes' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Jot down a note for this course..."
                    className="w-full rounded-lg bg-[#070B19] border border-slate-700 p-2.5 text-slate-100 placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    disabled={!noteDraft.trim()}
                    onClick={() => {
                      onAddNote?.({
                        title: `${course.title} — ${activeStage.title}`,
                        content: noteDraft.trim(),
                        courseId: course.id,
                        courseTitle: course.title,
                      });
                      setNoteDraft('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 disabled:opacity-40 text-slate-950 font-semibold cursor-pointer"
                  >
                    Save note
                  </button>
                </div>

                {courseNotes.length === 0 ? (
                  <p className="text-slate-500">No notes saved for this course yet.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {courseNotes.map((n) => (
                      <div key={n.id} className="p-2.5 rounded-lg border border-slate-800 bg-[#070B19] space-y-1">
                        <div className="flex justify-between gap-2">
                          <span className="font-medium text-slate-200 truncate">{n.source === 'tutor-export' ? 'From AI Tutor' : 'Note'}</span>
                          {onDeleteNote && (
                            <button type="button" onClick={() => onDeleteNote(n.id)} className="text-slate-500 hover:text-rose-300 cursor-pointer" aria-label="Delete note">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{n.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {assistTab === 'hints' && (
              <div className="space-y-3 text-slate-300 leading-relaxed">
                <p className="inline-flex items-center gap-1.5 text-cyan-300 font-semibold">
                  <HelpCircle className="w-4 h-4" /> Quick tip
                </p>
                <p>
                  {activeStage.hint ||
                    'Break this step into one tiny testable piece and check the Troubleshooting stage if anything feels stuck.'}
                </p>
              </div>
            )}

            {assistTab === 'details' && (
              <div className="space-y-3 text-slate-300 leading-relaxed">
                <div>
                  <p className="text-slate-500">Difficulty · Expected time</p>
                  <p className="text-white">{course.difficulty} · {course.durationHours} hours</p>
                </div>
                <div>
                  <p className="text-slate-500">Prerequisites</p>
                  <p>{course.prerequisites.join(', ')}</p>
                </div>
                <div>
                  <p className="text-slate-500">Software / Free alternatives</p>
                  <p>{[...course.requiredSoftware, ...course.freeAlternatives].slice(0, 4).join(' · ')}</p>
                </div>
                <div>
                  <p className="text-slate-500">Equipment</p>
                  <p>{course.requiredEquipment.join(', ')}</p>
                </div>
                <div>
                  <p className="text-slate-500">Applications</p>
                  <p>{course.professionalApplications.join(', ')}</p>
                </div>
                <div>
                  <p className="text-slate-500">Languages</p>
                  <p>{course.supportedLanguages.length} Indian languages (text & audio decoupled)</p>
                </div>
                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800">
                  Progress and notes are saved locally in this browser.
                </p>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
