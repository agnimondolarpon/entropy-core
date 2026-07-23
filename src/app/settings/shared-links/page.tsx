'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BackArrowIcon, ChainLinkIcon } from '@/components/icons';

interface SharedLink {
  chatId: string;
  title: string;
  shareId: string;
  updatedAt: string;
}

export default function SharedLinksPage() {
  const router = useRouter();
  const [links, setLinks] = useState<SharedLink[] | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  useEffect(() => {
    loadLinks();
  }, []);

  async function loadLinks() {
    try {
      const res = await fetch('/api/shared-links');
      const data = await res.json();
      setLinks(data.links ?? []);
    } catch {
      setLinks([]);
    }
  }

  async function handleCopy(link: SharedLink) {
    const url = `${window.location.origin}/share/${link.shareId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(link.chatId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard permission can fail silently in some contexts — not
      // worth a full error banner for a copy-to-clipboard convenience.
    }
  }

  async function handleRevoke(link: SharedLink) {
    setRevokingId(link.chatId);
    try {
      const res = await fetch(`/api/chats/${link.chatId}/share`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setLinks((prev) =>
          (prev ?? []).filter((l) => l.chatId !== link.chatId)
        );
      }
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <main className="min-h-screen pb-10">
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-base-card"
        >
          <BackArrowIcon className="h-5 w-5" />
        </button>
        <h1 className="font-serif text-lg font-semibold text-text-primary">
          Shared links
        </h1>
      </div>

      <div className="px-4">
        {links === null ? (
          <p className="py-6 text-sm text-text-secondary">Loading…</p>
        ) : links.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <ChainLinkIcon className="h-8 w-8 text-text-secondary" />
            <p className="text-sm text-text-secondary">
              You haven&rsquo;t shared any chats yet.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {links.map((link) => (
              <li
                key={link.chatId}
                className="rounded-2xl bg-base-card px-4 py-3.5"
              >
                <p className="truncate text-[15px] text-text-primary">
                  {link.title}
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(link)}
                    className="rounded-pill bg-base-card-hover px-3.5 py-1.5 text-xs font-medium text-text-primary"
                  >
                    {copiedId === link.chatId ? 'Copied!' : 'Copy link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRevoke(link)}
                    disabled={revokingId === link.chatId}
                    className="rounded-pill bg-warn/10 px-3.5 py-1.5 text-xs font-medium text-warn disabled:opacity-50"
                  >
                    {revokingId === link.chatId ? 'Revoking…' : 'Revoke'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
