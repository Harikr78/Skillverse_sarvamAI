import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Scissors, Trash2 } from 'lucide-react';
import type { SimulationContextSnapshot } from '../../simulation/types';

interface TimelineClip {
  id: string;
  track: 'video' | 'broll' | 'voice' | 'music';
  label: string;
  startSec: number;
  durationSec: number;
  transition: 'Cut' | 'Crossfade' | 'J-Cut' | 'L-Cut';
  colorClass: string;
}

interface VideoEditingLabProps {
  onSaveOutcome?: (payload: {
    title: string;
    metricsSummary: string;
    challengeName: string;
  }) => void;
  onAskTutor?: (snapshot: SimulationContextSnapshot) => void;
}

const INITIAL_CLIPS: TimelineClip[] = [
  { id: 'v1', track: 'video', label: 'Intro Hook', startSec: 0, durationSec: 8, transition: 'Cut', colorClass: 'bg-cyan-500/30 border-cyan-400/60' },
  { id: 'v2', track: 'video', label: 'Core Demo', startSec: 8, durationSec: 18, transition: 'J-Cut', colorClass: 'bg-cyan-500/30 border-cyan-400/60' },
  { id: 'v3', track: 'video', label: 'Summary CTA', startSec: 26, durationSec: 8, transition: 'Crossfade', colorClass: 'bg-cyan-500/30 border-cyan-400/60' },
  { id: 'b1', track: 'broll', label: 'Close-up B-Roll', startSec: 10, durationSec: 7, transition: 'Cut', colorClass: 'bg-violet-500/30 border-violet-400/60' },
  { id: 'a1', track: 'voice', label: 'Voiceover Narration', startSec: 0, durationSec: 32, transition: 'Cut', colorClass: 'bg-emerald-500/30 border-emerald-400/60' },
  { id: 'm1', track: 'music', label: 'Background Bed', startSec: 0, durationSec: 34, transition: 'Crossfade', colorClass: 'bg-amber-500/25 border-amber-400/50' },
];

const TRACK_META: Array<{ id: TimelineClip['track']; label: string }> = [
  { id: 'video', label: 'V2 A-Roll' },
  { id: 'broll', label: 'V1 B-Roll' },
  { id: 'voice', label: 'A1 Voiceover' },
  { id: 'music', label: 'A2 Music' },
];

export const VideoEditingLab: React.FC<VideoEditingLabProps> = ({ onSaveOutcome, onAskTutor }) => {
  const [clips, setClips] = useState<TimelineClip[]>(INITIAL_CLIPS);
  const [selectedId, setSelectedId] = useState<string>('v1');
  const [playheadSec, setPlayheadSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceDb, setVoiceDb] = useState(-6);
  const [musicDb, setMusicDb] = useState(-22);
  const [resolution, setResolution] = useState<'1080p' | '4K'>('1080p');
  const [fps, setFps] = useState<24 | 30 | 60>(30);
  const [bitrateMbps, setBitrateMbps] = useState(14);
  const [savedNotice, setSavedNotice] = useState(false);

  const totalDuration = Math.max(20, ...clips.map((c) => c.startSec + c.durationSec));
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      lastTickRef.current = null;
      return;
    }
    let rafId = 0;
    const step = (ts: number) => {
      if (lastTickRef.current !== null) {
        const dt = (ts - lastTickRef.current) / 1000;
        setPlayheadSec((prev) => {
          const next = prev + dt;
          if (next >= totalDuration) {
            setPlaying(false);
            return 0;
          }
          return next;
        });
      }
      lastTickRef.current = ts;
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [playing, totalDuration]);

  const selectedClip = clips.find((c) => c.id === selectedId) || null;
  const activeVideoClip =
    clips.find((c) => c.track === 'broll' && playheadSec >= c.startSec && playheadSec < c.startSec + c.durationSec) ||
    clips.find((c) => c.track === 'video' && playheadSec >= c.startSec && playheadSec < c.startSec + c.durationSec);

  const headroomWarning = musicDb - voiceDb > -10;
  const bitrateWarning =
    (resolution === '1080p' && bitrateMbps < 8) || (resolution === '4K' && bitrateMbps < 28);
  const estFileSizeMb = ((bitrateMbps * totalDuration) / 8).toFixed(1);

  const handleSplitAtPlayhead = () => {
    if (!selectedClip) return;
    if (playheadSec <= selectedClip.startSec + 1 || playheadSec >= selectedClip.startSec + selectedClip.durationSec - 1) {
      return;
    }
    const leftDur = Math.round((playheadSec - selectedClip.startSec) * 10) / 10;
    const rightDur = Math.round((selectedClip.durationSec - leftDur) * 10) / 10;
    const rightClip: TimelineClip = {
      ...selectedClip,
      id: `${selectedClip.id}-${Date.now().toString(36)}`,
      label: `${selectedClip.label} B`,
      startSec: playheadSec,
      durationSec: rightDur,
    };
    setClips((prev) =>
      prev.flatMap((c) =>
        c.id === selectedClip.id ? [{ ...c, durationSec: leftDur }, rightClip] : [c]
      )
    );
  };

  const handleAddBroll = () => {
    const start = Math.min(playheadSec, Math.max(0, totalDuration - 5));
    const added: TimelineClip = {
      id: `b-${Date.now().toString(36)}`,
      track: 'broll',
      label: 'Cutaway Clip',
      startSec: Math.round(start),
      durationSec: 5,
      transition: 'Cut',
      colorClass: 'bg-violet-500/30 border-violet-400/60',
    };
    setClips((prev) => [...prev, added]);
    setSelectedId(added.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedClip || clips.length <= 1) return;
    setClips((prev) => prev.filter((c) => c.id !== selectedClip.id));
    setSelectedId(clips.find((c) => c.id !== selectedClip.id)?.id || '');
  };

  const handleExportPlan = () => {
    setSavedNotice(true);
    onSaveOutcome?.({
      title: `Video Edit Plan (${resolution} · ${fps} fps · ${totalDuration.toFixed(0)}s)`,
      challengeName: 'Multi-track pacing & audio mix',
      metricsSummary: `Voice ${voiceDb} dB · Music ${musicDb} dB · ${bitrateMbps} Mbps (~${estFileSizeMb} MB) · ${clips.length} clips`,
    });
  };

  const buildSnapshot = (): SimulationContextSnapshot => ({
    labId: 'drawing',
    labName: 'Video Editing Timeline Lab',
    challengeTitle: 'Multi-track pacing & audio balance',
    stage: 'Timeline Mixing',
    parametersSummary: `Resolution=${resolution}, FPS=${fps}, Bitrate=${bitrateMbps} Mbps, Duration=${totalDuration.toFixed(1)}s, Voice=${voiceDb} dB, Music=${musicDb} dB`,
    componentsSummary: `${clips.length} clips across 4 tracks`,
    errorsDetected: [
      ...(headroomWarning ? ['Music track too close to voiceover loudness'] : []),
      ...(bitrateWarning ? [`Export bitrate (${bitrateMbps} Mbps) low for ${resolution}`] : []),
    ],
    resultsSummary: `Estimated file size ~${estFileSizeMb} MB`,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Video Editing Timeline Lab</h2>
          <p className="text-xs text-slate-400 mt-1">
            Conceptual editor teaching multi-track cuts, J/L transitions, audio headroom, and export
            math (does not encode real MP4 files in browser).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAskTutor?.(buildSnapshot())}
            className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-xs text-slate-200 cursor-pointer"
          >
            Ask AI Tutor
          </button>
          <button
            type="button"
            onClick={handleExportPlan}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Save Edit Plan
          </button>
        </div>
      </div>

      {savedNotice && (
        <p className="text-xs text-emerald-300">Saved conceptual edit plan to your browser-local portfolio.</p>
      )}

      {/* Program Monitor & Controls Split */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#050914] p-5 flex flex-col justify-between min-h-[260px]">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
            <span>{resolution} · {fps} fps</span>
            <span>{playheadSec.toFixed(1)}s / {totalDuration.toFixed(1)}s</span>
          </div>

          <div className="my-6 flex-1 rounded-lg border border-slate-800/80 bg-[#0B1224] flex flex-col items-center justify-center p-6 text-center space-y-2">
            <p className="text-xs text-cyan-300 font-medium">
              {activeVideoClip ? (activeVideoClip.track === 'broll' ? 'B-Roll Overlay Active' : 'A-Roll Frame Active') : 'Gap / Black Frame'}
            </p>
            <p className="text-2xl font-bold text-white tracking-tight">
              {activeVideoClip ? activeVideoClip.label : 'No Clip Under Playhead'}
            </p>
            {activeVideoClip && (
              <p className="text-xs text-slate-400">
                Transition: {activeVideoClip.transition} · Duration: {activeVideoClip.durationSec}s
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={handleSplitAtPlayhead}
              disabled={!selectedClip}
              className="px-3 py-2 rounded-lg border border-slate-700 hover:border-cyan-400/60 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Scissors className="w-3.5 h-3.5" /> Split at playhead
            </button>
            <button
              type="button"
              onClick={handleAddBroll}
              className="px-3 py-2 rounded-lg border border-slate-700 hover:border-violet-400/60 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add B-Roll
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setPlayheadSec(0);
                setClips(INITIAL_CLIPS);
                setSelectedId('v1');
                setSavedNotice(false);
              }}
              className="px-3 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 inline-flex items-center gap-1.5 cursor-pointer ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Mix & Export Inspector */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B1122] p-5 space-y-5 text-xs">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Audio Mix & Export Estimator</h3>
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Voiceover level</span>
                <span className="font-mono tabular-nums">{voiceDb} dB</span>
              </div>
              <input
                type="range"
                min={-24}
                max={0}
                value={voiceDb}
                onChange={(e) => setVoiceDb(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Music bed level</span>
                <span className="font-mono tabular-nums">{musicDb} dB</span>
              </div>
              <input
                type="range"
                min={-40}
                max={-4}
                value={musicDb}
                onChange={(e) => setMusicDb(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </label>
            <p className={headroomWarning ? 'text-amber-300' : 'text-emerald-300'}>
              {headroomWarning
                ? '▲ Check headroom: Keep music at least 12–18 dB below speech.'
                : '● Balanced mix: Dialogue sits cleanly above background music.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800">
            <label className="space-y-1">
              <span className="text-slate-400">Resolution</span>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value as '1080p' | '4K')}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-2.5 py-2 text-slate-100"
              >
                <option value="1080p">1080p Full HD</option>
                <option value="4K">4K UHD</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Frame rate</span>
              <select
                value={fps}
                onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
                className="w-full rounded-lg bg-[#070B19] border border-slate-700 px-2.5 py-2 text-slate-100"
              >
                <option value={24}>24 fps (Film)</option>
                <option value={30}>30 fps (Web)</option>
                <option value={60}>60 fps (Slow-mo ready)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-slate-300">
              <span>Export bitrate</span>
              <span className="font-mono tabular-nums">{bitrateMbps} Mbps (~{estFileSizeMb} MB)</span>
            </div>
            <input
              type="range"
              min={4}
              max={60}
              value={bitrateMbps}
              onChange={(e) => setBitrateMbps(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>
          {bitrateWarning && (
            <p className="text-amber-300">
              ▲ Low bitrate for {resolution}: fine detail may compress heavily.
            </p>
          )}
        </div>
      </div>

      {/* Multi-Track Timeline */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1122] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-white">Timeline Tracks</span>
          <input
            type="range"
            min={0}
            max={totalDuration}
            step={0.5}
            value={playheadSec}
            onChange={(e) => setPlayheadSec(Number(e.target.value))}
            aria-label="Scrub playhead"
            className="w-56 accent-cyan-400"
          />
        </div>

        <div className="space-y-2 overflow-x-auto pb-1">
          {TRACK_META.map((track) => (
            <div key={track.id} className="flex items-center gap-3 min-w-[600px]">
              <span className="w-24 text-[11px] font-mono text-slate-400 shrink-0">{track.label}</span>
              <div className="relative flex-1 h-10 rounded-md bg-[#070B19] border border-slate-800">
                {clips
                  .filter((c) => c.track === track.id)
                  .map((clip) => {
                    const leftPct = (clip.startSec / totalDuration) * 100;
                    const widthPct = Math.max(4, (clip.durationSec / totalDuration) * 100);
                    const isSelected = clip.id === selectedId;
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        onClick={() => setSelectedId(clip.id)}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute top-1 bottom-1 rounded px-2 text-[11px] font-medium text-white truncate border transition-colors cursor-pointer ${clip.colorClass} ${isSelected ? 'ring-2 ring-white/80' : ''}`}
                      >
                        {clip.label}
                      </button>
                    );
                  })}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-cyan-300 pointer-events-none"
                  style={{ left: `${(playheadSec / totalDuration) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {selectedClip && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-slate-300 font-medium">Selected: {selectedClip.label}</span>
              <label className="inline-flex items-center gap-1.5 text-slate-400">
                <span>Transition</span>
                <select
                  value={selectedClip.transition}
                  onChange={(e) =>
                    setClips((prev) =>
                      prev.map((c) =>
                        c.id === selectedClip.id
                          ? { ...c, transition: e.target.value as TimelineClip['transition'] }
                          : c
                      )
                    )
                  }
                  className="rounded bg-[#070B19] border border-slate-700 px-2 py-1 text-slate-200"
                >
                  <option value="Cut">Hard Cut</option>
                  <option value="J-Cut">J-Cut (Audio leads)</option>
                  <option value="L-Cut">L-Cut (Audio trails)</option>
                  <option value="Crossfade">Crossfade</option>
                </select>
              </label>
              <label className="inline-flex items-center gap-1.5 text-slate-400">
                <span>Length (s)</span>
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={selectedClip.durationSec}
                  onChange={(e) =>
                    setClips((prev) =>
                      prev.map((c) =>
                        c.id === selectedClip.id
                          ? { ...c, durationSec: Math.max(2, Number(e.target.value) || 2) }
                          : c
                      )
                    )
                  }
                  className="w-16 rounded bg-[#070B19] border border-slate-700 px-2 py-1 text-slate-200 font-mono"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleDeleteSelected}
              className="text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove clip
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
