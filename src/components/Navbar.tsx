import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Cloud,
  CloudOff,
  Compass,
  FolderKanban,
  Home,
  LineChart,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Microscope,
  Settings,
  User as UserIcon,
  Wrench,
  FileSearch,
  Target,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { SyncState } from '../services/cloudSync';
import type { LearnerProfile, PageId } from '../types/skillverse';
import { ContextualDrawer, ContextualPopover } from './LayeredUI';

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  actionPage?: PageId;
  tone?: 'info' | 'warning' | 'success';
}

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  profile: LearnerProfile | null;
  authUser: User | null;
  syncState: SyncState;
  notifications: NotificationItem[];
  onSignIn?: () => void;
  onSignOut?: () => void;
}

const PRIMARY_DESTINATIONS: Array<{
  id: PageId;
  label: string;
  description: string;
  icon: React.FC<{ className?: string }>;
  matches?: PageId[];
}> = [
  { id: 'dashboard', label: 'Home', description: 'Your focus hub & next step', icon: Home },
  {
    id: 'explore',
    label: 'Learn',
    description: '28 structured courses across 4 worlds',
    icon: BookOpen,
    matches: ['skill-detail'],
  },
  {
    id: 'labs',
    label: 'Practice',
    description: 'Focused virtual labs & creative studios',
    icon: Microscope,
  },
  {
    id: 'companion',
    label: 'AI Tutor',
    description: 'Multilingual instructor & voice tutor',
    icon: MessageSquare,
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    description: 'Saved projects, runs & visual evidence',
    icon: FolderKanban,
  },
  {
    id: 'progress',
    label: 'My Progress',
    description: 'Activity, time spent, saved sessions & gaps',
    icon: LineChart,
  },
  {
    id: 'settings',
    label: 'Profile & Settings',
    description: 'Preferences, language, sync & data controls',
    icon: Settings,
    matches: ['onboarding'],
  },
];

const CONTEXTUAL_WORKSPACES: Array<{
  id: PageId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'missions', label: 'Missions', icon: Target },
  { id: 'instruments', label: 'Instruments', icon: Compass },
  { id: 'forge', label: 'Project Forge', icon: Wrench },
  { id: 'vision', label: 'Document Vision', icon: FileSearch },
];

const PAGE_LABELS: Record<PageId, string> = {
  landing: 'Welcome',
  onboarding: 'Setup Profile',
  dashboard: 'Home',
  explore: 'Learn',
  'skill-detail': 'Course Workspace',
  missions: 'Mission Control',
  instruments: 'Instrument Explorer',
  forge: 'Project Forge',
  vision: 'Document Vision',
  labs: 'Practice Studio',
  companion: 'AI Tutor',
  portfolio: 'Portfolio',
  progress: 'My Progress',
  settings: 'Profile & Settings',
};

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  profile,
  authUser,
  syncState,
  notifications,
  onSignIn,
  onSignOut,
}) => {
  const [navOpen, setNavOpen] = useState(false);
  const [activePopover, setActivePopover] = useState<'none' | 'notifications' | 'account'>('none');

  const go = (page: PageId) => {
    setNavOpen(false);
    setActivePopover('none');
    onNavigate(page);
  };

  const togglePopover = (target: 'notifications' | 'account') => {
    setNavOpen(false);
    setActivePopover((prev) => (prev === target ? 'none' : target));
  };

  const displayName = authUser?.displayName || profile?.name || '';
  const initial = displayName ? displayName.trim()[0].toUpperCase() : '';

  const renderSyncBadge = () => {
    if (syncState === 'syncing') {
      return (
        <span
          className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-cyan-300"
          title="Saving changes to cloud"
        >
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Saving
        </span>
      );
    }
    if (syncState === 'synced') {
      return (
        <span
          className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-emerald-300"
          title="Synced to your account"
        >
          <Cloud className="w-3.5 h-3.5" />
          Synced
        </span>
      );
    }
    if (syncState === 'error') {
      return (
        <button
          type="button"
          onClick={() => go('settings')}
          className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-rose-300 hover:underline cursor-pointer"
          title="Cloud sync paused — open settings"
        >
          <CloudOff className="w-3.5 h-3.5" />
          Sync issue
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => togglePopover('account')}
        className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
        title="Stored on this device only — sign in to sync"
      >
        <CloudOff className="w-3.5 h-3.5" />
        Local only
      </button>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070B19]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          {/* Left: Hamburger + Brand + Current Section */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActivePopover('none');
                setNavOpen(true);
              }}
              aria-label="Open navigation menu"
              aria-expanded={navOpen}
              className="p-2 -ml-1 rounded-lg border border-transparent hover:border-slate-700 hover:bg-slate-800/60 text-slate-200 transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => go(profile || authUser ? 'dashboard' : 'landing')}
              className="text-lg sm:text-xl font-bold tracking-tight text-white hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Skillverse
            </button>

            <span className="hidden sm:inline text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-sm text-slate-300 truncate font-medium">
              {PAGE_LABELS[currentPage]}
            </span>
          </div>

          {/* Right: Sync indicator + Notifications + User avatar menu */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {renderSyncBadge()}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover('notifications')}
                aria-label="Notifications"
                aria-expanded={activePopover === 'notifications'}
                className="relative p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400" />
                )}
              </button>

              <ContextualPopover
                open={activePopover === 'notifications'}
                onClose={() => setActivePopover('none')}
                title="Notifications"
                widthClass="w-80"
              >
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    You&apos;re all caught up. Updates appear here when you have paused sessions,
                    assessment feedback, or sync alerts.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {notifications.map((n) => (
                      <li
                        key={n.id}
                        className="rounded-lg border border-slate-800 bg-[#070B19] p-3 space-y-1"
                      >
                        <p
                          className={`text-xs font-medium ${
                            n.tone === 'warning'
                              ? 'text-amber-300'
                              : n.tone === 'success'
                                ? 'text-emerald-300'
                                : 'text-slate-100'
                          }`}
                        >
                          {n.title}
                        </p>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{n.detail}</p>
                        {n.actionPage && (
                          <button
                            type="button"
                            onClick={() => go(n.actionPage!)}
                            className="text-[11px] text-cyan-300 hover:underline pt-0.5 cursor-pointer"
                          >
                            Open →
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </ContextualPopover>
            </div>

            {/* User Profile / Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover('account')}
                aria-label="Account and profile menu"
                aria-expanded={activePopover === 'account'}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-slate-800 hover:border-slate-600 bg-[#0C1224] text-xs text-slate-200 transition-colors cursor-pointer"
              >
                {authUser?.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={displayName || 'User'}
                    className="w-6 h-6 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : initial ? (
                  <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-200 font-semibold flex items-center justify-center text-[11px]">
                    {initial}
                  </span>
                ) : (
                  <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center">
                    <UserIcon className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="hidden md:inline max-w-[110px] truncate">
                  {displayName ? displayName.split(' ')[0] : 'Account'}
                </span>
              </button>

              <ContextualPopover
                open={activePopover === 'account'}
                onClose={() => setActivePopover('none')}
                title={displayName || 'Learner Account'}
                widthClass="w-72"
              >
                <div className="space-y-3 text-xs">
                  {authUser ? (
                    <div className="rounded-lg bg-[#070B19] border border-slate-800 p-2.5 space-y-0.5">
                      <p className="text-slate-200 font-medium truncate">{authUser.displayName}</p>
                      <p className="text-[11px] text-slate-400 truncate">{authUser.email}</p>
                      <p className="text-[11px] text-emerald-300 pt-0.5">
                        Cloud sync active (Google account)
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-[#070B19] border border-slate-800 p-2.5 space-y-1.5">
                      <p className="text-slate-300 leading-relaxed">
                        Sign in with Google to save sessions, progress, notes, and profile across
                        devices.
                      </p>
                      {onSignIn && (
                        <button
                          type="button"
                          onClick={() => {
                            setActivePopover('none');
                            onSignIn();
                          }}
                          className="w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          Sign in with Google
                        </button>
                      )}
                    </div>
                  )}

                  <div className="border-t border-slate-800 pt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => go('progress')}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-white flex items-center gap-2 cursor-pointer"
                    >
                      <LineChart className="w-3.5 h-3.5 text-cyan-300" />
                      My Progress
                    </button>
                    <button
                      type="button"
                      onClick={() => go('settings')}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-cyan-300" />
                      Profile & Settings
                    </button>
                    {authUser && onSignOut && (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePopover('none');
                          onSignOut();
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg text-rose-300 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign out
                      </button>
                    )}
                  </div>
                </div>
              </ContextualPopover>
            </div>
          </div>
        </div>
      </header>

      {/* Primary Global Hamburger Navigation Drawer */}
      <ContextualDrawer
        open={navOpen}
        onClose={() => setNavOpen(false)}
        title="Skillverse"
        subtitle={
          profile
            ? `${profile.discipline} · ${profile.level}`
            : 'Choose where you want to learn'
        }
        side="left"
        widthClass="max-w-xs"
      >
        <nav aria-label="Main navigation" className="space-y-6">
          <div className="space-y-1">
            {PRIMARY_DESTINATIONS.map((item) => {
              const Icon = item.icon;
              const active =
                currentPage === item.id || (item.matches?.includes(currentPage) ?? false);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg flex items-start gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/12 text-white border border-cyan-500/30'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      active ? 'text-cyan-300' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-tight">{item.label}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-2">
            <p className="px-3 text-[11px] font-medium text-slate-500">
              Engineering Workspaces
            </p>
            <div className="space-y-0.5">
              {CONTEXTUAL_WORKSPACES.map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-800 text-cyan-200'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </ContextualDrawer>
    </>
  );
};
