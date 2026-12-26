import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HERO_IMAGE_URL, LEARNING_STAGES, STAGE_LABELS, WORLDS_META } from '../data/catalog';
import type { PageId, WorldId } from '../types/skillverse';

interface LandingPageProps {
  onStartLearning: () => void;
  onExploreWorld: (world: WorldId) => void;
  onNavigate: (page: PageId) => void;
}

const WORLD_ORDER: WorldId[] = ['engineering', 'ai-future', 'interdisciplinary', 'creative'];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartLearning,
  onExploreWorld,
  onNavigate,
}) => {
  const [heroBroken, setHeroBroken] = useState(false);
  const [brokenWorlds, setBrokenWorlds] = useState<Record<string, boolean>>({});

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-24">
      {/* Hero Split */}
      <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-sm font-medium text-cyan-300 tracking-wide">
            Simulation-first learning · Multilingual AI in 11 Indian languages
          </p>

          <h1
            className="font-bold text-white leading-[1.1] tracking-tight"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
          >
            Learn beyond your discipline. Practise beyond your limitations.
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
            Grow beyond your degree. Skillverse pairs interactive 2D laboratories, interdisciplinary
            paths, and creative studio practice with a multilingual AI tutor powered strictly by
            Sarvam AI.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onStartLearning}
              className="px-6 py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Learning
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('labs')}
              className="px-5 py-3 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Simulation Labs
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-slate-800 bg-[#0D1326] min-h-[300px] lg:min-h-[420px]">
          {!heroBroken ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Modern engineering and creative studio workbench with optical breadboard, molecular vial, calipers, and sketchbook"
              referrerPolicy="no-referrer"
              onError={() => setHeroBroken(true)}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#131C3A] to-[#0B2234] p-8">
              <div className="text-center space-y-2">
                <p className="text-lg font-semibold text-white">Skillverse Practical Studio</p>
                <p className="text-xs text-slate-400">
                  Biotech · Electronics · AI · Interdisciplinary · Creative Arts
                </p>
              </div>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070B19]/90 via-[#070B19]/40 to-transparent p-6">
            <p className="text-xs text-slate-300 font-mono tabular-nums">
              3 interactive labs live · 16 structured modules · 4 equal worlds
            </p>
          </div>
        </div>
      </section>

      {/* Four Equal Learning Worlds */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Four equal learning worlds
            </h2>
            <p className="text-sm sm:text-base text-slate-400">
              Engineers are humans with curiosity and imagination. Core technical depth, future AI
              literacy, cross-discipline synthesis, and creative arts carry equal standing here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse full catalogue
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {WORLD_ORDER.map((worldId, idx) => {
            const world = WORLDS_META[worldId];
            return (
              <button
                key={worldId}
                type="button"
                onClick={() => onExploreWorld(worldId)}
                className={`group text-left rounded-xl overflow-hidden border border-slate-800 bg-[#0C1224] transition-colors flex flex-col cursor-pointer ${world.borderHover}`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900 relative">
                  {!brokenWorlds[worldId] ? (
                    <img
                      src={world.imageUrl}
                      alt={world.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenWorlds((prev) => ({ ...prev, [worldId]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-slate-300 text-sm font-medium">
                      {world.shortTitle}
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400">
                      0{idx + 1}. {world.shortTitle}
                    </p>
                    <h3 className={`text-lg font-semibold leading-snug ${world.accentText}`}>
                      {world.title}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{world.description}</p>
                  </div>

                  <p className="text-xs text-slate-500 pt-3 border-t border-slate-800/80">
                    {world.disciplines.slice(0, 3).join(' · ')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Simulation-First Cycle */}
      <section className="space-y-8 border-t border-slate-800/80 pt-14">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              A seven-stage cycle built around doing
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              No passive video lectures. When physical labs, instruments, or reagents are
              inaccessible, Skillverse lets you manipulate parameters, observe failures safely, and
              build intuition inside 2D simulations.
            </p>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-x-8 gap-y-5">
            {LEARNING_STAGES.map((stage, i) => {
              const hints = [
                'Concise concept explanation and core principles.',
                'Understand the tools, instruments, or components.',
                'Complete interactive hands-on exercises.',
                'Identify parameter mistakes and fix them safely.',
                'Complete a small practical project or sketch.',
                'Answer conceptual checks to demonstrate mastery.',
                'Record progress, takeaways, and real-world limits.',
              ];
              return (
                <div key={stage} className="border-b border-slate-800/80 pb-4 space-y-1">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs text-cyan-400 tabular-nums">0{i + 1}</span>
                    <h3 className="text-sm font-semibold text-white">{STAGE_LABELS[stage]}</h3>
                  </div>
                  <p className="text-xs text-slate-400 pl-6 leading-relaxed">{hints[i]}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Multilingual AI Powered by Sarvam */}
      <section className="grid lg:grid-cols-12 gap-10 items-center border-t border-slate-800/80 pt-14">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Learn in your own Indian language with Sarvam AI
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-2xl">
            Ask engineering or creative questions by typing or speaking. Skillverse connects
            exclusively to Sarvam AI through a secure server gateway—combining conversational
            reasoning, Indian-language speech recognition, natural spoken playback, and modular
            translation.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('companion')}
              className="px-5 py-2.5 rounded-lg border border-violet-400/50 text-violet-200 hover:bg-violet-500/15 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              Open AI Companion
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-slate-800/80 pt-6 lg:pt-0 lg:pl-8 text-sm">
          <div className="space-y-1">
            <div className="font-mono text-xs text-cyan-300">sarvam-105b-conversations</div>
            <p className="text-slate-300 text-xs">
              Context-aware tutor adapting depth to your branch, level, and active simulation.
            </p>
          </div>
          <div className="space-y-1 border-t border-slate-800/70 pt-3">
            <div className="font-mono text-xs text-violet-300">saaras:v4</div>
            <p className="text-slate-300 text-xs">
              Microphone and audio-file speech recognition supporting code-mixed Indian speech.
            </p>
          </div>
          <div className="space-y-1 border-t border-slate-800/70 pt-3">
            <div className="font-mono text-xs text-blue-300">bulbul:v4-flash</div>
            <p className="text-slate-300 text-xs">
              Natural spoken explanations across 11 Indian languages and persona voices.
            </p>
          </div>
          <div className="space-y-1 border-t border-slate-800/70 pt-3">
            <div className="font-mono text-xs text-emerald-300">mayura:v1 (modular)</div>
            <p className="text-slate-300 text-xs">
              Optional on-demand translation of explanations into your preferred regional language.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
