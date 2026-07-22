'use client';

import { useEffect, useRef } from 'react';

interface OverflowMenuProps {
  open: boolean;
  onClose: () => void;
  starred: boolean;
  onShare: () => void;
  onRename: () => void;
  onAddToProject: () => void;
  onToggleStar: () => void;
  onDelete: () => void;
}

export function OverflowMenu({
  open,
  onClose,
  starred,
  onShare,
  onRename,
  onAddToProject,
  onToggleStar,
  onDelete,
}: OverflowMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open, onClose]);

  if (!open) return null;

  const items = [
    { key: 'share', label: 'Share', action: onShare, destructive: false },
    { key: 'rename', label: 'Rename', action: onRename, destructive: false },
    {
      key: 'project',
      label: 'Add to project',
      action: onAddToProject,
      destructive: false,
    },
    {
      key: 'star',
      label: starred ? 'Unstar' : 'Star',
      action: onToggleStar,
      destructive: false,
    },
    { key: 'delete', label: 'Delete', action: onDelete, destructive: true },
  ] as const;

  return (
    <div
      ref={menuRef}
      role="menu"
      className="absolute right-0 top-full z-30 mt-1 w-48 overflow-hidden rounded-2xl border border-base-border bg-base-card shadow-xl"
    >
      {items.map((item) => (
        <button
          key={item.key}
          role="menuitem"
          type="button"
          onClick={() => {
            item.action();
            onClose();
          }}
          className={`block w-full px-4 py-3 text-left text-sm transition-colors hover:bg-base-card-hover ${
            item.destructive ? 'text-warn' : 'text-text-primary'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export default OverflowMenu;
