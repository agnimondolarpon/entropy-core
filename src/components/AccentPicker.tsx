'use client';

const SWATCHES = [
  { name: 'Signal Amber', hex: '#E8935A' },
  { name: 'Electric Blue', hex: '#3B82F6' },
  { name: 'Emerald Green', hex: '#10B981' },
  { name: 'Violet Purple', hex: '#8B5CF6' },
  { name: 'Crimson Red', hex: '#EF4444' },
  { name: 'Cyan Teal', hex: '#14B8A6' },
];

// Picks a readable foreground color for text/icons drawn on top of the
// accent fill (e.g. the send button's arrow, the star icon inside a
// filled toggle). Simple luminance check rather than a fixed light/dark
// per swatch, since a couple of these six colors are borderline either
// way and this keeps it correct if the palette ever expands.
function readableForegroundFor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1A1207' : '#FFFFFF';
}

interface AccentPickerProps {
  value: string;
  onChange: (hex: string) => void;
}

export function AccentPicker({ value, onChange }: AccentPickerProps) {
  return (
    <div
      className="grid grid-cols-6 gap-3 py-2"
      role="radiogroup"
      aria-label="Accent color"
    >
      {SWATCHES.map((swatch) => {
        const selected = swatch.hex.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={swatch.hex}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={swatch.name}
            title={swatch.name}
            onClick={() => {
              onChange(swatch.hex);
              // Applied immediately so the picker feels live — the
              // caller still persists this to /api/settings separately.
              document.documentElement.style.setProperty(
                '--accent',
                swatch.hex
              );
              document.documentElement.style.setProperty(
                '--accent-fg',
                readableForegroundFor(swatch.hex)
              );
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full transition-all"
            style={{
              backgroundColor: swatch.hex,
              boxShadow: selected ? `0 0 0 2px ${swatch.hex}` : undefined,
            }}
          >
            {selected && (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke={readableForegroundFor(swatch.hex)}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default AccentPicker;
