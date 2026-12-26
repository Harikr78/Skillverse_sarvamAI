import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Edit3,
  Languages,
  MessageSquarePlus,
  Mic,
  PanelLeft,
  Pause,
  Play,
  RotateCcw,
  Search,
  Send,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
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
import { loadConversations, saveConversations } from '../services/storage';
import type {
  LanguageCode,
  LearnerProfile,
  LearningCycleStage,
  SarvamHealth,
  TutorActionId,
  TutorChatMessage,
  TutorConversation,
  TutorHandoffContext,
} from '../types/skillverse';
import type { SimulationRunRecord } from '../simulation/types';

interface CompanionPageProps {
  profile: LearnerProfile | null;
  handoff?: TutorHandoffContext | null;
  simulationRuns?: SimulationRunRecord[];
  onLogTutorUse: (summary: string) => void;
  onExportNote?: (payload: {
    title: string;
    content: string;
    courseId?: string;
    courseTitle?: string;
  }) => void;
  extraCourseOptions?: Array<{ id: string; title: string; subField: string }>;
  onSyncConversations?: (conversations: TutorConversation[]) => void;
}

type TutorPhase =
  | 'idle'
  | 'recording'
  | 'processing-audio'
  | 'generating'
  | 'translating'
  | 'speaking'
  | 'paused'
  | 'finished'
  | 'error';

const PHASE_LABELS: Record<TutorPhase, string> = {
  idle: 'Ready',
  recording: 'Recording microphone',
  'processing-audio': 'Transcribing speech (Saaras)',
  generating: 'Generating response',
  translating: 'Translating audio script (Mayura)',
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

const EIGHT_TEACHING_MODES: Array<{
  id: TutorActionId;
  label: string;
  buildPrompt: (topic: string, stage: string, draft: string) => string;
}> = [
  {
    id: 'explain_concept',
    label: 'Explain a concept',
    buildPrompt: (topic, stage, draft) =>
      draft.trim() || `Explain the core concept of "${topic}" (${stage}) clearly.`,
  },
  {
    id: 'show_example',
    label: 'Give an example',
    buildPrompt: (topic, stage, draft) =>
      draft.trim() || `Give one practical worked example for "${topic}" (${stage}).`,
  },
  {
    id: 'teach_from_beginning',
    label: 'Teach from the beginning',
    buildPrompt: (topic, stage, draft) =>
      draft.trim() || `Teach me "${topic}" (${stage}) from zero with simple analogies.`,
  },
  {
    id: 'give_hint',
    label: 'Give me a hint',
    buildPrompt: (topic, stage) =>
      `Give me one hint for "${topic}" (${stage}) without giving away the answer.`,
  },
  {
    id: 'test_knowledge',
    label: 'Test my knowledge',
    buildPrompt: (topic, stage) =>
      `Ask me one practical question to test my understanding of "${topic}" (${stage}). Do not reveal the answer yet.`,
  },
  {
    id: 'explain_mistake',
    label: 'Explain my mistake',
    buildPrompt: (topic, stage, draft) =>
      draft.trim() || `Help me understand the likely mistake in "${topic}" (${stage}).`,
  },
  {
    id: 'advanced_explanation',
    label: 'Advanced explanation',
    buildPrompt: (topic, stage, draft) =>
      draft.trim() || `Give an advanced explanation of "${topic}" (${stage}), including trade-offs and edge cases.`,
  },
  {
    id: 'real_world_applications',
    label: 'Real-world applications',
    buildPrompt: (topic, stage) =>
      `Connect "${topic}" (${stage}) to real-world engineering, creative, or freelance applications.`,
  },
];

function langLabelFor(code: LanguageCode): string {
  return INDIAN_LANGUAGES.find((l) => l.code === code)?.label || code;
}

function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function createEmptyConversation(params: {
  courseId: string;
  courseTitle: string;
  lessonTitle?: string;
  stage: string;
  textLanguageCode: LanguageCode;
  audioLanguageCode: LanguageCode;
}): TutorConversation {
  const now = new Date().toISOString();
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: params.courseTitle || 'New learning chat',
    courseId: params.courseId,
    courseTitle: params.courseTitle,
    lessonTitle: params.lessonTitle,
    stage: params.stage,
    textLanguageCode: params.textLanguageCode,
    audioLanguageCode: params.audioLanguageCode,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const CompanionPage: React.FC<CompanionPageProps> = ({
  profile,
  handoff,
  simulationRuns,
  onLogTutorUse,
  onExportNote,
  extraCourseOptions = [],
  onSyncConversations,
}) => {
  const allCourses = useMemo(() => {
    const map = new Map<string, { id: string; title: string; subField: string }>();
    for (const s of SKILL_CATALOG) {
      map.set(s.id, { id: s.id, title: s.title, subField: s.subField });
    }
    for (const c of extraCourseOptions) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
    return Array.from(map.values());
  }, [extraCourseOptions]);

  const defaultTextLang: LanguageCode = profile?.textLanguageCode || profile?.languageCode || 'en-IN';
  const defaultAudioLang: LanguageCode =
    profile?.audioLanguageCode || profile?.languageCode || 'en-IN';

  const [health, setHealth] = useState<SarvamHealth | null>(null);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [historySearch, setHistorySearch] = useState('');
  const [conversations, setConversations] = useState<TutorConversation[]>(() => loadConversations());
  const [activeConvId, setActiveConvId] = useState<string | null>(() => {
    const loaded = loadConversations();
    return loaded[0]?.id ?? null;
  });
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Decoupled language & voice state
  const [textLanguageCode, setTextLanguageCode] = useState<LanguageCode>(defaultTextLang);
  const [audioLanguageCode, setAudioLanguageCode] = useState<LanguageCode>(defaultAudioLang);
  const [speaker, setSpeaker] = useState(profile?.preferredVoice || BULBUL_SPEAKERS[0].id);
  const [playbackRate, setPlaybackRate] = useState(profile?.preferredPlaybackRate || 1);
  const [sttMode, setSttMode] = useState<(typeof STT_MODES)[number]['id']>('transcribe');

  // Active context
  const [selectedCourseId, setSelectedCourseId] = useState(handoff?.skillId || allCourses[0].id);
  const [selectedStage, setSelectedStage] = useState<LearningCycleStage>(handoff?.stage || 'LEARN');
  const [lessonTitle, setLessonTitle] = useState(handoff?.lessonTitle || '');
  const [contextNote, setContextNote] = useState(handoff?.note || '');
  const [activeSimContext, setActiveSimContext] = useState(handoff?.simulationContext ?? null);
  const [exportedNoteIds, setExportedNoteIds] = useState<Set<string>>(new Set());
  const [expandedSpokenIds, setExpandedSpokenIds] = useState<Set<string>>(new Set());

  const [input, setInput] = useState('');
  const [pendingTranscriptConfirm, setPendingTranscriptConfirm] = useState(false);
  const [tutorPhase, setTutorPhase] = useState<TutorPhase>('idle');
  const [loadingChat, setLoadingChat] = useState(false);
  const [loadingStt, setLoadingStt] = useState(false);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [loadingTransId, setLoadingTransId] = useState<string | null>(null);
  const [loadingPrism, setLoadingPrism] = useState(false);
  const [prismResult, setPrismResult] = useState<PrismEvaluationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Audio playback console state (single active HTMLAudioElement)
  const [activeAudioMsgId, setActiveAudioMsgId] = useState<string | null>(null);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [activeAudioMeta, setActiveAudioMeta] = useState<{
    languageCode: LanguageCode;
    languageLabel: string;
    voice: string;
    translatedFrom?: LanguageCode;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Keyed strictly by `${msgId}|${audioLanguageCode}|${speaker}` so audio regenerates cleanly without touching msg.content
  const audioCacheRef = useRef<Map<string, { src: string; spokenText: string }>>(new Map());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  );

  const messages = activeConversation?.messages || [];

  const persistConversations = useCallback(
    (next: TutorConversation[]) => {
      setConversations(next);
      saveConversations(next);
      onSyncConversations?.(next);
    },
    [onSyncConversations]
  );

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
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loadingChat]);

  useEffect(() => {
    if (handoff) {
      if (handoff.skillId) setSelectedCourseId(handoff.skillId);
      if (handoff.stage) setSelectedStage(handoff.stage);
      if (handoff.lessonTitle !== undefined) setLessonTitle(handoff.lessonTitle);
      if (handoff.note !== undefined) setContextNote(handoff.note);
      if (handoff.simulationContext !== undefined) {
        setActiveSimContext(handoff.simulationContext ?? null);
      }
      // Open a fresh conversation bound to the incoming context so history stays clean
      if (handoff.skillTitle || handoff.simulationContext) {
        const fresh = createEmptyConversation({
          courseId: handoff.skillId || allCourses[0].id,
          courseTitle:
            handoff.simulationContext
              ? `${handoff.simulationContext.labName}: ${handoff.simulationContext.challengeTitle}`
              : handoff.skillTitle || allCourses[0].title,
          lessonTitle: handoff.lessonTitle,
          stage: handoff.stageLabel || STAGE_LABELS[handoff.stage || 'LEARN'],
          textLanguageCode,
          audioLanguageCode,
        });
        setConversations((prev) => {
          const next = [fresh, ...prev];
          saveConversations(next);
          return next;
        });
        setActiveConvId(fresh.id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const selectedCourse =
    allCourses.find((c) => c.id === selectedCourseId) || allCourses[0];

  const handleNewChat = () => {
    stopAudioCompletely();
    setActiveAudioMsgId(null);
    setPrismResult(null);
    setErrorMsg(null);
    const fresh = createEmptyConversation({
      courseId: selectedCourse.id,
      courseTitle: activeSimContext
        ? `${activeSimContext.labName}: ${activeSimContext.challengeTitle}`
        : selectedCourse.title,
      lessonTitle: lessonTitle || undefined,
      stage: STAGE_LABELS[selectedStage],
      textLanguageCode,
      audioLanguageCode,
    });
    persistConversations([fresh, ...conversations]);
    setActiveConvId(fresh.id);
  };

  const handleSelectConversation = (conv: TutorConversation) => {
    stopAudioCompletely();
    setActiveAudioMsgId(null);
    setActiveConvId(conv.id);
    if (conv.courseId) setSelectedCourseId(conv.courseId);
    setLessonTitle(conv.lessonTitle || '');
    setTextLanguageCode(conv.textLanguageCode || defaultTextLang);
    setAudioLanguageCode(conv.audioLanguageCode || defaultAudioLang);
    setPrismResult(null);
    setErrorMsg(null);
  };

  const handleDeleteConversation = (id: string) => {
    if (activeAudioMsgId) stopAudioCompletely();
    const next = conversations.filter((c) => c.id !== id);
    persistConversations(next);
    if (activeConvId === id) {
      setActiveConvId(next[0]?.id ?? null);
    }
  };

  const handleCommitRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    const next = conversations.map((c) =>
      c.id === id ? { ...c, title: trimmed, updatedAt: new Date().toISOString() } : c
    );
    persistConversations(next);
    setRenamingId(null);
  };

  // Sync audio language preference to active conversation metadata WITHOUT touching messages
  const handleAudioLangChange = (nextLang: LanguageCode) => {
    setAudioLanguageCode(nextLang);
    if (activeConvId) {
      const next = conversations.map((c) =>
        c.id === activeConvId ? { ...c, audioLanguageCode: nextLang } : c
      );
      persistConversations(next);
    }
    // Reset active audio bar metadata so the next Listen/Regenerate clearly uses the new audio language
    if (activeAudioMeta && activeAudioMeta.languageCode !== nextLang) {
      setActiveAudioMeta(null);
    }
  };

  const handleTextLangChange = (nextLang: LanguageCode) => {
    setTextLanguageCode(nextLang);
    if (activeConvId) {
      const next = conversations.map((c) =>
        c.id === activeConvId ? { ...c, textLanguageCode: nextLang } : c
      );
      persistConversations(next);
    }
  };

  const ensureActiveConv = (): TutorConversation => {
    if (activeConversation) return activeConversation;
    const fresh = createEmptyConversation({
      courseId: selectedCourse.id,
      courseTitle: activeSimContext
        ? `${activeSimContext.labName}: ${activeSimContext.challengeTitle}`
        : selectedCourse.title,
      lessonTitle: lessonTitle || undefined,
      stage: STAGE_LABELS[selectedStage],
      textLanguageCode,
      audioLanguageCode,
    });
    return fresh;
  };

  const handleSend = async (promptText?: string, tutorAction?: TutorActionId) => {
    const prompt = (promptText ?? input).trim();
    if (!prompt || loadingChat) return;

    setErrorMsg(null);
    setPendingTranscriptConfirm(false);
    setPrismResult(null);

    const now = new Date().toISOString();
    const baseConv = ensureActiveConv();
    const userMsg: TutorChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: prompt,
      textLanguageCode,
      timestamp: now,
      mode: tutorAction,
    };

    const nextMessages = [...baseConv.messages, userMsg];
    const autoTitle =
      baseConv.messages.length === 0
        ? `${prompt.slice(0, 42)}${prompt.length > 42 ? '…' : ''}`
        : baseConv.title;

    const updatedConv: TutorConversation = {
      ...baseConv,
      title: autoTitle,
      courseId: selectedCourse.id,
      courseTitle: activeSimContext
        ? `${activeSimContext.labName}: ${activeSimContext.challengeTitle}`
        : selectedCourse.title,
      lessonTitle: lessonTitle || undefined,
      stage: STAGE_LABELS[selectedStage],
      textLanguageCode,
      audioLanguageCode,
      messages: nextMessages,
      updatedAt: now,
    };

    const withUser = [
      updatedConv,
      ...conversations.filter((c) => c.id !== updatedConv.id),
    ];
    persistConversations(withUser);
    setActiveConvId(updatedConv.id);

    if (!promptText) setInput('');
    setLoadingChat(true);
    setTutorPhase('generating');

    try {
      const targetTextLabel = langLabelFor(textLanguageCode);
      const mergedProfile: LearnerProfile | null = profile
        ? {
            ...profile,
            languageCode: textLanguageCode,
            languageLabel: targetTextLabel,
            textLanguageCode,
            audioLanguageCode,
          }
        : null;

      const recentAttempts = (simulationRuns || [])
        .slice(0, 4)
        .map((r) => `${r.labId.toUpperCase()} "${r.challengeTitle}" (${r.score}%, ${r.status})`);

      const data = await askSarvamTutor({
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        profile: mergedProfile,
        context: contextNote,
        skillTitle: activeSimContext
          ? `${activeSimContext.labName} — ${activeSimContext.challengeTitle}`
          : `${selectedCourse.title} (${selectedCourse.subField})`,
        lessonTitle: lessonTitle || undefined,
        textLanguageLabel: targetTextLabel,
        stage: activeSimContext ? activeSimContext.stage : STAGE_LABELS[selectedStage],
        tutorAction,
        simulationContext: activeSimContext
          ? {
              ...activeSimContext,
              previousAttempts: recentAttempts,
            }
          : recentAttempts.length > 0
            ? {
                labName: selectedCourse.subField,
                challengeTitle: selectedCourse.title,
                stage: STAGE_LABELS[selectedStage],
                previousAttempts: recentAttempts,
              }
            : null,
      });

      const assistantMsg: TutorChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        content: data.reply,
        textLanguageCode, // Locked to the exact written language produced by Sarvam 105B
        timestamp: new Date().toISOString(),
        mode: tutorAction,
      };

      const finalConv: TutorConversation = {
        ...updatedConv,
        messages: [...nextMessages, assistantMsg],
        updatedAt: assistantMsg.timestamp,
      };
      persistConversations([
        finalConv,
        ...withUser.filter((c) => c.id !== finalConv.id),
      ]);
      setTutorPhase('idle');
      onLogTutorUse(
        `AI Tutor (${targetTextLabel}): ${activeSimContext ? activeSimContext.labName : selectedCourse.title}`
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
        : selectedCourse.title;
      const res = await evaluateAnswerWithPrism({
        topic,
        stage: activeSimContext ? activeSimContext.stage : STAGE_LABELS[selectedStage],
        answer: answerText,
      });
      setPrismResult(res);
      onLogTutorUse(`Rubric check (${topic})`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Sarvam Prism structured evaluation failed.'
      );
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
        languageCode: audioLanguageCode,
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
      setErrorMsg(
        'Live microphone recording is unsupported in this browser. Upload an audio file or type instead.'
      );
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

  const playSource = async (
    msgId: string,
    src: string,
    targetCode: LanguageCode,
    voiceLabel: string,
    translatedFrom?: LanguageCode
  ) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.src = src;
    audio.playbackRate = playbackRate;
    audio.volume = muted ? 0 : volume;
    setActiveAudioMsgId(msgId);
    setActiveAudioMeta({
      languageCode: targetCode,
      languageLabel: langLabelFor(targetCode),
      voice: voiceLabel,
      translatedFrom,
    });
    setAudioCurrentTime(0);
    await audio.play();
    setTutorPhase('speaking');
  };

  /**
   * CRITICAL DECOUPLED AUDIO PIPELINE:
   * 1. msg.content stays untouched in msg.textLanguageCode.
   * 2. If target audioLanguageCode !== msg.textLanguageCode, translate via Mayura v1 first.
   * 3. Synthesize translated text via Bulbul v4 Flash in audioLanguageCode.
   * 4. Cache per (msgId, audioLanguageCode, speaker) so switching audio language never alters written text.
   */
  const handleSpeakMessage = async (msg: TutorChatMessage, forceLang?: LanguageCode) => {
    const targetAudioLang = forceLang || audioLanguageCode;
    const msgTextLang = msg.textLanguageCode || 'en-IN';
    const voiceLabel =
      BULBUL_SPEAKERS.find((s) => s.id === speaker)?.label.split('—')[0].trim() || speaker;
    const cacheKey = `${msg.id}|${targetAudioLang}|${speaker}`;

    setErrorMsg(null);
    const cached = audioCacheRef.current.get(cacheKey);
    if (cached) {
      try {
        await playSource(
          msg.id,
          cached.src,
          targetAudioLang,
          voiceLabel,
          targetAudioLang !== msgTextLang ? msgTextLang : undefined
        );
      } catch {
        setErrorMsg('Audio playback could not start in this browser.');
        setTutorPhase('error');
      }
      return;
    }

    setLoadingTtsId(msg.id);
    try {
      let textToSpeak = msg.content;
      let translatedFrom: LanguageCode | undefined;

      if (targetAudioLang !== msgTextLang) {
        translatedFrom = msgTextLang;
        const existingTranslation = msg.translatedByLang?.[targetAudioLang];
        if (existingTranslation) {
          textToSpeak = existingTranslation;
        } else {
          setTutorPhase('translating');
          const translated = await translateWithMayura({
            text: msg.content,
            source_language_code: msgTextLang,
            target_language_code: targetAudioLang,
          });
          textToSpeak = translated.translated_text;
          // Save translated audio script separately without EVER modifying msg.content
          if (activeConversation) {
            const updatedConvs = conversations.map((c) => {
              if (c.id !== activeConversation.id) return c;
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === msg.id
                    ? {
                        ...m,
                        translatedByLang: {
                          ...(m.translatedByLang || {}),
                          [targetAudioLang]: translated.translated_text,
                        },
                      }
                    : m
                ),
              };
            });
            persistConversations(updatedConvs);
          }
        }
      }

      setTutorPhase('generating');
      const data = await synthesizeWithBulbul({
        text: textToSpeak,
        language_code: targetAudioLang,
        speaker,
      });
      const src = `data:${data.mimeType};base64,${data.audioBase64}`;
      audioCacheRef.current.set(cacheKey, { src, spokenText: textToSpeak });
      await playSource(msg.id, src, targetAudioLang, voiceLabel, translatedFrom);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : `Unable to synthesize ${langLabelFor(targetAudioLang)} audio.`
      );
      setTutorPhase('error');
    } finally {
      setLoadingTtsId(null);
    }
  };

  const handleManualTranslate = async (msg: TutorChatMessage, targetLang: LanguageCode) => {
    setLoadingTransId(msg.id);
    setErrorMsg(null);
    try {
      const data = await translateWithMayura({
        text: msg.content,
        source_language_code: msg.textLanguageCode || 'en-IN',
        target_language_code: targetLang,
      });
      if (activeConversation) {
        const updatedConvs = conversations.map((c) => {
          if (c.id !== activeConversation.id) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === msg.id
                ? {
                    ...m,
                    translatedByLang: {
                      ...(m.translatedByLang || {}),
                      [targetLang]: data.translated_text,
                    },
                  }
                : m
            ),
          };
        });
        persistConversations(updatedConvs);
      }
      setExpandedSpokenIds((prev) => new Set(prev).add(msg.id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mayura v1 translation failed.');
    } finally {
      setLoadingTransId(null);
    }
  };

  const handlePauseAudio = () => {
    audioRef.current?.pause();
    setTutorPhase('paused');
  };

  const handleResumeAudio = async () => {
    if (!audioRef.current?.src) return;
    try {
      await audioRef.current.play();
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

  const handleExportToNotes = (msg: TutorChatMessage) => {
    if (!onExportNote) return;
    onExportNote({
      title: `${selectedCourse.title} — Tutor note`,
      content: msg.content,
      courseId: selectedCourse.id,
      courseTitle: selectedCourse.title,
    });
    setExportedNoteIds((prev) => new Set(prev).add(msg.id));
  };

  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const hay = `${c.title} ${c.courseTitle || ''} ${c.lessonTitle || ''} ${c.messages
        .map((m) => m.content)
        .join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [conversations, historySearch]);

  const isRecording = tutorPhase === 'recording';
  const latestAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');

  const phaseTextClass =
    tutorPhase === 'speaking'
      ? 'text-emerald-300'
      : tutorPhase === 'recording'
        ? 'text-rose-300'
        : tutorPhase === 'paused'
          ? 'text-amber-300'
          : tutorPhase === 'error'
            ? 'text-rose-400'
            : tutorPhase === 'generating' ||
                tutorPhase === 'processing-audio' ||
                tutorPhase === 'translating'
              ? 'text-cyan-300'
              : 'text-slate-400';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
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

      <div className="flex flex-col lg:flex-row gap-5 items-stretch">
        {/* Browser-local Conversation History Sidebar */}
        {historyOpen && (
          <aside className="lg:w-72 shrink-0 rounded-xl border border-slate-800 bg-[#0B1122] p-4 flex flex-col gap-3 max-h-[820px]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Chat History</h2>
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" /> New chat
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search chats..."
                className="w-full rounded-lg bg-[#070B19] border border-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredConversations.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  {conversations.length === 0
                    ? 'No saved conversations yet.'
                    : 'No matching chats.'}
                </p>
              ) : (
                filteredConversations.map((conv) => {
                  const active = conv.id === activeConvId;
                  return (
                    <div
                      key={conv.id}
                      className={`rounded-lg border p-2.5 text-xs transition-colors ${
                        active
                          ? 'border-cyan-500/50 bg-cyan-500/10'
                          : 'border-slate-800/70 bg-[#070B19] hover:border-slate-700'
                      }`}
                    >
                      {renamingId === conv.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommitRename(conv.id);
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            autoFocus
                            className="flex-1 min-w-0 rounded bg-[#0B1122] border border-cyan-400 px-2 py-1 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleCommitRename(conv.id)}
                            className="text-emerald-300 hover:text-emerald-200 cursor-pointer"
                            aria-label="Save title"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            className="text-slate-400 hover:text-white cursor-pointer"
                            aria-label="Cancel rename"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSelectConversation(conv)}
                            className="w-full text-left space-y-1 cursor-pointer"
                          >
                            <p className="font-medium text-slate-100 truncate">{conv.title}</p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {conv.courseTitle || 'General'}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono tabular-nums">
                              {conv.messages.length} msgs ·{' '}
                              {new Date(conv.updatedAt).toLocaleDateString()}
                            </p>
                          </button>
                          <div className="flex items-center justify-end gap-2 mt-1.5 pt-1.5 border-t border-slate-800/60">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(conv.id);
                                setRenameDraft(conv.title);
                              }}
                              className="text-slate-400 hover:text-cyan-300 cursor-pointer"
                              aria-label="Rename chat"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteConversation(conv.id)}
                              className="text-slate-400 hover:text-rose-300 cursor-pointer"
                              aria-label="Delete chat"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80 leading-relaxed">
              Saved locally in this browser only (no cloud sync).
            </p>
          </aside>
        )}

        {/* Main Tutor Workspace */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setHistoryOpen((v) => !v)}
                className="p-2 rounded-lg border border-slate-800 bg-[#0B1122] text-slate-300 hover:text-white cursor-pointer"
                aria-label="Toggle chat history"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">AI Tutor</h1>
                <p className="text-xs text-slate-400">
                  Text: {langLabelFor(textLanguageCode)} · Audio: {langLabelFor(audioLanguageCode)} ·{' '}
                  <span className={phaseTextClass}>{PHASE_LABELS[tutorPhase]}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{selectedCourse.title}</span>
              {lessonTitle && (
                <>
                  <span>·</span>
                  <span className="text-cyan-300">{lessonTitle}</span>
                </>
              )}
            </div>
          </div>

          {health && !health.sarvamConfigured && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                <strong>Sarvam AI unavailable:</strong> Server secret{' '}
                <code className="font-mono">SARVAM_API_KEY</code> is missing. Replies are disabled.
              </span>
            </div>
          )}

          {/* Decoupled Language & Context Control Bar */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Course context</span>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full rounded-lg bg-[#0B1122] border border-slate-800 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {allCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Stage</span>
              <select
                value={selectedStage}
                onChange={(e) => setSelectedStage(e.target.value as LearningCycleStage)}
                className="w-full rounded-lg bg-[#0B1122] border border-slate-800 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {LEARNING_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {STAGE_LABELS[st]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-cyan-300 font-medium">Written text language</span>
              <select
                value={textLanguageCode}
                onChange={(e) => handleTextLangChange(e.target.value as LanguageCode)}
                className="w-full rounded-lg bg-[#0B1122] border border-cyan-500/40 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-emerald-300 font-medium">Audio output language</span>
              <select
                value={audioLanguageCode}
                onChange={(e) => handleAudioLangChange(e.target.value as LanguageCode)}
                className="w-full rounded-lg bg-[#0B1122] border border-emerald-500/40 px-3 py-2 text-slate-100 focus:border-emerald-400 focus:outline-none"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Voice</span>
              <select
                value={speaker}
                onChange={(e) => setSpeaker(e.target.value)}
                className="w-full rounded-lg bg-[#0B1122] border border-slate-800 px-3 py-2 text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {BULBUL_SPEAKERS.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.label.split('—')[0].trim()}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {textLanguageCode !== audioLanguageCode && (
            <p className="text-xs text-slate-300 px-3 py-2 rounded-lg border border-slate-800 bg-[#0B1122]">
              Written answers stay in <strong>{langLabelFor(textLanguageCode)}</strong>. Audio
              playback translates via Mayura and speaks in{' '}
              <strong>{langLabelFor(audioLanguageCode)}</strong> without changing your written text.
            </p>
          )}

          {/* Audio Playback Bar */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1122] p-3.5 space-y-2.5 text-xs">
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
                      if (latestAssistantMsg) void handleSpeakMessage(latestAssistantMsg);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {loadingTtsId
                      ? 'Preparing audio...'
                      : `Play latest in ${langLabelFor(audioLanguageCode)}`}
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
                    ? activeAudioMeta.translatedFrom
                      ? `${activeAudioMeta.languageLabel} audio (from ${langLabelFor(activeAudioMeta.translatedFrom)} text)`
                      : `${activeAudioMeta.languageLabel} · ${activeAudioMeta.voice}`
                    : `Next audio: ${langLabelFor(audioLanguageCode)}`}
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
                    {muted || volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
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

          {/* Active Simulation Context */}
          {activeSimContext && (
            <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-3.5 text-xs flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-cyan-200 font-semibold">
                  Lab connected: {activeSimContext.labName} · {activeSimContext.challengeTitle}
                </p>
                <p className="text-slate-300 font-mono text-[11px]">
                  {activeSimContext.resultsSummary}
                </p>
                {activeSimContext.errorsDetected.length > 0 && (
                  <p className="text-amber-200 text-[11px]">
                    Faults: {activeSimContext.errorsDetected.join(' · ')}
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
          )}

          {/* 8 Teaching Modes */}
          <div className="flex flex-wrap gap-1.5">
            {EIGHT_TEACHING_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                disabled={loadingChat}
                onClick={() =>
                  void handleSend(
                    mode.buildPrompt(
                      activeSimContext ? activeSimContext.challengeTitle : selectedCourse.title,
                      STAGE_LABELS[selectedStage],
                      input
                    ),
                    mode.id
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0B1122] hover:border-cyan-400/60 text-xs text-slate-200 disabled:opacity-40 cursor-pointer whitespace-nowrap transition-colors"
              >
                {mode.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{errorMsg}</span>
            </div>
          )}

          {prismResult && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-emerald-200">
                <CheckCircle2 className="w-4 h-4" /> Rubric evaluation (Sarvam Prism)
              </div>
              <div className="grid sm:grid-cols-3 gap-3 font-mono tabular-nums">
                <div className="rounded bg-[#070B19]/70 border border-slate-800 p-2">
                  <p className="font-sans text-[11px] text-slate-400">Technically sound</p>
                  <p className="text-white font-semibold">
                    {prismResult.answers.is_technically_sound?.noul !== undefined
                      ? `${Math.round(prismResult.answers.is_technically_sound.noul * 100)}%`
                      : '—'}
                  </p>
                </div>
                <div className="rounded bg-[#070B19]/70 border border-slate-800 p-2">
                  <p className="font-sans text-[11px] text-slate-400">Depth level</p>
                  <p className="text-cyan-300 font-semibold">
                    {prismResult.answers.depth_level?.score ?? '—'}
                  </p>
                </div>
                <div className="rounded bg-[#070B19]/70 border border-slate-800 p-2">
                  <p className="font-sans text-[11px] text-slate-400">Suggested next step</p>
                  <p className="text-emerald-300 font-semibold">
                    {prismResult.answers.next_step?.choice?.replace(/_/g, ' ') ?? '—'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Conversation Canvas */}
          <section className="rounded-xl border border-slate-800 bg-[#0B1122] p-5 flex flex-col justify-between min-h-[380px] space-y-5">
            <div className="space-y-5 max-h-[460px] overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <div className="py-12 text-center space-y-2 text-sm text-slate-400 max-w-md mx-auto">
                  <p className="text-slate-100 font-medium">Ask anything about {selectedCourse.title}</p>
                  <p className="text-xs leading-relaxed">
                    Choose a teaching mode above, record your voice, or type below. Written text is
                    generated in {langLabelFor(textLanguageCode)} and audio plays in{' '}
                    {langLabelFor(audioLanguageCode)}.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const spokenTranslation = msg.translatedByLang?.[audioLanguageCode];
                  const showTranslation =
                    spokenTranslation &&
                    audioLanguageCode !== msg.textLanguageCode &&
                    expandedSpokenIds.has(msg.id);

                  return (
                    <div
                      key={msg.id}
                      className={`space-y-2 pb-5 border-b border-slate-800/70 last:border-0 ${
                        msg.role === 'user' ? 'pl-6 sm:pl-16' : 'pr-4 sm:pr-10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-medium text-slate-300">
                          {msg.role === 'user' ? profile?.name || 'You' : 'Skillverse Tutor'}
                        </span>
                        <span>·</span>
                        <span>{langLabelFor(msg.textLanguageCode)} text</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <p className="text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>

                      {showTranslation && (
                        <div className="mt-2 pt-2 border-t border-slate-800/70 space-y-1">
                          <p className="text-[11px] text-emerald-300 font-medium">
                            Spoken translation ({langLabelFor(audioLanguageCode)} · written answer
                            above unchanged)
                          </p>
                          <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                            {spokenTranslation}
                          </p>
                        </div>
                      )}

                      {msg.role === 'assistant' && (
                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                          <button
                            type="button"
                            onClick={() => void handleSpeakMessage(msg)}
                            disabled={loadingTtsId === msg.id}
                            className="font-medium text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            {loadingTtsId === msg.id
                              ? 'Generating...'
                              : activeAudioMsgId === msg.id && tutorPhase === 'speaking'
                                ? 'Playing...'
                                : `Listen (${langLabelFor(audioLanguageCode)})`}
                          </button>

                          {audioLanguageCode !== msg.textLanguageCode && (
                            <button
                              type="button"
                              onClick={() => {
                                if (spokenTranslation) {
                                  setExpandedSpokenIds((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(msg.id)) next.delete(msg.id);
                                    else next.add(msg.id);
                                    return next;
                                  });
                                } else {
                                  void handleManualTranslate(msg, audioLanguageCode);
                                }
                              }}
                              disabled={loadingTransId === msg.id}
                              className="font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              <Languages className="w-3.5 h-3.5" />
                              {loadingTransId === msg.id
                                ? 'Translating...'
                                : showTranslation
                                  ? 'Hide translation'
                                  : `Show ${langLabelFor(audioLanguageCode)} script`}
                            </button>
                          )}

                          {onExportNote && (
                            <button
                              type="button"
                              onClick={() => handleExportToNotes(msg)}
                              disabled={exportedNoteIds.has(msg.id)}
                              className="font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 disabled:text-emerald-300 cursor-pointer"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5" />
                              {exportedNoteIds.has(msg.id) ? 'Saved to notes' : 'Save note'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {loadingChat && (
                <p className="text-xs text-cyan-300">
                  Writing response in {langLabelFor(textLanguageCode)}...
                </p>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="pt-4 border-t border-slate-800 space-y-2.5">
              {pendingTranscriptConfirm && (
                <p className="text-[11px] text-emerald-300">
                  Transcribed by Saaras v4 — review or edit below, then press Send.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <label className="inline-flex items-center gap-2">
                  <span>Voice mode:</span>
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
                  placeholder="Optional lesson note or parameter"
                  className="rounded bg-[#070B19] border border-slate-800 px-2.5 py-1 text-slate-200 placeholder:text-slate-600 w-full sm:w-64"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex items-center gap-2 shrink-0">
                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      disabled={loadingStt}
                      className="px-3 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 bg-[#070B19] text-xs font-medium text-cyan-300 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <Mic className="w-4 h-4" />
                      {loadingStt ? 'Listening...' : 'Speak'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-3 py-2.5 rounded-lg border border-rose-400 bg-rose-500/20 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" /> Stop
                    </button>
                  )}

                  <label className="px-3 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 bg-[#070B19] text-xs font-medium text-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                    <Upload className="w-4 h-4" /> Audio
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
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
                  placeholder={`Ask in any language — replies write in ${langLabelFor(textLanguageCode)}...`}
                  className="flex-1 rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handlePrismEvaluate()}
                    disabled={!input.trim() || loadingPrism}
                    className="px-3 py-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 text-emerald-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {loadingPrism ? 'Checking...' : 'Check'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSend()}
                    disabled={!input.trim() || loadingChat}
                    className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
