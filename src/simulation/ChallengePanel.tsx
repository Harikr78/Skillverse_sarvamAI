import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import type { SimulationChallenge, SimulationEvaluation } from './types';

interface ChallengePanelProps {
  challenges: SimulationChallenge[];
  activeChallenge: SimulationChallenge;
  onSelectChallenge: (challenge: SimulationChallenge) => void;
  elapsedSeconds: number;
  evaluation: SimulationEvaluation | null;
  selectedDiagnosisId?: string;
  onSelectDiagnosis?: (id: string) => void;
  onAskTutor?: () => void;
  askTutorLabel?: string;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const ChallengePanel: React.FC<ChallengePanelProps> = ({
  challenges,
  activeChallenge,
  onSelectChallenge,
  elapsedSeconds,
  evaluation,
  selectedDiagnosisId,
  onSelectDiagnosis,
  onAskTutor,
  askTutorLabel = 'Ask Sarvam Tutor with live lab state',
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [revealedHints, setRevealedHints] = useState(0);

  const handleSwitch = (challenge: SimulationChallenge) => {
    setRevealedHints(0);
    onSelectChallenge(challenge);
  };

  const diffColor =
    activeChallenge.difficulty === 'Beginner'
      ? 'text-emerald-300'
      : activeChallenge.difficulty === 'Intermediate'
        ? 'text-amber-300'
        : 'text-rose-300';

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-4">
      {/* Selector Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {challenges.map((ch) => {
            const active = ch.id === activeChallenge.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleSwitch(ch)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/15 text-white'
                    : 'border-slate-800 bg-[#070B19] text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {ch.title.length > 28 ? `${ch.title.slice(0, 27)}…` : ch.title}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 shrink-0 text-xs">
          <span className="font-mono text-slate-400 tabular-nums">
            Session {formatDuration(elapsedSeconds)}
          </span>
          {onAskTutor && (
            <button
              type="button"
              onClick={onAskTutor}
              className="px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {askTutorLabel}
            </button>
          )}
        </div>
      </div>

      {/* Active Challenge Brief */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1 max-w-3xl">
            <p className="text-[11px] text-slate-400">
              <span className={`font-semibold ${diffColor}`}>{activeChallenge.difficulty}</span>
              {' · '}
              {activeChallenge.isTroubleshooting ? 'Troubleshooting Challenge' : 'Practical Task'}
              {' · '}
              {activeChallenge.startingSummary}
            </p>
            <h2 className="text-base font-semibold text-white">{activeChallenge.title}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">{activeChallenge.objective}</p>
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="text-xs text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            {showDetails ? 'Hide steps & hints' : 'Steps, materials & hints'}
            {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showDetails && (
          <div className="grid md:grid-cols-3 gap-4 pt-3 text-xs border-t border-slate-800/60">
            <div className="space-y-1.5">
              <p className="font-semibold text-slate-200">Instructions</p>
              <ol className="space-y-1 text-slate-400 list-decimal list-inside leading-relaxed">
                {activeChallenge.instructions.map((ins, i) => (
                  <li key={i}>{ins}</li>
                ))}
              </ol>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-slate-200">Required materials & constraints</p>
              <p className="text-slate-400 leading-relaxed">
                {activeChallenge.materials.join(' · ')}
              </p>
              <ul className="space-y-1 text-amber-200/90 pt-1">
                {activeChallenge.constraints.map((c, i) => (
                  <li key={i}>· {c}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-200 inline-flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-cyan-300" /> Optional hints
                </p>
                {revealedHints < activeChallenge.hints.length && (
                  <button
                    type="button"
                    onClick={() => setRevealedHints((h) => h + 1)}
                    className="text-cyan-300 hover:underline cursor-pointer"
                  >
                    Reveal hint {revealedHints + 1}/{activeChallenge.hints.length}
                  </button>
                )}
              </div>
              {revealedHints === 0 ? (
                <p className="text-slate-500">Try investigating first—hints stay hidden until requested.</p>
              ) : (
                <ul className="space-y-1.5 text-cyan-200 leading-relaxed">
                  {activeChallenge.hints.slice(0, revealedHints).map((h, i) => (
                    <li key={i}>Hint {i + 1}: {h}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Troubleshooting Diagnosis Picker (when applicable) */}
      {activeChallenge.isTroubleshooting &&
        activeChallenge.troubleshootingOptions &&
        onSelectDiagnosis && (
          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <p className="text-xs font-medium text-slate-200">
              Root-cause diagnosis (investigate first, then select your finding):
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {activeChallenge.troubleshootingOptions.map((opt) => {
                const chosen = selectedDiagnosisId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectDiagnosis(opt.id)}
                    className={`px-3 py-2 rounded-lg border text-left text-xs cursor-pointer transition-colors ${
                      chosen
                        ? 'border-amber-400 bg-amber-500/15 text-amber-100'
                        : 'border-slate-800 bg-[#070B19] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

      {/* Evaluation Outcome Card */}
      {evaluation && (
        <div
          className={`rounded-lg border p-4 space-y-3 text-xs ${
            evaluation.passed
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-amber-500/40 bg-amber-500/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              {evaluation.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <XCircle className="w-4 h-4 text-amber-400" />
              )}
              <span className={evaluation.passed ? 'text-emerald-200' : 'text-amber-200'}>
                {evaluation.passed ? 'Challenge Passed' : 'Needs Revision'} — {evaluation.score}%
              </span>
            </div>
            <span className="font-mono text-slate-300 tabular-nums">
              {evaluation.metricsSummary}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {evaluation.checks.map((chk, i) => (
              <div
                key={i}
                className="rounded-md bg-[#070B19]/70 border border-slate-800/80 px-3 py-2 space-y-0.5"
              >
                <p className={chk.passed ? 'text-emerald-300 font-medium' : 'text-rose-300 font-medium'}>
                  {chk.passed ? '✓' : '✗'} {chk.label}
                </p>
                <p className="text-[11px] text-slate-400">{chk.detail}</p>
              </div>
            ))}
          </div>

          <p className="text-slate-200 leading-relaxed">{evaluation.feedback}</p>
        </div>
      )}
    </div>
  );
};
