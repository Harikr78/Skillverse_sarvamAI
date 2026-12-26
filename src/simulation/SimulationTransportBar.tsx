import React from 'react';
import { Pause, Play, RotateCcw, SkipForward, Square } from 'lucide-react';
import type { SimulationStatus } from './useSimulationClock';

interface SimulationTransportBarProps {
  status: SimulationStatus;
  progress: number; // 0..1
  timeLabel: string;
  stageLabel: string;
  speed: number;
  speedOptions?: number[];
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onStep: () => void;
  onSpeedChange: (speed: number) => void;
  stepLabel?: string;
  accentClass?: string;
}

const STATUS_STYLES: Record<SimulationStatus, string> = {
  idle: 'text-slate-400',
  running: 'text-emerald-300',
  paused: 'text-amber-300',
  stopped: 'text-rose-300',
  completed: 'text-cyan-300',
};

const STATUS_LABELS: Record<SimulationStatus, string> = {
  idle: 'Idle',
  running: 'Running',
  paused: 'Paused',
  stopped: 'Stopped',
  completed: 'Completed',
};

export const SimulationTransportBar: React.FC<SimulationTransportBarProps> = ({
  status,
  progress,
  timeLabel,
  stageLabel,
  speed,
  speedOptions = [0.5, 1, 2, 4],
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  onStep,
  onSpeedChange,
  stepLabel = 'Step',
  accentClass = 'bg-cyan-400',
}) => {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Primary transport buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {status === 'running' ? (
            <button
              type="button"
              onClick={onPause}
              className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" /> Pause
            </button>
          ) : status === 'paused' || status === 'stopped' ? (
            <button
              type="button"
              onClick={onResume}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" /> Resume
            </button>
          ) : (
            <button
              type="button"
              onClick={onStart}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" /> {status === 'completed' ? 'Run Again' : 'Start'}
            </button>
          )}

          <button
            type="button"
            onClick={onStep}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#070B19] hover:border-cyan-400/60 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            title="Advance one simulation step"
          >
            <SkipForward className="w-3.5 h-3.5" /> {stepLabel}
          </button>

          <button
            type="button"
            onClick={onStop}
            disabled={status === 'idle'}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#070B19] hover:border-rose-400/60 disabled:opacity-40 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <Square className="w-3 h-3" /> Stop
          </button>

          <button
            type="button"
            onClick={onReset}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#070B19] hover:border-slate-500 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        {/* Status, readout & speed */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="font-mono tabular-nums">
            <span className={`font-semibold ${STATUS_STYLES[status]}`}>
              {STATUS_LABELS[status]}
            </span>
            <span className="text-slate-600 mx-2">·</span>
            <span className="text-slate-200">{timeLabel}</span>
          </div>

          <label className="inline-flex items-center gap-1.5 text-slate-400">
            <span>Speed</span>
            <select
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="rounded bg-[#070B19] border border-slate-700 px-2 py-1 text-slate-200 font-mono text-[11px]"
              aria-label="Simulation speed"
            >
              {speedOptions.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}×
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Progress & Stage */}
      <div className="space-y-1.5">
        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-[width] duration-75 ${accentClass}`}
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="truncate">{stageLabel}</span>
          <span className="font-mono tabular-nums shrink-0 ml-2">
            {Math.round(progress * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};
