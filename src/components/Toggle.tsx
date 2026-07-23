'use client';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

const TRACK_WIDTH = 48;
const TRACK_HEIGHT = 28;
const CIRCLE_SIZE = 20;
const PADDING = 4;

export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      style={{
        position: 'relative',
        width: `${TRACK_WIDTH}px`,
        height: `${TRACK_HEIGHT}px`,
        flexShrink: 0,
        borderRadius: `${TRACK_HEIGHT}px`,
        backgroundColor: checked ? 'var(--accent, #E8935A)' : '#2A2A2E',
        transition: 'background-color 150ms ease',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: `${PADDING}px`,
          left: `${PADDING}px`,
          width: `${CIRCLE_SIZE}px`,
          height: `${CIRCLE_SIZE}px`,
          borderRadius: '9999px',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
          transform: checked
            ? `translateX(${TRACK_WIDTH - CIRCLE_SIZE - PADDING * 2}px)`
            : 'translateX(0px)',
          transition: 'transform 150ms ease',
        }}
      />
    </button>
  );
}

export default Toggle;
