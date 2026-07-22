'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDownIcon } from './icons';

// Placeholder model list — wired to the real Grok API in Step 5. Kept
// here as a simple constant so the UI is fully functional (switching
// updates the pill) even before the backend call exists.
const MODELS = [
  { id: 'grok-beta', label: 'Grok' },
  { id: 'grok-beta-fast', label: 'Grok Fast' },
] as const;

interface ModelSelectorProps {
  value: string;
  onChange: (modelId: string) => void;
}

export function ModelSelector({ value, onChange }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = MODELS.find((m) => m.id === value) ?? MODELS[0];

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-pill bg-base-card px-3.5 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-base-card-hover"
      >
        {current.label}
        <ChevronDownIcon className="h-3.5 w-3.5 text-text-secondary" />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute bottom-full left-0 mb-2 w-40 overflow-hidden rounded-2xl border border-base-border bg-base-card shadow-xl"
        >
          {MODELS.map((m) => (
            <button
              key={m.id}
              role="option"
              aria-selected={m.id === value}
              type="button"
              onClick={() => {
                onChange(m.id);
                setOpen(false);
              }}
              className={`flex w-full items-center px-4 py-2.5 text-left text-sm transition-colors hover:bg-base-card-hover ${
                m.id === value ? 'text-accent' : 'text-text-primary'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ModelSelector;
