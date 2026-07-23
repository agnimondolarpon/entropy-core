import type { SVGProps } from 'react';

// Minimal stroke-based icon set matching the spec's line-icon style
// (hamburger, ghost/incognito, plus, mic, send arrow, spark). Kept as
// inline SVG rather than a library so we control weight/proportions
// exactly and avoid an extra dependency for ~6 icons.

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function HamburgerIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export function GhostIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3c-4.4 0-8 3.6-8 8v8.5c0 .4.4.7.8.5l2-1 2 1.2c.3.2.6.2.9 0l2-1.2 2 1.2c.3.2.6.2.9 0l2-1.2 2 1c.4.2.8-.1.8-.5V11c0-4.4-3.6-8-8-8z" />
      <circle cx="9.5" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="11" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function MicIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <line x1="12" y1="18" x2="12" y2="21" />
    </svg>
  );
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="6 11 12 5 18 11" />
    </svg>
  );
}

export function SparkIcon(props: IconProps) {
  // 8-point spark/burst per spec Section 2 — built from two overlapping
  // 4-point stars rather than a generic asterisk, to get the rounded
  // "burst" silhouette the spec describes.
  return (
    <svg {...base} viewBox="0 0 24 24" fill="currentColor" stroke="none" {...props}>
      <path d="M12 1.5c.3 3.6 1.1 6 2.6 7.5 1.5 1.5 3.9 2.3 7.5 2.6-3.6.3-6 1.1-7.5 2.6-1.5 1.5-2.3 3.9-2.6 7.5-.3-3.6-1.1-6-2.6-7.5C7.9 12.7 5.5 11.9 1.9 11.6c3.6-.3 6-1.1 7.5-2.6C10.9 7.5 11.7 5.1 12 1.5z" />
    </svg>
  );
}

export function PaperclipCircleIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M8 12.5l4.5-4.5a2.5 2.5 0 0 1 3.5 3.5l-6 6a4 4 0 0 1-5.5-5.5l6-6" />
    </svg>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M21 15l-5-5-9 9" />
    </svg>
  );
}

export function FolderIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 8h3l2-2h6l2 2h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function DotsHorizontalIcon(props: IconProps) {
  return (
    <svg {...base} fill="currentColor" stroke="none" {...props}>
      <circle cx="5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="19" cy="12" r="1.75" />
    </svg>
  );
}

export function InfoCircleIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="11" x2="12" y2="16" />
      <circle cx="12" cy="8" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PersonCircleIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="10" r="3" />
      <path d="M6.5 18.5a6 6 0 0 1 11 0" />
    </svg>
  );
}

export function DollarCircleIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M9.5 9.5c0-1.4 1.1-2 2.5-2s2.5.7 2.5 2c0 2.5-5 1.5-5 4 0 1.3 1.1 2 2.5 2s2.5-.6 2.5-2" />
    </svg>
  );
}

export function SlidersIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <line x1="6" y1="4" x2="6" y2="20" />
      <line x1="12" y1="4" x2="12" y2="20" />
      <line x1="18" y1="4" x2="18" y2="20" />
      <circle cx="6" cy="9" r="1.75" fill="currentColor" stroke="none" />
      <circle cx="12" cy="15" r="1.75" fill="currentColor" stroke="none" />
      <circle cx="18" cy="7" r="1.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ConnectorsIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M8 12.5l4.5-4.5a2.5 2.5 0 0 1 3.5 3.5l-3 3" />
      <path d="M16 11.5l-4.5 4.5a2.5 2.5 0 0 1-3.5-3.5l3-3" />
    </svg>
  );
}

export function DeviceIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <line x1="11" y1="18" x2="13" y2="18" />
    </svg>
  );
}

export function AaIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      {...props}
    >
      <text
        x="2"
        y="17"
        fontSize="15"
        fontFamily="serif"
        stroke="none"
        fill="currentColor"
      >
        Aa
      </text>
    </svg>
  );
}

export function SoundWaveIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <line x1="4" y1="10" x2="4" y2="14" />
      <line x1="8" y1="6" x2="8" y2="18" />
      <line x1="12" y1="9" x2="12" y2="15" />
      <line x1="16" y1="4" x2="16" y2="20" />
      <line x1="20" y1="9" x2="20" y2="15" />
    </svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    </svg>
  );
}

export function ChainLinkIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="9" width="8" height="6" rx="3" />
      <rect x="13" y="9" width="8" height="6" rx="3" />
      <line x1="9" y1="12" x2="15" y2="12" />
    </svg>
  );
}

export function LogOutIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
      <line x1="12" y1="12" x2="21" y2="12" />
      <polyline points="17 8 21 12 17 16" />
    </svg>
  );
}

export function AndroidRobotIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="6" y="9" width="12" height="9" rx="2" />
      <line x1="6" y1="9" x2="4" y2="6" />
      <line x1="18" y1="9" x2="20" y2="6" />
      <circle cx="9.5" cy="13" r="0.8" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="13" r="0.8" fill="currentColor" stroke="none" />
      <line x1="9" y1="4" x2="9" y2="6" />
      <line x1="15" y1="4" x2="15" y2="6" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6 10v9a1 1 0 0 0 1 1h3v-6h4v6h3a1 1 0 0 0 1-1v-9" />
    </svg>
  );
}

export function BackArrowIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="11 6 5 12 11 18" />
    </svg>
  );
}

export function SpeakerIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <polygon points="4 9 8 9 12 5 12 19 8 15 4 15" />
      <path d="M16 8.5a4 4 0 0 1 0 7" />
    </svg>
  );
}

export function SpeakerOffIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <polygon points="4 9 8 9 12 5 12 19 8 15 4 15" />
      <line x1="16" y1="9" x2="21" y2="14" />
      <line x1="21" y1="9" x2="16" y2="14" />
    </svg>
  );
}
