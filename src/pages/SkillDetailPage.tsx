import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { LEARNING_STAGES, STAGE_LABELS, WORLDS_META } from '../data/catalog';
import type {
  LearningCycleStage,
  SimulationId,
  SkillModule,
  SkillProgress,
  TutorActionId,
  TutorHandoffContext,
} from '../types/skillverse';

interface SkillDetailPageProps {
  skill: SkillModule;
  progress?: SkillProgress;
  onBack: () => void;
  onToggleStage: (skillId: string, stage: LearningCycleStage) => void;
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

export const SkillDetailPage: React.FC<SkillDetailPageProps> = ({
  skill,
  progress,
  onBack,
  onToggleStage,
  onCompleteAssessment,
  onSaveReflection,
  onSubmitProject,
  onOpenLab,
  onAskTutor,
}) => {
  const [activeStage, setActiveStage] = useState<LearningCycleStage>('LEARN');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [assessmentSubmitted, setAssessmentSubmitted] = useState(false);
  const [reflectionText, setReflectionText] = useState(progress?.reflectionNote || '');
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [projectNote, setProjectNote] = useState(progress?.projectNote || '');
  const [projectSaved, setProjectSaved] = useState(false);

  const meta = WORLDS_META[skill.world];
  const completedStages = progress?.completedStages || [];

  const handleTutor = (suggestedAction: TutorActionId) => {
    onAskTutor({
      skillId: skill.id,
      skillTitle: skill.title,
      stage: activeStage,
      note: skill.stages[activeStage],
      suggestedAction,
    });
  };

  const handleAssessmentSubmit = () => {
    const total = skill.assessments.length;
    const correct = skill.assessments.reduce(
      (sum, q, idx) => sum + (answers[idx] === q.correctIndex ? 1 : 0),
      0
    );
    const score = Math.round((correct / total) * 100);
    setAssessmentSubmitted(true);
    onCompleteAssessment(skill.id, skill.title, score, correct, total);
  };

  const handleReflectionSave = () => {
    if (!reflectionText.trim()) return;
    onSaveReflection(skill.id, skill.title, reflectionText.trim());
    setReflectionSaved(true);
  };

  const handleProjectSave = () => {
    if (!projectNote.trim()) return;
    onSubmitProject(skill, projectNote.trim());
    setProjectSaved(true);
  };

  const stageDone = completedStages.includes(activeStage);

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Explore
      </button>

      {/* Header */}
      <section className="space-y-4 border-b border-slate-800/80 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            <span className={meta.accentText}>{meta.title}</span> · {skill.subField} ·{' '}
            {skill.difficulty} · {skill.durationHours} hours
          </span>
          <span className="font-mono text-cyan-300 tabular-nums">
            {completedStages.length} / {LEARNING_STAGES.length} stages complete
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">{skill.title}</h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
          {skill.introduction}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {skill.simulationId && (
            <button
              type="button"
              onClick={() => onOpenLab(skill.simulationId!)}
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Launch Simulation Lab
            </button>
          )}
          <button
            type="button"
            onClick={() => handleTutor('explain_concept')}
            className="px-4 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-slate-100 text-xs font-medium cursor-pointer"
          >
            Ask Sarvam Tutor ({STAGE_LABELS[activeStage]})
          </button>
        </div>
      </section>

      {/* Stage Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0C1224] border border-slate-800 overflow-x-auto">
        {LEARNING_STAGES.map((stage, idx) => {
          const isCurrent = activeStage === stage;
          const isDone = completedStages.includes(stage);
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setActiveStage(stage)}
              className={`px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className={isDone ? 'text-emerald-400' : 'text-slate-500'}>
                {isDone ? '✓' : `0${idx + 1}`}
              </span>
              {STAGE_LABELS[stage]}
            </button>
          );
        })}
      </div>

      {/* Active Stage Workbench */}
      <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-white">
              {STAGE_LABELS[activeStage]}
            </h2>
            <p className="text-xs text-slate-400">{skill.stages[activeStage]}</p>
          </div>
          <button
            type="button"
            onClick={() => onToggleStage(skill.id, activeStage)}
            className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
              stageDone
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 text-slate-300 hover:border-cyan-400/60'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {stageDone ? 'Completed' : 'Mark stage complete'}
          </button>
        </div>

        {activeStage === 'LEARN' && (
          <div className="space-y-5 text-sm">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-cyan-300">Core concepts</h3>
              <ul className="space-y-2.5 text-slate-200 leading-relaxed text-xs sm:text-sm">
                {skill.learnKeyPoints.map((pt, i) => (
                  <li key={i}>· {pt}</li>
                ))}
              </ul>
            </div>
            <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-slate-800/80 text-xs">
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-300">Prerequisites</p>
                <p className="text-slate-400 leading-relaxed">{skill.prerequisites.join(' · ')}</p>
              </div>
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-300">Real-world applications</p>
                <p className="text-slate-400 leading-relaxed">{skill.applications.join(' · ')}</p>
              </div>
            </div>
          </div>
        )}

        {activeStage === 'EXPLORE' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">
              Key instruments, components, or frameworks used in {skill.subField}:
            </p>
            <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
              {skill.exploreItems.map((item) => (
                <div key={item.name} className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                  <span className="text-sm font-semibold text-white sm:w-60 shrink-0">
                    {item.name}
                  </span>
                  <span className="text-xs text-slate-300 leading-relaxed">{item.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeStage === 'PRACTISE' && (
          <div className="space-y-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <p>{skill.stages.PRACTISE}</p>
            <div className="space-y-2">
              <p className="font-semibold text-white text-xs">Learning objectives for this practice:</p>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {skill.objectives.map((obj, idx) => (
                  <li key={idx}>· {obj}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              {skill.simulationId && (
                <button
                  type="button"
                  onClick={() => onOpenLab(skill.simulationId!)}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Open Interactive 2D Lab
                </button>
              )}
              <button
                type="button"
                onClick={() => handleTutor('guide_practical')}
                className="px-4 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-slate-100 text-xs font-medium cursor-pointer"
              >
                Guide me through this practical task
              </button>
            </div>
          </div>
        )}

        {activeStage === 'TROUBLESHOOT' && (
          <div className="space-y-5">
            <div className="divide-y divide-slate-800/80 border-y border-slate-800/80 text-xs sm:text-sm">
              <div className="py-3.5 space-y-1">
                <p className="font-semibold text-amber-300 text-xs">Observed symptom</p>
                <p className="text-slate-200 leading-relaxed">{skill.troubleshootScenario.symptom}</p>
              </div>
              <div className="py-3.5 space-y-1">
                <p className="font-semibold text-rose-300 text-xs">Likely root cause</p>
                <p className="text-slate-300 leading-relaxed">{skill.troubleshootScenario.cause}</p>
              </div>
              <div className="py-3.5 space-y-1">
                <p className="font-semibold text-emerald-300 text-xs">Corrective action</p>
                <p className="text-slate-200 leading-relaxed">{skill.troubleshootScenario.fix}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {skill.simulationId && (
                <button
                  type="button"
                  onClick={() => onOpenLab(skill.simulationId!)}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Test fix in 2D Lab
                </button>
              )}
              <button
                type="button"
                onClick={() => handleTutor('troubleshoot_mistake')}
                className="px-4 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-slate-100 text-xs font-medium cursor-pointer"
              >
                Ask Sarvam Tutor to troubleshoot
              </button>
            </div>
          </div>
        )}

        {activeStage === 'CREATE' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-white">{skill.createBrief.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {skill.createBrief.deliverable}
              </p>
              <ul className="space-y-1.5 text-xs text-slate-400 pt-1">
                {skill.createBrief.checklist.map((item, i) => (
                  <li key={i}>· {item}</li>
                ))}
              </ul>
            </div>

            <label className="block space-y-2 text-xs">
              <span className="text-slate-200 font-medium">
                Record your mini-project summary or link your lab outcome
              </span>
              <textarea
                rows={4}
                value={projectNote}
                onChange={(e) => {
                  setProjectNote(e.target.value);
                  setProjectSaved(false);
                }}
                placeholder="Summarize what you built, parameters tested, or design choices made..."
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleProjectSave}
                disabled={!projectNote.trim()}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Save Project to Portfolio
              </button>
              {projectSaved && (
                <span className="text-xs text-emerald-300">Saved as simulated project.</span>
              )}
            </div>
          </div>
        )}

        {activeStage === 'ASSESS' && (
          <div className="space-y-6">
            {skill.assessments.map((q, qIdx) => (
              <div key={qIdx} className="space-y-3 pb-5 border-b border-slate-800/80 last:border-0">
                <p className="text-sm font-medium text-white">
                  {qIdx + 1}. {q.prompt}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className={`flex items-start gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                        answers[qIdx] === optIdx
                          ? 'border-cyan-400 bg-cyan-500/10 text-white'
                          : 'border-slate-800 bg-[#070B19] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${skill.id}-${qIdx}`}
                        checked={answers[qIdx] === optIdx}
                        onChange={() => {
                          setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
                          setAssessmentSubmitted(false);
                        }}
                        className="mt-0.5 accent-cyan-400"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>

                {assessmentSubmitted && (
                  <p
                    className={`text-xs leading-relaxed ${
                      answers[qIdx] === q.correctIndex ? 'text-emerald-300' : 'text-amber-200'
                    }`}
                  >
                    <strong>
                      {answers[qIdx] === q.correctIndex ? 'Correct: ' : 'Review: '}
                    </strong>
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAssessmentSubmit}
                disabled={Object.keys(answers).length < skill.assessments.length}
                className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Submit Assessment
              </button>
              <button
                type="button"
                onClick={() => handleTutor('practice_question')}
                className="px-4 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-slate-100 text-xs font-medium cursor-pointer"
              >
                Generate extra question with Sarvam AI
              </button>
            </div>
          </div>
        )}

        {activeStage === 'REFLECT' && (
          <div className="space-y-4">
            <p className="text-sm text-slate-200 leading-relaxed">{skill.reflectPrompt}</p>
            <textarea
              rows={4}
              value={reflectionText}
              onChange={(e) => {
                setReflectionText(e.target.value);
                setReflectionSaved(false);
              }}
              placeholder="Write your takeaway, mistake learned from, or question you want to explore next..."
              className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleReflectionSave}
                disabled={!reflectionText.trim()}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Save Reflection
              </button>
              {reflectionSaved && (
                <span className="text-xs text-emerald-300">
                  Reflection saved to your learning history.
                </span>
              )}
            </div>
          </div>
        )}

        {/* Next Stage Footer */}
        <div className="pt-5 border-t border-slate-800/80 flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={LEARNING_STAGES.indexOf(activeStage) === 0}
            onClick={() =>
              setActiveStage(LEARNING_STAGES[LEARNING_STAGES.indexOf(activeStage) - 1])
            }
            className="text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
          >
            Previous stage
          </button>
          <button
            type="button"
            disabled={LEARNING_STAGES.indexOf(activeStage) === LEARNING_STAGES.length - 1}
            onClick={() =>
              setActiveStage(LEARNING_STAGES[LEARNING_STAGES.indexOf(activeStage) + 1])
            }
            className="text-cyan-300 hover:text-cyan-200 font-medium disabled:opacity-30 cursor-pointer"
          >
            Next stage
          </button>
        </div>
      </section>
    </div>
  );
};
