'use client';

const OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: 'serif', label: 'Serif' },
  { value: 'monospace', label: 'Monospace' },
  { value: 'dyslexic', label: 'Dyslexia-friendly' },
] as const;

interface FontStylePickerProps {
  value: string;
  onChange: (value: string) => void;
}

export function FontStylePicker({ value, onChange }: FontStylePickerProps) {
  return (
    <div className="flex flex-wrap gap-2 py-2">
      {OPTIONS.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              onChange(opt.value);
              document.documentElement.setAttribute(
                'data-font-style',
                opt.value
              );
            }}
            className={`rounded-pill px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selected
                ? 'bg-accent text-accent-fg'
                : 'bg-base-card-hover text-text-primary'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default FontStylePicker;
