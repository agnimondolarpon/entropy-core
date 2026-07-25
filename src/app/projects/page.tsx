'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BackArrowIcon, FolderIcon, PlusIcon } from '@/components/icons';

interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  chatCount: number;
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      setProjects(data.projects ?? []);
    } catch {
      setProjects([]);
      setError('Could not load projects.');
    }
  }

  async function handleCreate() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Could not create project.');
      setProjects((prev) => [{ ...data, chatCount: 0 }, ...(prev ?? [])]);
      setNewName('');
      setCreating(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create project.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen pb-10">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
        >
          <BackArrowIcon className="h-5 w-5" />
        </button>
        <h1 className="font-serif text-lg font-semibold text-text-primary">
          Projects
        </h1>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          aria-label="New project"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
        >
          <PlusIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4">
        {creating && (
          <div className="mb-4 rounded-2xl bg-base-card p-4">
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
              }}
              placeholder="Project name"
              maxLength={100}
              className="w-full rounded-xl bg-base-card-hover px-3.5 py-2.5 text-[15px] text-text-primary placeholder:text-text-secondary focus:outline-none"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setNewName('');
                }}
                className="rounded-pill px-4 py-2 text-sm font-medium text-text-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreate}
                disabled={saving || !newName.trim()}
                className="rounded-pill bg-accent px-4 py-2 text-sm font-medium text-accent-fg disabled:opacity-40"
              >
                Create
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-3 rounded-xl bg-warn/10 px-3 py-2 text-xs text-warn">
            {error}
          </div>
        )}

        {projects === null ? (
          <p className="py-6 text-sm text-text-secondary">Loading…</p>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <FolderIcon className="h-8 w-8 text-text-secondary" />
            <p className="text-sm text-text-secondary">
              No projects yet. Tap + to create one.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {projects.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => router.push(`/projects/${p.id}`)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-base-card px-4 py-3.5 text-left transition-colors hover:bg-base-card-hover"
                >
                  <FolderIcon className="h-5 w-5 shrink-0 text-text-secondary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] text-text-primary">
                      {p.name}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {p.chatCount} {p.chatCount === 1 ? 'chat' : 'chats'}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
