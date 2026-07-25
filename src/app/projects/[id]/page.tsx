'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BackArrowIcon, DotsHorizontalIcon } from '@/components/icons';
import { RenameModal, DeleteConfirmModal } from '@/components/ChatModals';

interface ProjectChat {
  id: string;
  title: string;
  starred: boolean;
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next.js 15 passes params as a Promise even in client components.
  // The React 19 `use()` hook would unwrap it directly, but this
  // project runs React 18.3.1, so it's resolved the React-18-compatible
  // way instead: awaited in an effect and stored in state.
  const [id, setId] = useState<string | null>(null);
  const router = useRouter();

  const [name, setName] = useState('');
  const [chats, setChats] = useState<ProjectChat[] | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    params.then((p) => setId(p.id));
  }, [params]);

  useEffect(() => {
    if (!id) return; // params Promise hasn't resolved yet
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function load() {
    try {
      const res = await fetch(`/api/projects/${id}`);
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Could not load project.');
      setName(data.project.name);
      setChats(data.chats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load project.');
    }
  }

  async function handleRename(newName: string) {
    setRenameOpen(false);
    const previous = name;
    setName(newName);
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setName(previous);
      setError('Could not rename project.');
    }
  }

  async function handleDelete() {
    setDeleteOpen(false);
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      router.replace('/projects');
    } catch {
      setError('Could not delete project.');
    }
  }

  if (notFound) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-text-secondary">
          This project doesn&rsquo;t exist or you don&rsquo;t have access to it.
        </p>
        <button
          type="button"
          onClick={() => router.push('/projects')}
          className="text-sm text-accent"
        >
          Back to Projects
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-10">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => router.push('/projects')}
          aria-label="Back to Projects"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
        >
          <BackArrowIcon className="h-5 w-5" />
        </button>
        <h1 className="max-w-[60%] truncate font-serif text-lg font-semibold text-text-primary">
          {name || '…'}
        </h1>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Project options"
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
          >
            <DotsHorizontalIcon className="h-5 w-5" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-30 mt-1 w-40 overflow-hidden rounded-2xl border border-base-border bg-base-card shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setRenameOpen(true);
                }}
                className="block w-full px-4 py-3 text-left text-sm text-text-primary hover:bg-base-card-hover"
              >
                Rename
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setDeleteOpen(true);
                }}
                className="block w-full px-4 py-3 text-left text-sm text-warn hover:bg-base-card-hover"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-4">
        {error && (
          <div className="mb-3 rounded-xl bg-warn/10 px-3 py-2 text-xs text-warn">
            {error}
          </div>
        )}

        {chats === null ? (
          <p className="py-6 text-sm text-text-secondary">Loading…</p>
        ) : chats.length === 0 ? (
          <p className="py-16 text-center text-sm text-text-secondary">
            No chats in this project yet. Use a chat&rsquo;s overflow menu
            (⋮) → Add to project to add one.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {chats.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => router.push(`/?chatId=${c.id}`)}
                  className="block w-full truncate rounded-2xl bg-base-card px-4 py-3.5 text-left text-[15px] text-text-primary transition-colors hover:bg-base-card-hover"
                >
                  {c.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <RenameModal
        open={renameOpen}
        currentTitle={name}
        onCancel={() => setRenameOpen(false)}
        onConfirm={handleRename}
      />
      <DeleteConfirmModal
        open={deleteOpen}
        chatTitle={name}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </main>
  );
}
