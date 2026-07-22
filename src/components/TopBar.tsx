'use client';

import { HamburgerIcon, GhostIcon } from './icons';

interface TopBarProps {
  onOpenNav: () => void;
  incognito: boolean;
  onToggleIncognito: () => void;
}

export function TopBar({ onOpenNav, incognito, onToggleIncognito }: TopBarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open menu"
        className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
      >
        <HamburgerIcon className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onToggleIncognito}
        aria-label="Toggle incognito chat"
        aria-pressed={incognito}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
          incognito
            ? 'bg-accent text-accent-fg'
            : 'text-text-primary hover:bg-base-card'
        }`}
      >
        <GhostIcon className="h-5 w-5" />
      </button>
    </div>
  );
}

export default TopBar;
