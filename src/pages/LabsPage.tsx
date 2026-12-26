import React, { useState } from 'react';
import { PcrLab, type PcrOutcomePayload } from '../components/simulations/PcrLab';
import {
  ElectronicsLab,
  type ElectronicsOutcomePayload,
} from '../components/simulations/ElectronicsLab';
import { CreativeStudio } from '../components/simulations/CreativeStudio';
import type { SimulationContextSnapshot, SimulationRunRecord } from '../simulation/types';
import type { PortfolioProject, SimulationId } from '../types/skillverse';

interface LabsPageProps {
  initialLab?: SimulationId;
  initialChallengeId?: string;
  initialArtworkUrl?: string | null;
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
}

const LAB_TABS: Array<{ id: SimulationId; label: string }> = [
  { id: 'pcr', label: 'Biotech: PCR Lab' },
  { id: 'electronics', label: 'Electronics: Breadboard' },
  { id: 'drawing', label: 'Creative Digital Studio' },
];

export const LabsPage: React.FC<LabsPageProps> = ({
  initialLab = 'pcr',
  initialChallengeId,
  initialArtworkUrl,
  savedDrawings,
  onLogLabOutcome,
  onDeleteArtwork,
  onAskTutorFromLab,
}) => {
  const [activeLab, setActiveLab] = useState<SimulationId>(initialLab);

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

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Virtual simulation engine
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Stateful 2D workspaces driven by deterministic rules—operate instruments, troubleshoot
            realistic faults, evaluate your challenges, and connect live context to Sarvam AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0C1224] border border-slate-800 w-fit">
          {LAB_TABS.map((tab) => {
            const active = activeLab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveLab(tab.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeLab === 'pcr' && (
        <PcrLab
          initialChallengeId={initialLab === 'pcr' ? initialChallengeId : undefined}
          onCompleteExperiment={handlePcr}
          onAskTutorWithContext={onAskTutorFromLab}
        />
      )}
      {activeLab === 'electronics' && (
        <ElectronicsLab
          initialChallengeId={initialLab === 'electronics' ? initialChallengeId : undefined}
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
    </div>
  );
};
