import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { LearnerProfile, PageId } from '../types/skillverse';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  profile: LearnerProfile | null;
}

const NAV_LINKS: Array<{ id: PageId; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'explore', label: 'Explore' },
  { id: 'missions', label: 'Missions' },
  { id: 'instruments', label: 'Instruments' },
  { id: 'forge', label: 'Forge' },
  { id: 'labs', label: 'Labs' },
  { id: 'vision', label: 'Vision' },
  { id: 'companion', label: 'AI Tutor' },
  { id: 'portfolio', label: 'Portfolio' },
];

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate, profile }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070B19]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => go('landing')}
          className="text-xl font-bold tracking-tight text-white hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Skillverse
        </button>

        {/* Zone 2: Concise single-line workspace links */}
        <nav className="hidden lg:flex items-center gap-4 text-[13px] font-medium">
          {NAV_LINKS.map((link) => {
            const active =
              currentPage === link.id || (currentPage === 'skill-detail' && link.id === 'explore');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {link.label}
                {active && (
                  <span className="block h-[2px] w-full bg-cyan-400 absolute bottom-0 left-0 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden lg:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => go(profile ? 'onboarding' : 'onboarding')}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {profile ? profile.name.split(' ')[0] : 'Get Started'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#0B1124] px-6 py-4 space-y-1">
          {NAV_LINKS.map((link) => {
            const active = currentPage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className={`w-full text-left py-2.5 text-sm font-medium border-b border-slate-800/60 cursor-pointer ${
                  active ? 'text-cyan-300' : 'text-slate-300'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          <div className="pt-3">
            <button
              type="button"
              onClick={() => go('onboarding')}
              className="w-full py-2.5 rounded-lg bg-cyan-500 text-slate-950 text-sm font-semibold cursor-pointer"
            >
              {profile ? `Edit Profile (${profile.name})` : 'Get Started'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
