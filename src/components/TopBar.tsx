'use client';

import { HamburgerIcon, GhostIcon, PlusIcon, DotsHorizontalIcon } from './icons';

interface TopBarProps {
  onOpenNav: () => void;
  hasActiveChat: boolean;
  incognito: boolean;
  onToggleIncognito: () => void;
  onNewChat: () => void;
  onOpenOverflow: () => void;
  overflowSlot?: React.ReactNode; // the OverflowMenu itself, positioned by the caller
}

export function TopBar({
  onOpenNav,
  hasActiveChat,
  incognito,
  onToggleIncognito,
  onNewChat,
  onOpenOverflow,
  overflowSlot,
}: TopBarProps) {
  return (
    <div className="flex shrink-0 items-center justify-between bg-base-bg px-4 py-3">
      {/* Hamburger stays in the same top-left position in both states,
          per spec ("The hamburger icon on the top-left stays exactly
          where it was."). */}
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open menu"
        className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
      >
        <HamburgerIcon className="h-5 w-5" />
      </button>

      {hasActiveChat ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onNewChat}
            aria-label="Start new chat"
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
          >
            <PlusIcon className="h-5 w-5" />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={onOpenOverflow}
              aria-label="Chat options"
              className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
            >
              <DotsHorizontalIcon className="h-5 w-5" />
            </button>
            {overflowSlot}
          </div>
        </div>
      ) : (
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
      )}
    </div>
  );
}

export default TopBar;
