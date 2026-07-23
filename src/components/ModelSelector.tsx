'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDownIcon } from './icons';
import { MODELS } from '@/lib/models';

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
          className="absolute bottom-full left-0 mb-2 w-52 overflow-hidden rounded-2xl border border-base-border bg-base-card shadow-xl"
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
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-base-card-hover ${
                m.id === value ? 'text-accent' : 'text-text-primary'
              }`}
            >
              {m.label}
              {m.preview && (
                <span className="rounded-pill bg-base-card-hover px-2 py-0.5 text-[10px] font-medium text-text-secondary">
                  Preview
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ModelSelector;
