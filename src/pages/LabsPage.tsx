import React, { useState } from 'react';
import { ChevronDown, Compass, FileSearch, Target, Wrench } from 'lucide-react';
import { ContextualPopover } from '../components/LayeredUI';
import { PcrLab, type PcrOutcomePayload } from '../components/simulations/PcrLab';
import {
  ElectronicsLab,
  type ElectronicsOutcomePayload,
} from '../components/simulations/ElectronicsLab';
import { CreativeStudio } from '../components/simulations/CreativeStudio';
import { VideoEditingLab } from '../components/simulations/VideoEditingLab';
import { DesignTypographyLab } from '../components/simulations/DesignTypographyLab';
import { PhotographyLab } from '../components/simulations/PhotographyLab';
import { ContentStoryboardLab } from '../components/simulations/ContentStoryboardLab';
import type {
  SimulationContextSnapshot,
  SimulationRunRecord,
  SimulationSessionRecord,
} from '../simulation/types';
import type { PageId, PortfolioProject, SimulationId } from '../types/skillverse';

interface LabsPageProps {
  initialLab?: SimulationId;
  initialChallengeId?: string;
  initialArtworkUrl?: string | null;
  initialSession?: SimulationSessionRecord | null;
  savedSessions?: SimulationSessionRecord[];
  onSaveSession?: (session: SimulationSessionRecord) => void;
  onDeleteSession?: (id: string) => void;
  savedDrawings: PortfolioProject[];
  onLogLabOutcome: (payload: {
    title: string;
    artifactType: PortfolioProject['artifactType'];
    status?: PortfolioProject['status'];
    metricsSummary?: string;
    challengeName?: string;
    imageDataUrl?: string;
    runRecord?: Omit<SimulationRunRecord, 'id' | 'timestamp'>;
  }) => void;
  onDeleteArtwork: (id: string) => void;
  onAskTutorFromLab?: (snapshot: SimulationContextSnapshot) => void;
  onNavigate?: (page: PageId) => void;
}

const LAB_OPTIONS: Array<{ id: SimulationId; label: string; group: string }> = [
  { id: 'pcr', label: 'PCR Lab', group: 'Engineering' },
  { id: 'electronics', label: 'Breadboard Lab', group: 'Engineering' },
  { id: 'drawing', label: 'Drawing Studio', group: 'Creative Studio' },
  { id: 'video-editing', label: 'Video Timeline', group: 'Creative Studio' },
  { id: 'design-typography', label: 'Design & Type', group: 'Creative Studio' },
  { id: 'photography', label: 'Photography', group: 'Creative Studio' },
  { id: 'content-storyboard', label: 'Storyboard', group: 'Creative Studio' },
];

const WORKSPACE_SHORTCUTS: Array<{
  page: PageId;
  label: string;
  note: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { page: 'missions', label: 'Missions', note: 'Guided multi-step challenges', icon: Target },
  { page: 'instruments', label: 'Instruments', note: 'Explore real lab hardware', icon: Compass },
  { page: 'forge', label: 'Project Forge', note: 'Design interdisciplinary builds', icon: Wrench },
  { page: 'vision', label: 'Document Vision', note: 'Analyze diagrams & lab sheets', icon: FileSearch },
];

export const LabsPage: React.FC<LabsPageProps> = ({
  initialLab = 'pcr',
  initialChallengeId,
  initialArtworkUrl,
  initialSession,
  savedSessions = [],
  onSaveSession,
  onDeleteSession,
  savedDrawings,
  onLogLabOutcome,
  onDeleteArtwork,
  onAskTutorFromLab,
  onNavigate,
}) => {
  const [activeLab, setActiveLab] = useState<SimulationId>(initialLab);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);

  const handlePcr = (o: PcrOutcomePayload) =>
    onLogLabOutcome({
      title: o.summary,
      artifactType: 'PCR Run',
      status: o.status,
      metricsSummary: o.metricsSummary,
      runRecord: o.runRecord,
    });

  const handleElectronics = (o: ElectronicsOutcomePayload) =>
    onLogLabOutcome({
      title: o.summary,
      artifactType: 'Breadboard Circuit',
      status: o.status,
      metricsSummary: o.metricsSummary,
      runRecord: o.runRecord,
    });

  const activeMeta = LAB_OPTIONS.find((l) => l.id === activeLab) || LAB_OPTIONS[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Focused Single-Row Practice Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {activeMeta.label}
          </h1>
          <select
            aria-label="Switch practice studio"
            value={activeLab}
            onChange={(e) => setActiveLab(e.target.value as SimulationId)}
            className="rounded-lg border border-slate-700 bg-[#0C1224] px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
          >
            <optgroup label="Engineering">
              {LAB_OPTIONS.filter((l) => l.group === 'Engineering').map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </optgroup>
            <optgroup label="Creative Studio">
              {LAB_OPTIONS.filter((l) => l.group === 'Creative Studio').map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </optgroup>
          </select>
        </div>

        {onNavigate && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setToolsMenuOpen((v) => !v)}
              aria-expanded={toolsMenuOpen}
              className="px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0C1224] hover:border-slate-600 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Workspaces
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <ContextualPopover
              open={toolsMenuOpen}
              onClose={() => setToolsMenuOpen(false)}
              title="Related Workspaces"
              widthClass="w-72"
            >
              <div className="space-y-1">
                {WORKSPACE_SHORTCUTS.map((w) => {
                  const Icon = w.icon;
                  return (
                    <button
                      key={w.page}
                      type="button"
                      onClick={() => {
                        setToolsMenuOpen(false);
                        onNavigate(w.page);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800/70 flex items-start gap-2.5 cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-cyan-300 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-white">{w.label}</p>
                        <p className="text-[11px] text-slate-400">{w.note}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </ContextualPopover>
          </div>
        )}
      </div>

      {activeLab === 'pcr' && (
        <PcrLab
          initialChallengeId={initialLab === 'pcr' ? initialChallengeId : undefined}
          initialSession={initialSession?.labId === 'pcr' ? initialSession : undefined}
          savedSessions={savedSessions}
          onSaveSession={onSaveSession}
          onDeleteSession={onDeleteSession}
          onCompleteExperiment={handlePcr}
          onAskTutorWithContext={onAskTutorFromLab}
        />
      )}
      {activeLab === 'electronics' && (
        <ElectronicsLab
          initialChallengeId={initialLab === 'electronics' ? initialChallengeId : undefined}
          initialSession={initialSession?.labId === 'electronics' ? initialSession : undefined}
          savedSessions={savedSessions}
          onSaveSession={onSaveSession}
          onDeleteSession={onDeleteSession}
          onCompleteCircuit={handleElectronics}
          onAskTutorWithContext={onAskTutorFromLab}
        />
      )}
      {activeLab === 'drawing' && (
        <CreativeStudio
          savedDrawings={savedDrawings}
          initialArtworkUrl={initialArtworkUrl}
          initialChallengeId={initialLab === 'drawing' ? initialChallengeId : undefined}
          onSaveArtwork={({ title, challengeName, dataUrl, runRecord }) =>
            onLogLabOutcome({
              title,
              artifactType: 'Creative Sketch',
              status: 'Completed',
              challengeName,
              imageDataUrl: dataUrl,
              runRecord,
            })
          }
          onDeleteArtwork={onDeleteArtwork}
          onAskTutorWithContext={onAskTutorFromLab}
        />
      )}
      {activeLab === 'video-editing' && (
        <VideoEditingLab
          onSaveOutcome={(o) =>
            onLogLabOutcome({
              title: o.title,
              artifactType: 'Video Edit Plan',
              status: 'Completed',
              metricsSummary: o.metricsSummary,
              challengeName: o.challengeName,
            })
          }
          onAskTutor={onAskTutorFromLab}
        />
      )}
      {activeLab === 'design-typography' && (
        <DesignTypographyLab
          onSaveOutcome={(o) =>
            onLogLabOutcome({
              title: o.title,
              artifactType: 'Design Layout',
              status: 'Completed',
              metricsSummary: o.metricsSummary,
              challengeName: o.challengeName,
            })
          }
          onAskTutor={onAskTutorFromLab}
        />
      )}
      {activeLab === 'photography' && (
        <PhotographyLab
          onSaveOutcome={(o) =>
            onLogLabOutcome({
              title: o.title,
              artifactType: 'Photography Study',
              status: 'Completed',
              metricsSummary: o.metricsSummary,
              challengeName: o.challengeName,
            })
          }
          onAskTutor={onAskTutorFromLab}
        />
      )}
      {activeLab === 'content-storyboard' && (
        <ContentStoryboardLab
          onSaveOutcome={(o) =>
            onLogLabOutcome({
              title: o.title,
              artifactType: 'Content Storyboard',
              status: 'Completed',
              metricsSummary: o.metricsSummary,
              challengeName: o.challengeName,
            })
          }
          onAskTutor={onAskTutorFromLab}
        />
      )}
    </div>
  );
};
