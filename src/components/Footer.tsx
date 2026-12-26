import React from 'react';
import type { PageId } from '../types/skillverse';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-slate-800/80 bg-[#060914] mt-16">
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
        <div className="space-y-1">
          <div className="text-slate-200 font-semibold" style={{ fontFamily: 'var(--font-display)' }}>
            Skillverse
          </div>
          <p>
            Learn beyond your discipline. Practise beyond your limitations. Grow beyond your degree.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button type="button" onClick={() => onNavigate('explore')} className="hover:text-white cursor-pointer">
            Explore Skills
          </button>
          <button type="button" onClick={() => onNavigate('labs')} className="hover:text-white cursor-pointer">
            Simulation Labs
          </button>
          <button type="button" onClick={() => onNavigate('companion')} className="hover:text-white cursor-pointer">
            AI Companion
          </button>
          <button type="button" onClick={() => onNavigate('portfolio')} className="hover:text-white cursor-pointer">
            Portfolio
          </button>
        </div>
      </div>
    </footer>
  );
};
