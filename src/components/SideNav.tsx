'use client';

import { useEffect, useState } from 'react';
import { GhostIcon, FolderIcon, PlusIcon } from './icons';

export interface RecentChat {
  id: string;
  title: string;
  starred: boolean;
  updatedAt: string;
}

interface SideNavProps {
  open: boolean;
  onClose: () => void;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
  onOpenProjects: () => void;
  onOpenLibrary: () => void;
  incognito: boolean;
  onToggleIncognito: () => void;
  activeChatId: string | null;
  userInitial: string;
  refreshKey: number; // bump this to force a Recents re-fetch (e.g. after send/delete)
}

// Two-overlapping-speech-bubbles / open-tray / two-overlapping-rounded-
// shapes icons per spec Section 4. Small enough to keep inline here
// rather than adding three more entries to icons.tsx for nav-only use.
function ChatsNavIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M4 6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-6l-4 3v-3H6a2 2 0 0 1-2-2V6z" />
      <path d="M11 17v.5A2.5 2.5 0 0 0 13.5 20H16l3 2.2V20a2.5 2.5 0 0 0 2-2.45V13" />
    </svg>
  );
}

function LibraryNavIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="3" y="6" width="12" height="12" rx="3" />
      <rect x="9" y="4" width="12" height="12" rx="3" opacity="0.5" />
    </svg>
  );
}

export function SideNav({
  open,
  onClose,
  onSelectChat,
  onNewChat,
  onOpenSettings,
  onOpenProjects,
  onOpenLibrary,
  incognito,
  onToggleIncognito,
  activeChatId,
  userInitial,
  refreshKey,
}: SideNavProps) {
  const [recents, setRecents] = useState<RecentChat[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function loadRecents() {
      setLoading(true);
      try {
        const res = await fetch('/api/chats');
        const data = await res.json();
        if (!cancelled && res.ok) {
          setRecents(data.chats ?? []);
        }
      } catch {
        // Recents failing to load shouldn't block the rest of the nav —
        // the list just stays empty, same as "no chats yet".
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRecents();
    return () => {
      cancelled = true;
    };
  }, [open, refreshKey]);

  return (
    <>
      {/* Backdrop — dims the previous screen, visible at the right edge
          per spec ("stays dimly visible at the right edge"). */}
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed inset-y-0 left-0 z-50 flex w-[85%] max-w-xs flex-col bg-base-bg transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <span className="font-serif text-lg font-semibold text-text-primary">
            Entropy Core
          </span>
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

        <nav className="flex flex-col px-2">
          <NavItem
            Icon={ChatsNavIcon}
            label="Chats"
            active
            onClick={onClose}
          />
          <NavItem
            Icon={FolderIcon}
            label="Projects"
            onClick={() => {
              onClose();
              onOpenProjects();
            }}
          />
          <NavItem
            Icon={LibraryNavIcon}
            label="Library"
            onClick={() => {
              onClose();
              onOpenLibrary();
            }}
          />
        </nav>

        <div className="mx-4 my-3 border-t border-base-border" />

        <div className="flex-1 overflow-y-auto px-4">
          <p className="mb-2 text-xs font-medium text-text-secondary">
            Recents
          </p>
          {loading && recents.length === 0 ? (
            <p className="py-2 text-sm text-text-secondary">Loading…</p>
          ) : recents.length === 0 ? (
            <p className="py-2 text-sm text-text-secondary">
              No conversations yet.
            </p>
          ) : (
            <ul className="space-y-3.5 pb-4">
              {recents.map((chat) => (
                <li key={chat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChat(chat.id);
                      onClose();
                    }}
                    className={`block w-full truncate text-left text-[15px] ${
                      chat.id === activeChatId
                        ? 'text-accent'
                        : 'text-text-primary'
                    }`}
                  >
                    {chat.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-base-border px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              aria-label="Open Settings"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-base-card-hover text-sm font-medium text-text-primary transition-colors hover:bg-base-border"
            >
              {userInitial}
            </button>
            {/* Hardcoded to "Free" for now — no billing/plan data exists
                yet (Billing card is a placeholder). A real `plan` field
                and dynamic Pro/Plus label come later per a separate
                instruction. */}
            <span className="rounded-pill bg-base-card-hover px-2.5 py-1 text-xs font-medium text-text-secondary">
              Free
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex items-center gap-1.5 rounded-pill bg-text-primary px-4 py-2 text-sm font-medium text-base-bg"
          >
            <PlusIcon className="h-4 w-4" />
            New chat
          </button>
        </div>
      </aside>
    </>
  );
}

function NavItem({
  Icon,
  label,
  active,
  onClick,
}: {
  Icon: (props: React.SVGProps<SVGSVGElement>) => React.JSX.Element;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors ${
        active ? 'text-accent' : 'text-text-primary hover:bg-base-card'
      }`}
    >
      <Icon className="h-5 w-5" />
      {label}
    </button>
  );
}

export default SideNav;
