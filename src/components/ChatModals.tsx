'use client';

import { useEffect, useState } from 'react';

interface RenameModalProps {
  open: boolean;
  currentTitle: string;
  onCancel: () => void;
  onConfirm: (newTitle: string) => void;
}

export function RenameModal({
  open,
  currentTitle,
  onCancel,
  onConfirm,
}: RenameModalProps) {
  const [value, setValue] = useState(currentTitle);

  useEffect(() => {
    if (open) setValue(currentTitle);
  }, [open, currentTitle]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-base-card p-5">
        <h2 className="mb-3 text-base font-medium text-text-primary">
          Rename chat
        </h2>
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          maxLength={100}
          className="w-full rounded-xl bg-base-card-hover px-3.5 py-2.5 text-[15px] text-text-primary focus:outline-none"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-pill px-4 py-2 text-sm font-medium text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const trimmed = value.trim();
              if (trimmed) onConfirm(trimmed);
            }}
            disabled={!value.trim()}
            className="rounded-pill bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

interface ShareModalProps {
  open: boolean;
  shareUrl: string | null;
  loading: boolean;
  onClose: () => void;
}

export function ShareModal({
  open,
  shareUrl,
  loading,
  onClose,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) setCopied(false);
  }, [open]);

  if (!open) return null;

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      // Clipboard API can fail (permissions, insecure context) — the
      // link is still selectable text in the input below as a fallback,
      // so this isn't a dead end for the user.
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-base-card p-5">
        <h2 className="mb-3 text-base font-medium text-text-primary">
          Share chat
        </h2>
        {loading ? (
          <p className="text-sm text-text-secondary">Generating link…</p>
        ) : shareUrl ? (
          <>
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-xl bg-base-card-hover px-3.5 py-2.5 text-sm text-text-primary focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="mt-3 w-full rounded-pill bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg"
            >
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </>
        ) : (
          <p className="text-sm text-warn">
            Couldn&rsquo;t generate a link. Please try again.
          </p>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-pill px-4 py-2 text-sm font-medium text-text-secondary"
        >
          Close
        </button>
      </div>
    </div>
  );
}

interface DeleteConfirmModalProps {
  open: boolean;
  chatTitle: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  open,
  chatTitle,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-base-card p-5">
        <h2 className="mb-2 text-base font-medium text-text-primary">
          Delete chat?
        </h2>
        <p className="mb-4 text-sm text-text-secondary">
          &ldquo;{chatTitle}&rdquo; will be permanently deleted. This
          can&rsquo;t be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-pill px-4 py-2 text-sm font-medium text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-pill bg-warn px-4 py-2 text-sm font-medium text-text-primary"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

interface LogoutConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmModal({
  open,
  onCancel,
  onConfirm,
}: LogoutConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-base-card p-5">
        <h2 className="mb-2 text-base font-medium text-text-primary">
          Log out?
        </h2>
        <p className="mb-4 text-sm text-text-secondary">
          You&rsquo;ll need to sign in again to access your chats.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-pill px-4 py-2 text-sm font-medium text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-pill bg-warn px-4 py-2 text-sm font-medium text-text-primary"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

interface ProjectOption {
  id: string;
  name: string;
}

interface AddToProjectModalProps {
  open: boolean;
  projects: ProjectOption[] | null; // null while loading
  currentProjectId: string | null;
  onClose: () => void;
  onSelect: (projectId: string | null) => void;
  onCreateNew: () => void;
}

export function AddToProjectModal({
  open,
  projects,
  currentProjectId,
  onClose,
  onSelect,
  onCreateNew,
}: AddToProjectModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-base-card p-5">
        <h2 className="mb-3 text-base font-medium text-text-primary">
          Add to project
        </h2>

        {projects === null ? (
          <p className="py-4 text-center text-sm text-text-secondary">
            Loading…
          </p>
        ) : projects.length === 0 ? (
          <p className="py-4 text-center text-sm text-text-secondary">
            You don&rsquo;t have any projects yet.
          </p>
        ) : (
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {currentProjectId && (
              <li>
                <button
                  type="button"
                  onClick={() => onSelect(null)}
                  className="block w-full rounded-xl px-3 py-2.5 text-left text-sm text-warn hover:bg-base-card-hover"
                >
                  Remove from current project
                </button>
              </li>
            )}
            {projects.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelect(p.id)}
                  className={`block w-full truncate rounded-xl px-3 py-2.5 text-left text-sm hover:bg-base-card-hover ${
                    p.id === currentProjectId ? 'text-accent' : 'text-text-primary'
                  }`}
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={onCreateNew}
          className="mt-3 w-full rounded-pill bg-base-card-hover px-4 py-2.5 text-sm font-medium text-text-primary"
        >
          + New project
        </button>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 w-full rounded-pill px-4 py-2 text-sm font-medium text-text-secondary"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
