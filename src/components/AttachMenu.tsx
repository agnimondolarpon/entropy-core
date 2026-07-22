'use client';

import { useEffect, useRef } from 'react';
import {
  PaperclipCircleIcon,
  ImageIcon,
  FolderIcon,
  CameraIcon,
} from './icons';

interface AttachMenuProps {
  open: boolean;
  onClose: () => void;
  onSelectFile: () => void;
  onSelectImage: () => void;
  onSelectProject: () => void;
  onSelectCamera: () => void;
}

const items = [
  { key: 'file', label: 'Add file', Icon: PaperclipCircleIcon },
  { key: 'image', label: 'Add photo', Icon: ImageIcon },
  { key: 'project', label: 'Add to project', Icon: FolderIcon },
  { key: 'camera', label: 'Camera', Icon: CameraIcon },
] as const;

export function AttachMenu({
  open,
  onClose,
  onSelectFile,
  onSelectImage,
  onSelectProject,
  onSelectCamera,
}: AttachMenuProps) {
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

  const handlers: Record<(typeof items)[number]['key'], () => void> = {
    file: onSelectFile,
    image: onSelectImage,
    project: onSelectProject,
    camera: onSelectCamera,
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      className="absolute bottom-full left-0 mb-2 w-52 overflow-hidden rounded-2xl border border-base-border bg-base-card shadow-xl"
    >
      {items.map(({ key, label, Icon }) => (
        <button
          key={key}
          role="menuitem"
          type="button"
          onClick={() => {
            handlers[key]();
            onClose();
          }}
          className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-text-primary transition-colors hover:bg-base-card-hover"
        >
          <Icon className="h-4 w-4 text-text-secondary" />
          {label}
        </button>
      ))}
    </div>
  );
}

export default AttachMenu;
