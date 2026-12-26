import React, { useEffect, useRef, useState } from 'react';
import {
  Circle,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Highlighter,
  ImagePlus,
  Layers,
  Minus,
  Paintbrush,
  Pause,
  PenTool,
  Pencil,
  Play,
  Redo2,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  Undo2,
} from 'lucide-react';
import { ChallengePanel } from '../../simulation/ChallengePanel';
import { getChallengesForLab } from '../../simulation/challenges';
import type {
  SimulationChallenge,
  SimulationContextSnapshot,
  SimulationRunRecord,
} from '../../simulation/types';
import type { PortfolioProject } from '../../types/skillverse';

interface CreativeStudioProps {
  savedDrawings: PortfolioProject[];
  initialArtworkUrl?: string | null;
  initialChallengeId?: string;
  onSaveArtwork?: (payload: {
    title: string;
    challengeName: string;
    dataUrl: string;
    runRecord?: Omit<SimulationRunRecord, 'id' | 'timestamp'>;
  }) => void;
  onDeleteArtwork?: (id: string) => void;
  onAskTutorWithContext?: (snapshot: SimulationContextSnapshot) => void;
}

type ToolId = 'pencil' | 'ink' | 'marker' | 'highlighter' | 'eraser' | 'line' | 'rect' | 'circle' | 'isobox';
type GuideId = 'shapes' | 'isometric' | 'perspective' | 'shading' | 'twopoint' | 'grid' | 'none';
type LayerId = 0 | 1 | 2;

interface LayerState {
  id: LayerId;
  name: string;
  visible: boolean;
  opacity: number;
}

const STUDIO_CHALLENGES = getChallengesForLab('drawing');
const CANVAS_W = 960;
const CANVAS_H = 480;
const CANVAS_BG = '#090F22';
const SWATCHES = ['#38BDF8', '#A78BFA', '#34D399', '#FB7185', '#FBBF24', '#F8FAFC', '#94A3B8', '#1E293B'];

function challengeToGuide(id: string): GuideId {
  if (id === 'draw-shapes') return 'shapes';
  if (id === 'draw-isometric') return 'isometric';
  if (id === 'draw-perspective') return 'perspective';
  if (id === 'draw-shading') return 'shading';
  if (id === 'draw-object-sketch') return 'twopoint';
  return 'none';
}

export const CreativeStudio: React.FC<CreativeStudioProps> = ({
  savedDrawings,
  initialArtworkUrl,
  initialChallengeId,
  onSaveArtwork,
  onDeleteArtwork,
  onAskTutorWithContext,
}) => {
  const initialChallenge =
    (initialChallengeId && STUDIO_CHALLENGES.find((c) => c.id === initialChallengeId)) ||
    STUDIO_CHALLENGES[1];

  const layerRefs = useRef<Array<HTMLCanvasElement | null>>([null, null, null]);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const undoStackRef = useRef<Array<string[]>>([]);
  const redoStackRef = useRef<Array<string[]>>([]);
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null);

  const [activeChallenge, setActiveChallenge] = useState<SimulationChallenge>(initialChallenge);
  const [layers, setLayers] = useState<LayerState[]>([
    { id: 0, name: 'Under-sketch', visible: true, opacity: 0.7 },
    { id: 1, name: 'Line Art', visible: true, opacity: 1 },
    { id: 2, name: 'Shading & Color', visible: true, opacity: 0.85 },
  ]);
  const [activeLayer, setActiveLayer] = useState<LayerId>(1);
  const [tool, setTool] = useState<ToolId>('ink');
  const [color, setColor] = useState('#38BDF8');
  const [brushSize, setBrushSize] = useState(4);
  const [brushOpacity, setBrushOpacity] = useState(1);
  const [guide, setGuide] = useState<GuideId>(() => challengeToGuide(initialChallenge.id));
  const [guideOpacity, setGuideOpacity] = useState(0.32);
  const [refImageUrl, setRefImageUrl] = useState<string | null>(null);
  const [refOpacity, setRefOpacity] = useState(0.35);
  const [artworkTitle, setArtworkTitle] = useState('');
  const [strokeCount, setStrokeCount] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Optional Timed Creative Challenge (free drawing remains unscored)
  const [timerPresetMin, setTimerPresetMin] = useState<0 | 5 | 10 | 15>(0);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning || timerPresetMin === 0) return;
    const id = window.setInterval(() => {
      setTimerRemainingSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerPresetMin]);

  useEffect(() => {
    if (timerRunning && timerPresetMin > 0 && timerRemainingSec === 0) {
      setTimerRunning(false);
      setStatusMessage(
        `Timed ${timerPresetMin}-minute sketch session complete. Keep refining freely or save your artwork.`
      );
    }
  }, [timerRunning, timerPresetMin, timerRemainingSec]);

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSelectTimerPreset = (minutes: 0 | 5 | 10 | 15) => {
    setTimerPresetMin(minutes);
    setTimerRunning(false);
    setTimerRemainingSec(minutes * 60);
  };

  const captureSnapshot = (): string[] =>
    layerRefs.current.map((c) => (c ? c.toDataURL('image/png') : ''));

  const restoreSnapshot = (snap: string[]) => {
    snap.forEach((url, idx) => {
      const canvas = layerRefs.current[idx];
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      if (!url) return;
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = url;
    });
  };

  const loadDataUrlIntoActiveLayer = (url: string, targetLayer: LayerId = 1) => {
    const canvas = layerRefs.current[targetLayer];
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
      undoStackRef.current = [captureSnapshot()];
      redoStackRef.current = [];
    };
    img.src = url;
  };

  useEffect(() => {
    if (initialArtworkUrl) {
      loadDataUrlIntoActiveLayer(initialArtworkUrl, 1);
    } else {
      undoStackRef.current = [captureSnapshot()];
    }
  }, [initialArtworkUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectChallenge = (challenge: SimulationChallenge) => {
    setActiveChallenge(challenge);
    setGuide(challengeToGuide(challenge.id));
    setElapsedSeconds(0);
    setStatusMessage(`Loaded challenge: ${challenge.title}`);
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const isShapeTool = tool === 'line' || tool === 'rect' || tool === 'circle' || tool === 'isobox';

  const drawShape = (
    ctx: CanvasRenderingContext2D,
    kind: ToolId,
    sx: number,
    sy: number,
    ex: number,
    ey: number
  ) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.globalAlpha = brushOpacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();

    if (kind === 'line') {
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
    } else if (kind === 'rect') {
      ctx.rect(sx, sy, ex - sx, ey - sy);
    } else if (kind === 'circle') {
      const rx = Math.abs(ex - sx) / 2;
      const ry = Math.abs(ey - sy) / 2;
      ctx.ellipse((sx + ex) / 2, (sy + ey) / 2, rx, ry, 0, 0, Math.PI * 2);
    } else if (kind === 'isobox') {
      const cx = (sx + ex) / 2;
      const cy = (sy + ey) / 2;
      const w = Math.max(24, Math.abs(ex - sx) / 2);
      const h = w * 0.55;
      const d = Math.max(24, Math.abs(ey - sy));
      ctx.moveTo(cx, cy - h);
      ctx.lineTo(cx + w, cy);
      ctx.lineTo(cx, cy + h);
      ctx.lineTo(cx - w, cy);
      ctx.closePath();
      ctx.moveTo(cx - w, cy);
      ctx.lineTo(cx - w, cy + d);
      ctx.lineTo(cx, cy + h + d);
      ctx.lineTo(cx + w, cy + d);
      ctx.lineTo(cx + w, cy);
      ctx.moveTo(cx, cy + h);
      ctx.lineTo(cx, cy + h + d);
    }
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = layerRefs.current[activeLayer];
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getPointerPos(e);
    setIsDrawing(true);
    setStatusMessage(null);

    if (isShapeTool) {
      shapeStartRef.current = { x, y };
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = brushSize * 2.2;
      ctx.globalAlpha = 1;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
      if (tool === 'pencil') {
        ctx.lineWidth = Math.max(1, brushSize * 0.7);
        ctx.globalAlpha = brushOpacity * 0.75;
      } else if (tool === 'marker') {
        ctx.lineWidth = brushSize * 2.4;
        ctx.globalAlpha = brushOpacity * 0.35;
      } else if (tool === 'highlighter') {
        ctx.lineWidth = brushSize * 3.5;
        ctx.globalAlpha = 0.22;
      } else {
        ctx.lineWidth = brushSize;
        ctx.globalAlpha = brushOpacity;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const { x, y } = getPointerPos(e);

    if (isShapeTool && shapeStartRef.current) {
      const prev = previewRef.current;
      if (!prev) return;
      const pctx = prev.getContext('2d');
      if (!pctx) return;
      pctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawShape(pctx, tool, shapeStartRef.current.x, shapeStartRef.current.y, x, y);
      return;
    }

    const canvas = layerRefs.current[activeLayer];
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (isShapeTool && shapeStartRef.current) {
      const { x, y } = getPointerPos(e);
      const canvas = layerRefs.current[activeLayer];
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        drawShape(ctx, tool, shapeStartRef.current.x, shapeStartRef.current.y, x, y);
      }
      previewRef.current?.getContext('2d')?.clearRect(0, 0, CANVAS_W, CANVAS_H);
      shapeStartRef.current = null;
    } else {
      const ctx = layerRefs.current[activeLayer]?.getContext('2d');
      ctx?.restore();
    }

    undoStackRef.current = [...undoStackRef.current.slice(-16), captureSnapshot()];
    redoStackRef.current = [];
    setStrokeCount((c) => c + 1);
  };

  const handleUndo = () => {
    if (undoStackRef.current.length <= 1) return;
    const popped = undoStackRef.current.pop()!;
    redoStackRef.current.push(popped);
    restoreSnapshot(undoStackRef.current[undoStackRef.current.length - 1]);
  };

  const handleRedo = () => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current.pop()!;
    undoStackRef.current.push(next);
    restoreSnapshot(next);
  };

  const handleClearLayer = () => {
    const canvas = layerRefs.current[activeLayer];
    canvas?.getContext('2d')?.clearRect(0, 0, CANVAS_W, CANVAS_H);
    undoStackRef.current = [...undoStackRef.current.slice(-16), captureSnapshot()];
    redoStackRef.current = [];
  };

  const exportMergedDataUrl = (): string => {
    const out = document.createElement('canvas');
    out.width = CANVAS_W;
    out.height = CANVAS_H;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    layers.forEach((layer, idx) => {
      if (!layer.visible) return;
      const src = layerRefs.current[idx];
      if (!src) return;
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.drawImage(src, 0, 0);
      ctx.restore();
    });
    return out.toDataURL('image/png');
  };

  const handleSave = () => {
    const dataUrl = exportMergedDataUrl();
    const cleanTitle = artworkTitle.trim() || `${activeChallenge.title} Sketch`;

    onSaveArtwork?.({
      title: cleanTitle,
      challengeName: `${activeChallenge.difficulty} · ${activeChallenge.title}`,
      dataUrl,
      runRecord: {
        labId: 'drawing',
        challengeId: activeChallenge.id,
        challengeTitle: activeChallenge.title,
        difficulty: activeChallenge.difficulty,
        status: 'Completed',
        passed: true,
        score: 100,
        errorsCount: 0,
        timeSpentSeconds: elapsedSeconds,
        metricsSummary: `${strokeCount} strokes · ${layers.filter((l) => l.visible).length} visible layers`,
        summary: `Creative sketch saved: ${cleanTitle}`,
      },
    });

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.click();

    setArtworkTitle('');
    setStatusMessage(`Saved "${cleanTitle}" to your Creative Gallery & downloaded PNG.`);
  };

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setRefImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAskTutor = () => {
    if (!onAskTutorWithContext) return;
    onAskTutorWithContext({
      labId: 'drawing',
      labName: 'Creative Digital Studio',
      challengeTitle: activeChallenge.title,
      stage: 'Layered Sketching & Critique',
      parametersSummary: `Active guide: ${guide} | Brush: ${tool} (${brushSize}px, ${Math.round(brushOpacity * 100)}% opacity) | Layers visible: ${layers.filter((l) => l.visible).map((l) => l.name).join(', ')}`,
      componentsSummary: `${strokeCount} drawing actions recorded | Reference image: ${refImageUrl ? 'Loaded' : 'None'}`,
      errorsDetected: [],
      resultsSummary: 'Requesting constructive creative guidance (remember: artistic feedback is subjective and never an objective grade).',
    });
  };

  const TOOL_BUTTONS: Array<{ id: ToolId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'pencil', label: 'Pencil', icon: Pencil },
    { id: 'ink', label: 'Ink Pen', icon: PenTool },
    { id: 'marker', label: 'Marker', icon: Paintbrush },
    { id: 'highlighter', label: 'Highlight', icon: Highlighter },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
    { id: 'line', label: 'Line', icon: Minus },
    { id: 'rect', label: 'Rect', icon: Square },
    { id: 'circle', label: 'Ellipse', icon: Circle },
    { id: 'isobox', label: 'Iso Box', icon: Layers },
  ];

  return (
    <div className="space-y-5">
      <ChallengePanel
        challenges={STUDIO_CHALLENGES}
        activeChallenge={activeChallenge}
        onSelectChallenge={handleSelectChallenge}
        elapsedSeconds={elapsedSeconds}
        evaluation={null}
        onAskTutor={onAskTutorWithContext ? handleAskTutor : undefined}
        askTutorLabel="Get constructive Sarvam feedback"
      />

      {/* Optional Timed Creative Challenge Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0C1224] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Timer className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="font-semibold text-white">Timed Sketch Challenge</span>
          <span className="text-slate-400">
            Optional focus sprint — free drawing stays unscored.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 rounded-lg border border-slate-800 bg-[#070B19]">
            {([0, 5, 10, 15] as const).map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => handleSelectTimerPreset(min)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  timerPresetMin === min
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {min === 0 ? 'Off' : `${min} min`}
              </button>
            ))}
          </div>

          {timerPresetMin > 0 && (
            <>
              <span
                className={`font-mono tabular-nums px-2.5 py-1 rounded-md border text-xs font-semibold ${
                  timerRemainingSec === 0
                    ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-300'
                    : timerRunning
                      ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-200'
                      : 'border-slate-700 bg-[#070B19] text-slate-200'
                }`}
              >
                {formatCountdown(timerRemainingSec)}
              </span>

              <button
                type="button"
                onClick={() => {
                  if (timerRemainingSec === 0) {
                    setTimerRemainingSec(timerPresetMin * 60);
                  }
                  setTimerRunning((r) => !r);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-emerald-400/60 text-[11px] font-medium text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerRunning ? 'Pause' : timerRemainingSec === 0 ? 'Restart' : 'Start'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerRemainingSec(timerPresetMin * 60);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-[11px] text-slate-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {TOOL_BUTTONS.map((btn) => {
              const Icon = btn.icon;
              const active = tool === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setTool(btn.id)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                    active
                      ? 'border-cyan-400 bg-slate-800 text-white'
                      : 'border-slate-800 bg-[#070B19] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" /> Redo
            </button>
            <button
              type="button"
              onClick={handleClearLayer}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Layer
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => {
                  setColor(swatch);
                  if (tool === 'eraser') setTool('ink');
                }}
                style={{ backgroundColor: swatch }}
                className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                  color === swatch && tool !== 'eraser' ? 'border-white scale-110' : 'border-slate-900'
                }`}
                aria-label={`Color ${swatch}`}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                if (tool === 'eraser') setTool('ink');
              }}
              className="w-6 h-6 bg-transparent border-0 cursor-pointer"
              aria-label="Custom color"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[11px] text-slate-300">
            <label className="inline-flex items-center gap-2">
              <span>Size {brushSize}px</span>
              <input type="range" min={1} max={32} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-20 accent-cyan-400" />
            </label>
            <label className="inline-flex items-center gap-2">
              <span>Opacity {Math.round(brushOpacity * 100)}%</span>
              <input type="range" min={0.1} max={1} step={0.05} value={brushOpacity} onChange={(e) => setBrushOpacity(Number(e.target.value))} className="w-20 accent-emerald-400" />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>Guide:</span>
              <select
                value={guide}
                onChange={(e) => setGuide(e.target.value as GuideId)}
                className="rounded bg-[#070B19] border border-slate-700 px-2 py-1 text-slate-200 font-sans"
              >
                <option value="shapes">Basic Shapes</option>
                <option value="isometric">Isometric</option>
                <option value="perspective">One-Point</option>
                <option value="shading">Shading Sphere</option>
                <option value="twopoint">Two-Point</option>
                <option value="grid">Grid</option>
                <option value="none">Off</option>
              </select>
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-800/80">
          <input
            type="text"
            value={artworkTitle}
            onChange={(e) => setArtworkTitle(e.target.value)}
            placeholder="Name your sketch before saving..."
            className="flex-1 rounded-lg bg-[#070B19] border border-slate-700 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
          <label className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#070B19] hover:border-slate-500 text-xs text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap">
            <ImagePlus className="w-3.5 h-3.5" /> Reference
            <input type="file" accept="image/*" onChange={handleReferenceUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Save to Gallery
          </button>
        </div>
      </div>

      {statusMessage && <p className="text-xs text-emerald-300">{statusMessage}</p>}

      {/* Canvas + Layers Sidebar */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-9 relative rounded-xl border border-slate-800 overflow-hidden bg-[#090F22]">
          {refImageUrl && (
            <img
              src={refImageUrl}
              alt="Uploaded reference"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{ opacity: refOpacity }}
            />
          )}

          {layers.map((layer, idx) => (
            <canvas
              key={layer.id}
              ref={(el) => {
                layerRefs.current[idx] = el;
              }}
              width={CANVAS_W}
              height={CANVAS_H}
              className={`${idx === 0 ? 'relative' : 'absolute inset-0'} w-full h-auto block pointer-events-none`}
              style={{ opacity: layer.visible ? layer.opacity : 0 }}
            />
          ))}

          {/* Interactive Top Preview / Input Canvas */}
          <canvas
            ref={previewRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
          />

          {/* SVG Guide Overlays */}
          {guide !== 'none' && (
            <svg
              viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ opacity: guideOpacity }}
            >
              {guide === 'grid' &&
                Array.from({ length: 15 }, (_, i) => (
                  <React.Fragment key={i}>
                    <line x1={(i + 1) * 60} y1="0" x2={(i + 1) * 60} y2={CANVAS_H} stroke="#64748B" strokeWidth="1" />
                    {i < 8 && (
                      <line x1="0" y1={(i + 1) * 60} x2={CANVAS_W} y2={(i + 1) * 60} stroke="#64748B" strokeWidth="1" />
                    )}
                  </React.Fragment>
                ))}
              {guide === 'shapes' && (
                <>
                  <rect x="140" y="130" width="180" height="180" fill="none" stroke="#38BDF8" strokeDasharray="6 6" strokeWidth="2" />
                  <circle cx="480" cy="220" r="95" fill="none" stroke="#34D399" strokeDasharray="6 6" strokeWidth="2" />
                  <polygon points="730,120 830,310 630,310" fill="none" stroke="#FBBF24" strokeDasharray="6 6" strokeWidth="2" />
                </>
              )}
              {guide === 'isometric' && (
                <>
                  <polygon points="480,84 616,162 480,240 344,162" fill="none" stroke="#38BDF8" strokeDasharray="6 6" strokeWidth="2" />
                  <polygon points="344,162 480,240 480,396 344,318" fill="none" stroke="#38BDF8" strokeDasharray="6 6" strokeWidth="2" />
                  <polygon points="616,162 480,240 480,396 616,318" fill="none" stroke="#38BDF8" strokeDasharray="6 6" strokeWidth="2" />
                </>
              )}
              {guide === 'perspective' && (
                <>
                  <line x1="0" y1="220" x2={CANVAS_W} y2="220" stroke="#A78BFA" strokeDasharray="8 6" strokeWidth="1.5" />
                  <circle cx="480" cy="220" r="5" fill="#A78BFA" />
                  {[80, 260, 700, 880].map((x) => (
                    <line key={x} x1="480" y1="220" x2={x} y2="480" stroke="#A78BFA" strokeDasharray="6 6" strokeWidth="1.2" />
                  ))}
                </>
              )}
              {guide === 'shading' && (
                <>
                  <circle cx="480" cy="230" r="115" fill="none" stroke="#34D399" strokeWidth="2" strokeDasharray="6 5" />
                  <ellipse cx="520" cy="360" rx="130" ry="26" fill="none" stroke="#34D399" strokeWidth="1.5" strokeDasharray="5 5" />
                  <line x1="250" y1="90" x2="365" y2="155" stroke="#FBBF24" strokeWidth="2" />
                  <text x="200" y="84" fill="#FDE68A" fontSize="14" fontFamily="IBM Plex Mono, monospace">Light source</text>
                </>
              )}
              {guide === 'twopoint' && (
                <>
                  <line x1="0" y1="230" x2={CANVAS_W} y2="230" stroke="#FBBF24" strokeDasharray="8 6" strokeWidth="1.5" />
                  <circle cx="90" cy="230" r="5" fill="#FBBF24" />
                  <circle cx="870" cy="230" r="5" fill="#FBBF24" />
                  <line x1="480" y1="120" x2="480" y2="360" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="4 4" />
                  <line x1="90" y1="230" x2="480" y2="120" stroke="#FBBF24" strokeWidth="1" strokeDasharray="5 5" />
                  <line x1="90" y1="230" x2="480" y2="360" stroke="#FBBF24" strokeWidth="1" strokeDasharray="5 5" />
                  <line x1="870" y1="230" x2="480" y2="120" stroke="#FBBF24" strokeWidth="1" strokeDasharray="5 5" />
                  <line x1="870" y1="230" x2="480" y2="360" stroke="#FBBF24" strokeWidth="1" strokeDasharray="5 5" />
                </>
              )}
            </svg>
          )}
        </div>

        {/* Layers & Guide Opacity Panel */}
        <div className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-4 text-xs">
          <div className="flex items-center gap-2 font-semibold text-white">
            <Layers className="w-4 h-4 text-emerald-300" /> Layers
          </div>

          <div className="space-y-2">
            {[...layers].reverse().map((layer) => {
              const active = activeLayer === layer.id;
              return (
                <div
                  key={layer.id}
                  onClick={() => setActiveLayer(layer.id)}
                  className={`rounded-lg border p-2.5 space-y-2 cursor-pointer transition-colors ${
                    active ? 'border-cyan-400 bg-cyan-500/10' : 'border-slate-800 bg-[#070B19]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={active ? 'text-white font-semibold' : 'text-slate-300'}>
                      {layer.name}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLayers((prev) =>
                          prev.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l))
                        );
                      }}
                      className="text-slate-400 hover:text-white cursor-pointer"
                      aria-label={`Toggle ${layer.name} visibility`}
                    >
                      {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={layer.opacity}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      setLayers((prev) =>
                        prev.map((l) =>
                          l.id === layer.id ? { ...l, opacity: Number(e.target.value) } : l
                        )
                      )
                    }
                    className="w-full accent-cyan-400"
                  />
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span className="font-sans">Guide opacity</span>
                <span>{Math.round(guideOpacity * 100)}%</span>
              </div>
              <input type="range" min={0} max={0.8} step={0.05} value={guideOpacity} onChange={(e) => setGuideOpacity(Number(e.target.value))} className="w-full accent-slate-400" />
            </label>

            {refImageUrl && (
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span className="font-sans">Reference opacity</span>
                  <button type="button" onClick={() => setRefImageUrl(null)} className="text-rose-300 hover:underline font-sans cursor-pointer">
                    Remove
                  </button>
                </div>
                <input type="range" min={0.1} max={0.9} step={0.05} value={refOpacity} onChange={(e) => setRefOpacity(Number(e.target.value))} className="w-full accent-amber-400" />
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-800/80">
            Note: Creative feedback from Sarvam AI is constructive subjective guidance—never an
            objective or definitive artistic score.
          </p>
        </div>
      </div>

      {/* Personal Gallery */}
      <section className="space-y-4 border-t border-slate-800/80 pt-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">Your creative gallery</h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums">{savedDrawings.length} saved</span>
        </div>

        {savedDrawings.length === 0 ? (
          <p className="text-xs text-slate-400">
            Save any sketch above to reopen, edit across layers, or showcase it in your portfolio.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedDrawings.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-800 bg-[#0C1224] overflow-hidden flex flex-col">
                {item.imageDataUrl && (
                  <img src={item.imageDataUrl} alt={item.title} className="w-full aspect-[2/1] object-cover bg-[#090F22] border-b border-slate-800" />
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-emerald-300">
                      {item.challengeName || 'Creative Studio'} · {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                    <h3 className="text-sm font-semibold text-white mt-0.5">{item.title}</h3>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/70">
                    <button
                      type="button"
                      onClick={() => {
                        if (item.imageDataUrl) {
                          loadDataUrlIntoActiveLayer(item.imageDataUrl, 1);
                          setArtworkTitle(item.title);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className="text-cyan-300 hover:underline font-medium cursor-pointer"
                    >
                      Reopen on canvas
                    </button>
                    {onDeleteArtwork && (
                      <button type="button" onClick={() => onDeleteArtwork(item.id)} className="text-slate-500 hover:text-rose-400 cursor-pointer">
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
