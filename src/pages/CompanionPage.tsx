import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Languages,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BULBUL_SPEAKERS,
  INDIAN_LANGUAGES,
  LEARNING_STAGES,
  SKILL_CATALOG,
  STAGE_LABELS,
} from '../data/catalog';
import {
  askSarvamTutor,
  evaluateAnswerWithPrism,
  fetchSarvamHealth,
  synthesizeWithBulbul,
  transcribeWithSaaras,
  translateWithMayura,
  type PrismEvaluationResult,
} from '../services/api';
import type {
  LanguageCode,
  LearnerProfile,
  LearningCycleStage,
  SarvamHealth,
  TutorActionId,
  TutorHandoffContext,
} from '../types/skillverse';

import type { SimulationRunRecord } from '../simulation/types';

interface CompanionPageProps {
  profile: LearnerProfile | null;
  handoff?: TutorHandoffContext | null;
  simulationRuns?: SimulationRunRecord[];
  onLogTutorUse: (summary: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  translated?: string;
}

type TutorPhase =
  | 'idle'
  | 'recording'
  | 'processing-audio'
  | 'generating'
  | 'speaking'
  | 'paused'
  | 'finished'
  | 'error';

const PHASE_LABELS: Record<TutorPhase, string> = {
  idle: 'Idle',
  recording: 'Recording microphone',
  'processing-audio': 'Processing speech (Saaras)',
  generating: 'Generating response',
  speaking: 'Speaking (Bulbul)',
  paused: 'Playback paused',
  finished: 'Playback finished',
  error: 'Error occurred',
};

const STT_MODES = [
  { id: 'transcribe', label: 'Transcribe' },
  { id: 'codemix', label: 'Code-mix' },
  { id: 'translate', label: 'To English' },
  { id: 'verbatim', label: 'Verbatim' },
  { id: 'translit', label: 'Romanize' },
] as const;

const TUTOR_ACTIONS: Array<{
  id: TutorActionId;
  label: string;
  buildPrompt: (skill: string, stage: string, draft: string) => string;
}> = [
  {
    id: 'teach_me',
    label: 'Teach me',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() || `Teach me the core concept of "${skill}" (${stage} stage) with intuition, principle, and lab relevance.`,
  },
  {
    id: 'guide_experiment',
    label: 'Guide my experiment',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() || `Guide my next practical step in "${skill}" (${stage} stage) based only on the active parameters provided.`,
  },
  {
    id: 'diagnose_mistake',
    label: 'Diagnose my mistake',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() || `Diagnose any fault or mistake in "${skill}" (${stage} stage) using only the recorded readings and attempts.`,
  },
  {
    id: 'give_hint',
    label: 'Give me a hint',
    buildPrompt: (skill, stage) =>
      `Give me one hint for "${skill}" (${stage} stage) without revealing the final answer.`,
  },
  {
    id: 'test_understanding',
    label: 'Test my understanding',
    buildPrompt: (skill, stage) =>
      `Test my understanding of "${skill}" (${stage} stage) with one realistic engineering question and wait for my answer.`,
  },
  {
    id: 'explain_step',
    label: 'Explain this step',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() || `Explain the current step in "${skill}" (${stage} stage) and why it matters.`,
  },
  {
    id: 'why_happened',
    label: 'Why did this happen?',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() || `Explain the cause-and-effect behind what is happening in "${skill}" (${stage} stage).`,
  },
  {
    id: 'show_example',
    label: 'Show me an example',
    buildPrompt: (skill, stage) =>
      `Show one concise worked practical example for "${skill}" (${stage} stage).`,
  },
  {
    id: 'evaluate_answer',
    label: 'Evaluate my answer',
    buildPrompt: (skill, stage, draft) =>
      draft.trim()
        ? `Evaluate my answer on "${skill}" (${stage} stage): ${draft.trim()}`
        : `Ask me to explain one key step of "${skill}" (${stage} stage) so you can evaluate my understanding.`,
  },
];

function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const CompanionPage: React.FC<CompanionPageProps> = ({
  profile,
  handoff,
  simulationRuns,
  onLogTutorUse,
}) => {
  const [health, setHealth] = useState<SarvamHealth | null>(null);
  const [languageCode, setLanguageCode] = useState<LanguageCode>(profile?.languageCode || 'en-IN');
  const [speaker, setSpeaker] = useState(BULBUL_SPEAKERS[0].id);
  const [sttMode, setSttMode] = useState<(typeof STT_MODES)[number]['id']>('transcribe');
  const [selectedSkillId, setSelectedSkillId] = useState(handoff?.skillId || SKILL_CATALOG[0].id);
  const [selectedStage, setSelectedStage] = useState<LearningCycleStage>(handoff?.stage || 'LEARN');
  const [contextNote, setContextNote] = useState(handoff?.note || '');
  const [activeSimContext, setActiveSimContext] = useState(handoff?.simulationContext ?? null);
  const [input, setInput] = useState('');
  const [pendingTranscriptConfirm, setPendingTranscriptConfirm] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tutorPhase, setTutorPhase] = useState<TutorPhase>('idle');
  const [loadingChat, setLoadingChat] = useState(false);
  const [loadingStt, setLoadingStt] = useState(false);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [loadingTransId, setLoadingTransId] = useState<string | null>(null);
  const [loadingPrism, setLoadingPrism] = useState(false);
  const [prismResult, setPrismResult] = useState<PrismEvaluationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Audio playback console state (single active HTMLAudioElement — zero overlap)
  const [activeAudioMsgId, setActiveAudioMsgId] = useState<string | null>(null);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [activeAudioMeta, setActiveAudioMeta] = useState<{ language: string; voice: string } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  // Stop active playback & microphone safely on unmount
  const stopAudioCompletely = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setAudioCurrentTime(0);
    setTutorPhase((prev) => (prev === 'speaking' || prev === 'paused' ? 'idle' : prev));
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  useEffect(() => {
    if (handoff?.skillId) setSelectedSkillId(handoff.skillId);
    if (handoff?.stage) setSelectedStage(handoff.stage);
    if (handoff?.note !== undefined) setContextNote(handoff.note);
    if (handoff?.simulationContext !== undefined) {
      setActiveSimContext(handoff.simulationContext ?? null);
    }
  }, [handoff]);

  useEffect(() => {
    fetchSarvamHealth()
      .then(setHealth)
      .catch(() =>
        setHealth({
          status: 'unreachable',
          sarvamConfigured: false,
          mayuraEnabled: false,
          services: {
            chat: 'unavailable',
            stt: 'unavailable',
            tts: 'unavailable',
            translate: 'unavailable',
            prism: 'unavailable',
          },
        })
      );
  }, []);

  const selectedSkill = SKILL_CATALOG.find((s) => s.id === selectedSkillId) || SKILL_CATALOG[0];

  const handleSend = async (promptText?: string, tutorAction?: TutorActionId) => {
    const prompt = (promptText ?? input).trim();
    if (!prompt || loadingChat) return;

    setErrorMsg(null);
    setPendingTranscriptConfirm(false);
    setPrismResult(null);
    const userMsg: ChatMessage = { id: `${Date.now()}-u`, role: 'user', content: prompt };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setLoadingChat(true);
    setTutorPhase('generating');

    try {
      const langObj = INDIAN_LANGUAGES.find((l) => l.code === languageCode);
      const mergedProfile: LearnerProfile | null = profile
        ? {
            ...profile,
            languageCode,
            languageLabel: langObj?.label || profile.languageLabel,
          }
        : null;

      const recentAttempts = (simulationRuns || [])
        .slice(0, 4)
        .map((r) => `${r.labId.toUpperCase()} "${r.challengeTitle}" (${r.score}%, ${r.status})`);

      const data = await askSarvamTutor({
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        profile: mergedProfile,
        context: contextNote,
        skillTitle: activeSimContext
          ? `${activeSimContext.labName} — ${activeSimContext.challengeTitle}`
          : `${selectedSkill.title} (${selectedSkill.subField})`,
        stage: activeSimContext ? activeSimContext.stage : STAGE_LABELS[selectedStage],
        tutorAction,
        simulationContext: activeSimContext
          ? {
              ...activeSimContext,
              previousAttempts: recentAttempts,
            }
          : recentAttempts.length > 0
            ? {
                labName: selectedSkill.subField,
                challengeTitle: selectedSkill.title,
                stage: STAGE_LABELS[selectedStage],
                previousAttempts: recentAttempts,
              }
            : null,
      });

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-a`, role: 'assistant', content: data.reply },
      ]);
      setTutorPhase('idle');
      onLogTutorUse(
        `Sarvam tutor (${activeSimContext ? activeSimContext.labName : selectedSkill.title})`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Sarvam 105B backend.');
      setTutorPhase('error');
    } finally {
      setLoadingChat(false);
    }
  };

  const handlePrismEvaluate = async () => {
    const answerText = input.trim();
    if (!answerText || loadingPrism) return;
    setErrorMsg(null);
    setLoadingPrism(true);
    try {
      const topic = activeSimContext
        ? `${activeSimContext.labName}: ${activeSimContext.challengeTitle}`
        : selectedSkill.title;
      const res = await evaluateAnswerWithPrism({
        topic,
        stage: activeSimContext ? activeSimContext.stage : STAGE_LABELS[selectedStage],
        answer: answerText,
      });
      setPrismResult(res);
      onLogTutorUse(`Sarvam Prism rubric check (${topic})`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sarvam Prism structured evaluation failed.');
    } finally {
      setLoadingPrism(false);
    }
  };

  const handleAudioTranscribe = async (blob: Blob, filename: string) => {
    setLoadingStt(true);
    setTutorPhase('processing-audio');
    setErrorMsg(null);
    try {
      const data = await transcribeWithSaaras({
        audioBlob: blob,
        filename,
        languageCode,
        mode: sttMode,
      });
      if (!data.transcript.trim()) {
        setErrorMsg('Saaras v4 did not detect spoken words in that recording.');
        setTutorPhase('error');
        return;
      }
      setInput(data.transcript);
      setPendingTranscriptConfirm(true);
      setTutorPhase('idle');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Saaras v4 transcription failed.');
      setTutorPhase('error');
    } finally {
      setLoadingStt(false);
    }
  };

  const startRecording = async () => {
    stopAudioCompletely();
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Live microphone recording is unsupported in this browser. Upload an audio file or type instead.');
      setTutorPhase('error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        void handleAudioTranscribe(blob, 'microphone-question.webm');
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setTutorPhase('recording');
    } catch {
      setErrorMsg('Microphone permission denied or unavailable. Use text input or upload audio.');
      setTutorPhase('error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void handleAudioTranscribe(file, file.name);
    e.target.value = '';
  };

  const playSource = async (msgId: string, src: string, langLabel: string, voiceLabel: string) => {
    const audio = audioRef.current;
    if (!audio) return;
    // Guarantee zero overlapping audio sessions
    audio.pause();
    audio.currentTime = 0;
    audio.src = src;
    audio.playbackRate = playbackRate;
    audio.volume = muted ? 0 : volume;
    setActiveAudioMsgId(msgId);
    setActiveAudioMeta({ language: langLabel, voice: voiceLabel });
    setAudioCurrentTime(0);
    await audio.play();
    setTutorPhase('speaking');
  };

  const handleSpeak = async (msgId: string, text: string) => {
    setErrorMsg(null);
    const cacheKey = `${msgId}|${languageCode}|${speaker}|${text.slice(0, 40)}`;
    const langLabel = INDIAN_LANGUAGES.find((l) => l.code === languageCode)?.label || languageCode;
    const voiceLabel = BULBUL_SPEAKERS.find((s) => s.id === speaker)?.label.split('—')[0].trim() || speaker;

    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) {
      try {
        await playSource(msgId, cached, langLabel, voiceLabel);
      } catch {
        setErrorMsg('Audio playback could not start in this browser.');
        setTutorPhase('error');
      }
      return;
    }

    setLoadingTtsId(msgId);
    setTutorPhase('generating');
    try {
      const data = await synthesizeWithBulbul({
        text,
        language_code: languageCode,
        speaker,
      });
      const src = `data:${data.mimeType};base64,${data.audioBase64}`;
      audioCacheRef.current.set(cacheKey, src);
      await playSource(msgId, src, langLabel, voiceLabel);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bulbul v4 Flash speech synthesis failed.');
      setTutorPhase('error');
    } finally {
      setLoadingTtsId(null);
    }
  };

  const handlePauseAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setTutorPhase('paused');
  };

  const handleResumeAudio = async () => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    try {
      await audio.play();
      setTutorPhase('speaking');
    } catch {
      setTutorPhase('error');
    }
  };

  const handleReplayAudio = async () => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    audio.currentTime = 0;
    setAudioCurrentTime(0);
    try {
      await audio.play();
      setTutorPhase('speaking');
    } catch {
      setTutorPhase('error');
    }
  };

  const handleSeekAudio = (val: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(val)) return;
    audio.currentTime = val;
    setAudioCurrentTime(val);
  };

  const handleTranslate = async (msgId: string, text: string) => {
    setLoadingTransId(msgId);
    setErrorMsg(null);
    try {
      const data = await translateWithMayura({
        text,
        target_language_code: languageCode,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, translated: data.translated_text } : m))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mayura v1 translation failed.');
    } finally {
      setLoadingTransId(null);
    }
  };

  const isRecording = tutorPhase === 'recording';
  const latestAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');

  const phaseBadgeColor =
    tutorPhase === 'speaking'
      ? 'text-emerald-300'
      : tutorPhase === 'recording'
        ? 'text-rose-300'
        : tutorPhase === 'paused'
          ? 'text-amber-300'
          : tutorPhase === 'error'
            ? 'text-rose-400'
            : tutorPhase === 'generating' || tutorPhase === 'processing-audio'
              ? 'text-cyan-300'
              : 'text-slate-400';

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <audio
        ref={audioRef}
        className="hidden"
        onTimeUpdate={(e) => setAudioCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
        onEnded={() => setTutorPhase('finished')}
        onError={() => {
          setTutorPhase('error');
          setErrorMsg('Audio playback encountered an error.');
        }}
      />

      <section className="space-y-4 border-b border-slate-800/80 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold text-white tracking-tight">AI Learning Companion</h1>
            <p className="text-xs text-slate-400">
              Powered by Sarvam AI: sarvam-105b-conversations · saaras:v4 · bulbul:v4-flash ·
              mayura:v1 · sarvam-prism
              <span className="mx-2 text-slate-600">·</span>
              <span className={`font-semibold ${phaseBadgeColor}`}>
                Status: {PHASE_LABELS[tutorPhase]}
              </span>
            </p>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                stopAudioCompletely();
                setActiveAudioMsgId(null);
                setMessages([]);
                setPrismResult(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear chat
            </button>
          )}
        </div>

        {health && !health.sarvamConfigured && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              <strong>Sarvam AI gateway unavailable:</strong> Server secret{' '}
              <code className="font-mono">SARVAM_API_KEY</code> is not configured. No simulated
              replies are returned.
            </span>
          </div>
        )}

        {/* Controls */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <label className="space-y-1.5 lg:col-span-2">
            <span className="text-slate-400">Selected skill module</span>
            <select
              value={selectedSkillId}
              onChange={(e) => setSelectedSkillId(e.target.value)}
              className="w-full rounded-lg bg-[#0C1224] border border-slate-800 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {SKILL_CATALOG.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">Learning stage</span>
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value as LearningCycleStage)}
              className="w-full rounded-lg bg-[#0C1224] border border-slate-800 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {LEARNING_STAGES.map((st) => (
                <option key={st} value={st}>
                  {STAGE_LABELS[st]}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">Language</span>
            <select
              value={languageCode}
              onChange={(e) => setLanguageCode(e.target.value as LanguageCode)}
              className="w-full rounded-lg bg-[#0C1224] border border-slate-800 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {INDIAN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-400">Bulbul voice</span>
            <select
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              className="w-full rounded-lg bg-[#0C1224] border border-slate-800 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {BULBUL_SPEAKERS.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.label.split('—')[0].trim()}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Dedicated Audio Playback Console */}
        <div className="rounded-xl border border-slate-800 bg-[#0C1224] p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {tutorPhase === 'speaking' ? (
                <button
                  type="button"
                  onClick={handlePauseAudio}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" /> Pause
                </button>
              ) : tutorPhase === 'paused' ? (
                <button
                  type="button"
                  onClick={() => void handleResumeAudio()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Resume
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!latestAssistantMsg || Boolean(loadingTtsId)}
                  onClick={() => {
                    if (latestAssistantMsg) {
                      void handleSpeak(
                        latestAssistantMsg.id,
                        latestAssistantMsg.translated || latestAssistantMsg.content
                      );
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />{' '}
                  {loadingTtsId ? 'Synthesizing...' : 'Listen to latest reply'}
                </button>
              )}

              <button
                type="button"
                disabled={!activeAudioMsgId}
                onClick={stopAudioCompletely}
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-rose-400/60 disabled:opacity-40 text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3" /> Stop
              </button>

              <button
                type="button"
                disabled={!activeAudioMsgId}
                onClick={() => void handleReplayAudio()}
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 disabled:opacity-40 text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Replay
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px]">
              <span className="text-slate-400">
                {activeAudioMeta
                  ? `${activeAudioMeta.language} · ${activeAudioMeta.voice}`
                  : `${INDIAN_LANGUAGES.find((l) => l.code === languageCode)?.label || languageCode}`}
              </span>

              <label className="inline-flex items-center gap-1.5 text-slate-400">
                <span>Speed</span>
                <select
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  className="rounded bg-[#070B19] border border-slate-700 px-1.5 py-0.5 text-slate-200 font-mono"
                >
                  {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                    <option key={r} value={r}>
                      {r}×
                    </option>
                  ))}
                </select>
              </label>

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Toggle mute"
                >
                  {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  className="w-16 accent-cyan-400"
                  aria-label="Volume"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 font-mono tabular-nums text-[11px] text-slate-400">
            <span className="w-9">{formatAudioTime(audioCurrentTime)}</span>
            <input
              type="range"
              min={0}
              max={audioDuration || 1}
              step={0.1}
              disabled={!activeAudioMsgId || audioDuration <= 0}
              value={Math.min(audioCurrentTime, audioDuration || 1)}
              onChange={(e) => handleSeekAudio(Number(e.target.value))}
              className="flex-1 accent-cyan-400 disabled:opacity-30"
              aria-label="Playback progress"
            />
            <span className="w-9 text-right">{formatAudioTime(audioDuration)}</span>
          </div>
        </div>

        {/* Live Simulation Snapshot Banner */}
        {activeSimContext && (
          <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-cyan-200 font-semibold">
                  Connected lab: {activeSimContext.labName} · {activeSimContext.challengeTitle}
                </p>
                <p className="text-slate-300 font-mono text-[11px]">{activeSimContext.resultsSummary}</p>
                {activeSimContext.errorsDetected.length > 0 && (
                  <p className="text-amber-200 text-[11px]">
                    Active faults: {activeSimContext.errorsDetected.join(' · ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveSimContext(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Disconnect
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-cyan-500/20">
              {(activeSimContext.labId === 'drawing'
                ? [
                    { label: 'Give constructive feedback on my approach', action: 'creative_critique' as TutorActionId },
                    { label: 'Suggest shading or proportion improvements', action: 'explain_step' as TutorActionId },
                    { label: 'Give me a hint without spoiling it', action: 'give_hint' as TutorActionId },
                  ]
                : [
                    { label: 'Why did this happen?', action: 'why_happened' as TutorActionId },
                    { label: 'Explain my current measurements', action: 'explain_measurements' as TutorActionId },
                    { label: 'Give me a hint', action: 'give_hint' as TutorActionId },
                    { label: 'Evaluate my practical performance', action: 'evaluate_performance' as TutorActionId },
                  ]
              ).map((q) => (
                <button
                  key={q.label}
                  type="button"
                  disabled={loadingChat}
                  onClick={() => void handleSend(q.label, q.action)}
                  className="px-2.5 py-1.5 rounded-md border border-cyan-400/40 bg-[#070B19] hover:border-cyan-300 text-cyan-100 cursor-pointer disabled:opacity-50"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Contextual Actions */}
        <div className="flex flex-wrap gap-2">
          {TUTOR_ACTIONS.map((act) => (
            <button
              key={act.id}
              type="button"
              disabled={loadingChat}
              onClick={() => {
                const built = act.buildPrompt(selectedSkill.title, STAGE_LABELS[selectedStage], input);
                if (act.id === 'evaluate_answer' && input.trim()) setInput('');
                void handleSend(built, act.id);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#0C1224] hover:border-cyan-400/60 text-xs text-slate-200 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {act.label}
            </button>
          ))}
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Structured Sarvam Prism Evaluation Output */}
      {prismResult && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-emerald-200">
            <CheckCircle2 className="w-4 h-4" /> Structured Evaluation (Sarvam Prism)
          </div>
          <div className="grid sm:grid-cols-3 gap-3 font-mono tabular-nums">
            <div className="rounded bg-[#070B19]/70 border border-slate-800 p-2.5">
              <p className="font-sans text-[11px] text-slate-400">Technically sound</p>
              <p className="text-white font-semibold">
                {prismResult.answers.is_technically_sound?.noul !== undefined
                  ? `${Math.round(prismResult.answers.is_technically_sound.noul * 100)}% confidence`
                  : '—'}
              </p>
            </div>
            <div className="rounded bg-[#070B19]/70 border border-slate-800 p-2.5">
              <p className="font-sans text-[11px] text-slate-400">Understanding level</p>
              <p className="text-cyan-300 font-semibold">
                {prismResult.answers.depth_level?.score ?? '—'}
              </p>
            </div>
            <div className="rounded bg-[#070B19]/70 border border-slate-800 p-2.5">
              <p className="font-sans text-[11px] text-slate-400">Recommended next step</p>
              <p className="text-emerald-300 font-semibold">
                {prismResult.answers.next_step?.choice?.replace(/_/g, ' ') ?? '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Conversation */}
      <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 flex flex-col justify-between min-h-[340px] space-y-5">
        <div className="space-y-5 max-h-[420px] overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
              <p className="text-slate-200 font-medium">
                Ready for {activeSimContext ? activeSimContext.labName : selectedSkill.title}
              </p>
              <p className="text-xs">
                Use the contextual prompts above, record voice input in your preferred Indian
                language, or type an explanation to evaluate with Sarvam 105B and Sarvam Prism.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`space-y-2 pb-5 border-b border-slate-800/70 last:border-0 ${
                  msg.role === 'user' ? 'pl-6 sm:pl-14' : 'pr-4 sm:pr-10'
                }`}
              >
                <p className="text-[11px] font-medium text-slate-400">
                  {msg.role === 'user' ? profile?.name || 'You' : 'Skillverse Tutor · Sarvam 105B'}
                </p>
                <p className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                  {msg.content}
                </p>

                {msg.translated && (
                  <div className="mt-2 pt-2 border-t border-slate-800/60 space-y-1">
                    <p className="text-[11px] text-cyan-300 font-medium">
                      Mayura translation ({languageCode})
                    </p>
                    <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {msg.translated}
                    </p>
                  </div>
                )}

                {msg.role === 'assistant' && (
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSpeak(msg.id, msg.translated || msg.content)}
                      disabled={loadingTtsId === msg.id}
                      className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      {loadingTtsId === msg.id
                        ? 'Synthesizing...'
                        : activeAudioMsgId === msg.id && tutorPhase === 'speaking'
                          ? 'Playing...'
                          : 'Listen (Bulbul)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleTranslate(msg.id, msg.content)}
                      disabled={loadingTransId === msg.id}
                      className="text-xs font-medium text-violet-300 hover:text-violet-200 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      {loadingTransId === msg.id ? 'Translating...' : `Translate (${languageCode})`}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}

          {loadingChat && <p className="text-xs text-cyan-300">Generating response with Sarvam 105B...</p>}
        </div>

        {/* Voice + Text Composer */}
        <div className="pt-4 border-t border-slate-800 space-y-2.5">
          {pendingTranscriptConfirm && (
            <p className="text-[11px] text-emerald-300">
              Recognized by Saaras v4 — review or edit the text below, then click Send.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <label className="inline-flex items-center gap-2">
              <span>Saaras mode:</span>
              <select
                value={sttMode}
                onChange={(e) => setSttMode(e.target.value as typeof sttMode)}
                className="rounded bg-[#070B19] border border-slate-700 px-2 py-1 text-slate-200"
              >
                {STT_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <input
              type="text"
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              placeholder="Optional note (e.g. testing 71 °C annealing)"
              className="rounded bg-[#070B19] border border-slate-800 px-2.5 py-1 text-slate-200 placeholder:text-slate-600 w-full sm:w-72"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex items-center gap-2 shrink-0">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  disabled={loadingStt}
                  className="px-3.5 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 bg-[#070B19] text-xs font-medium text-cyan-300 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Mic className="w-4 h-4" />
                  {loadingStt ? 'Transcribing...' : 'Start Rec'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-3.5 py-2.5 rounded-lg border border-rose-400 bg-rose-500/20 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" /> Stop Rec
                </button>
              )}

              <label className="px-3 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 bg-[#070B19] text-xs font-medium text-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                <Upload className="w-4 h-4" /> Audio
                <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            <input
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (pendingTranscriptConfirm) setPendingTranscriptConfirm(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Ask a question, explain your reasoning, or speak via Saaras..."
              className="flex-1 rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handlePrismEvaluate()}
                disabled={!input.trim() || loadingPrism}
                title="Structured rubric check via Sarvam Prism"
                className="px-3 py-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 text-emerald-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {loadingPrism ? 'Scoring...' : 'Prism Score'}
              </button>
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={!input.trim() || loadingChat}
                className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Send
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
