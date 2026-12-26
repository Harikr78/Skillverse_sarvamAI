import React, { useEffect, useRef } from 'react';
import { ChevronDown, Info, X } from 'lucide-react';

interface ContextualDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: React.ReactNode;
  side?: 'right' | 'left';
}

export const ContextualDrawer: React.FC<ContextualDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-md',
  children,
  side = 'right',
}) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      lastFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label={`Close ${title}`}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px] cursor-pointer"
      />
      <div
        className={`relative z-10 h-full w-full ${widthClass} bg-[#0B1124] border-slate-800 shadow-2xl flex flex-col ${
          side === 'right' ? 'ml-auto border-l' : 'mr-auto border-r'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{subtitle}</p>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
};

interface ContextualPopoverProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  align?: 'left' | 'right';
  widthClass?: string;
  children: React.ReactNode;
}

export const ContextualPopover: React.FC<ContextualPopoverProps> = ({
  open,
  onClose,
  title,
  align = 'right',
  widthClass = 'w-72',
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => {
      window.addEventListener('mousedown', onClickOutside);
    }, 0);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={title || 'Details'}
      className={`absolute top-full mt-2 z-50 ${
        align === 'right' ? 'right-0' : 'left-0'
      } ${widthClass} rounded-xl border border-slate-700/80 bg-[#0B1124] shadow-2xl overflow-hidden`}
    >
      {title && (
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popover"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div className="p-3.5 max-h-[70vh] overflow-y-auto">{children}</div>
    </div>
  );
};

interface ExpandableSectionProps {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export const ExpandableSection: React.FC<ExpandableSectionProps> = ({
  title,
  subtitle,
  defaultOpen = false,
  children,
}) => {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0C1224] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
      >
        <div>
          <p className="text-sm font-medium text-white">{title}</p>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && <div className="px-4 pb-4 pt-1 border-t border-slate-800/80">{children}</div>}
    </div>
  );
};

interface InfoTipProps {
  label: string;
  text: string;
}

export const InfoTip: React.FC<InfoTipProps> = ({ label, text }) => {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-expanded={open}
        className="p-1 rounded text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      <ContextualPopover open={open} onClose={() => setOpen(false)} title={label} widthClass="w-72">
        <p className="text-xs text-slate-300 leading-relaxed">{text}</p>
      </ContextualPopover>
    </div>
  );
};
