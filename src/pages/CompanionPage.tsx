import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Languages,
  Mic,
  Send,
  Square,
  Trash2,
  Upload,
  Volume2,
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
  fetchSarvamHealth,
  synthesizeWithBulbul,
  transcribeWithSaaras,
  translateWithMayura,
} from '../services/api';
import type {
  LanguageCode,
  LearnerProfile,
  LearningCycleStage,
  SarvamHealth,
  TutorActionId,
  TutorHandoffContext,
} from '../types/skillverse';

interface CompanionPageProps {
  profile: LearnerProfile | null;
  handoff?: TutorHandoffContext | null;
  onLogTutorUse: (summary: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  translated?: string;
}

const STT_MODES = [
  { id: 'transcribe', label: 'Transcribe' },
  { id: 'codemix', label: 'Code-mix' },
  { id: 'translate', label: 'To English' },
  { id: 'verbatim', label: 'Verbatim' },
  { id: 'translit', label: 'Romanize' },
] as const;

const TUTOR_ACTIONS: Array<{ id: TutorActionId; label: string; buildPrompt: (skill: string, stage: string, draft: string) => string }> = [
  {
    id: 'explain_concept',
    label: 'Explain this concept',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() ||
      `Explain the core concept behind "${skill}" for the ${stage} stage at my proficiency level.`,
  },
  {
    id: 'guide_practical',
    label: 'Guide me through this practical task',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() ||
      `Walk me step-by-step through a practical task for "${skill}" (${stage} stage).`,
  },
  {
    id: 'troubleshoot_mistake',
    label: 'Help me troubleshoot this mistake',
    buildPrompt: (skill, stage, draft) =>
      draft.trim() ||
      `What common mistake occurs during "${skill}" (${stage} stage), and how do I troubleshoot it step by step?`,
  },
  {
    id: 'practice_question',
    label: 'Give me a practice question',
    buildPrompt: (skill, stage) =>
      `Give me one practical scenario question on "${skill}" (${stage} stage) without revealing the answer yet.`,
  },
  {
    id: 'evaluate_answer',
    label: 'Evaluate my answer',
    buildPrompt: (skill, stage, draft) =>
      draft.trim()
        ? `Evaluate my answer on "${skill}" (${stage} stage): ${draft.trim()}`
        : `I want to check my understanding of "${skill}" (${stage} stage). Ask me to explain one key step first.`,
  },
  {
    id: 'next_activity',
    label: 'Suggest my next learning activity',
    buildPrompt: (skill, stage) =>
      `Based on my profile and current progress in "${skill}" (${stage} stage), what single practical activity should I do next?`,
  },
];

export const CompanionPage: React.FC<CompanionPageProps> = ({
  profile,
  handoff,
  onLogTutorUse,
}) => {
  const [health, setHealth] = useState<SarvamHealth | null>(null);
  const [languageCode, setLanguageCode] = useState<LanguageCode>(
    profile?.languageCode || 'en-IN'
  );
  const [speaker, setSpeaker] = useState(BULBUL_SPEAKERS[0].id);
  const [sttMode, setSttMode] = useState<(typeof STT_MODES)[number]['id']>('transcribe');
  const [selectedSkillId, setSelectedSkillId] = useState(
    handoff?.skillId || SKILL_CATALOG[0].id
  );
  const [selectedStage, setSelectedStage] = useState<LearningCycleStage>(
    handoff?.stage || 'LEARN'
  );
  const [contextNote, setContextNote] = useState(handoff?.note || '');
  const [activeSimContext, setActiveSimContext] = useState(handoff?.simulationContext ?? null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [recording, setRecording] = useState(false);
  const [loadingStt, setLoadingStt] = useState(false);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [loadingTransId, setLoadingTransId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
          },
        })
      );
  }, []);

  const selectedSkill =
    SKILL_CATALOG.find((s) => s.id === selectedSkillId) || SKILL_CATALOG[0];

  const handleSend = async (promptText?: string, tutorAction?: TutorActionId) => {
    const prompt = (promptText ?? input).trim();
    if (!prompt || loadingChat) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = { id: `${Date.now()}-u`, role: 'user', content: prompt };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setLoadingChat(true);

    try {
      const langObj = INDIAN_LANGUAGES.find((l) => l.code === languageCode);
      const mergedProfile: LearnerProfile | null = profile
        ? {
            ...profile,
            languageCode,
            languageLabel: langObj?.label || profile.languageLabel,
          }
        : null;

      const data = await askSarvamTutor({
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        profile: mergedProfile,
        context: contextNote,
        skillTitle: activeSimContext
          ? `${activeSimContext.labName} — ${activeSimContext.challengeTitle}`
          : `${selectedSkill.title} (${selectedSkill.subField})`,
        stage: activeSimContext ? activeSimContext.stage : STAGE_LABELS[selectedStage],
        tutorAction,
        simulationContext: activeSimContext,
      });

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-a`, role: 'assistant', content: data.reply },
      ]);
      onLogTutorUse(`Sarvam tutor (${selectedSkill.title} · ${STAGE_LABELS[selectedStage]})`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach Sarvam 105B backend service.'
      );
    } finally {
      setLoadingChat(false);
    }
  };

  const handleAudioTranscribe = async (blob: Blob, filename: string) => {
    setLoadingStt(true);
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
        return;
      }
      setInput(data.transcript);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Saaras v4 transcription failed.');
    } finally {
      setLoadingStt(false);
    }
  };

  const startRecording = async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg(
        'Live microphone recording is unsupported in this browser. Upload an audio file instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        void handleAudioTranscribe(blob, 'microphone-question.webm');
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg(
        'Microphone access was denied or no microphone was found. Check browser permissions or upload an audio file.'
      );
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void handleAudioTranscribe(file, file.name);
    e.target.value = '';
  };

  const handleSpeak = async (msgId: string, text: string) => {
    setLoadingTtsId(msgId);
    setErrorMsg(null);
    try {
      const data = await synthesizeWithBulbul({
        text,
        language_code: languageCode,
        speaker,
      });
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = `data:${data.mimeType};base64,${data.audioBase64}`;
        await audioRef.current.play();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bulbul v4 Flash speech synthesis failed.');
    } finally {
      setLoadingTtsId(null);
    }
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

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-6">
      <audio ref={audioRef} className="hidden" />

      <section className="space-y-4 border-b border-slate-800/80 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              AI Learning Companion
            </h1>
            <p className="text-xs text-slate-400">
              Powered strictly by Sarvam AI: sarvam-105b-conversations · saaras:v4 · bulbul:v4-flash
              · mayura:v1
              {profile ? ` · Adapting to ${profile.level} level (${profile.discipline})` : ''}
            </p>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear conversation
            </button>
          )}
        </div>

        {health && !health.sarvamConfigured && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 leading-relaxed flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              <strong>Sarvam AI gateway unavailable:</strong> Server secret{' '}
              <code className="font-mono">SARVAM_API_KEY</code> is not configured. No simulated
              replies are returned.
            </span>
          </div>
        )}

        {/* Skill, Stage & Speech Controls */}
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
            <span className="text-slate-400">Bulbul speaker</span>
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

        {/* Live Simulation Snapshot Banner */}
        {activeSimContext && (
          <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-cyan-200 font-semibold">
                  Connected simulation: {activeSimContext.labName} · {activeSimContext.challengeTitle}
                </p>
                <p className="text-slate-300 font-mono text-[11px]">{activeSimContext.resultsSummary}</p>
                <p className="text-slate-400 text-[11px]">
                  Stage: {activeSimContext.stage} · {activeSimContext.componentsSummary}
                </p>
                {activeSimContext.errorsDetected.length > 0 && (
                  <p className="text-amber-200 text-[11px]">
                    Faults detected: {activeSimContext.errorsDetected.join(' · ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveSimContext(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Disconnect lab
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-cyan-500/20">
              {(activeSimContext.labId === 'drawing'
                ? [
                    { label: 'Give constructive feedback on my approach', action: 'creative_critique' as TutorActionId },
                    { label: 'Suggest a shading or proportion improvement', action: 'guide_practical' as TutorActionId },
                    { label: 'Give me a hint without spoiling it', action: 'give_hint' as TutorActionId },
                  ]
                : [
                    { label: 'Why is my experiment failing?', action: 'troubleshoot_mistake' as TutorActionId },
                    { label: 'Explain my current measurements', action: 'explain_measurements' as TutorActionId },
                    { label: 'Give me a hint without revealing the answer', action: 'give_hint' as TutorActionId },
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

        {/* 6 Structured Tutoring Actions */}
        <div className="space-y-2 pt-1">
          <p className="text-xs font-medium text-slate-400">Structured tutoring actions:</p>
          <div className="flex flex-wrap gap-2">
            {TUTOR_ACTIONS.map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={loadingChat}
                onClick={() => {
                  const built = act.buildPrompt(
                    selectedSkill.title,
                    STAGE_LABELS[selectedStage],
                    input
                  );
                  if (act.id === 'evaluate_answer' && input.trim()) setInput('');
                  void handleSend(built, act.id);
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#0C1224] hover:border-cyan-400/60 text-xs text-slate-200 disabled:opacity-50 cursor-pointer transition-colors"
              >
                {act.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Conversation */}
      <section className="rounded-xl border border-slate-800 bg-[#0C1224] p-5 flex flex-col justify-between min-h-[360px] space-y-5">
        <div className="space-y-5 max-h-[440px] overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
              <p className="text-slate-200 font-medium">
                Ready for {selectedSkill.title} · {STAGE_LABELS[selectedStage]} stage
              </p>
              <p className="text-xs">
                Click any structured action above, type your answer/question below, or record voice
                input in your preferred Indian language.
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
                      {loadingTtsId === msg.id ? 'Synthesizing...' : 'Listen (Bulbul)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleTranslate(msg.id, msg.content)}
                      disabled={loadingTransId === msg.id}
                      className="text-xs font-medium text-violet-300 hover:text-violet-200 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      {loadingTransId === msg.id
                        ? 'Translating...'
                        : `Translate (${languageCode})`}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}

          {loadingChat && (
            <p className="text-xs text-cyan-300">Waiting for Sarvam 105B response...</p>
          )}
        </div>

        {/* Composer */}
        <div className="pt-4 border-t border-slate-800 space-y-2.5">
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
              placeholder="Optional note (e.g. annealing = 71 °C)"
              className="rounded bg-[#070B19] border border-slate-800 px-2.5 py-1 text-slate-200 placeholder:text-slate-600 w-full sm:w-72"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex items-center gap-2 shrink-0">
              {!recording ? (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  disabled={loadingStt}
                  className="px-3.5 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-400/60 bg-[#070B19] text-xs font-medium text-cyan-300 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Mic className="w-4 h-4" />
                  {loadingStt ? 'Transcribing...' : 'Record'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-3.5 py-2.5 rounded-lg border border-rose-400 bg-rose-500/20 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" /> Stop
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
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Ask a question, paste your answer to evaluate, or record voice..."
              className="flex-1 rounded-lg bg-[#070B19] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />

            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={!input.trim() || loadingChat}
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
