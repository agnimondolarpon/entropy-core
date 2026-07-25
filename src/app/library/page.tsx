'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BackArrowIcon, PaperclipCircleIcon } from '@/components/icons';

interface LibraryDoc {
  fileName: string;
  chatId: string;
  chatTitle: string;
  attachedAt: string;
}

export default function LibraryPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<LibraryDoc[] | null>(null);

  useEffect(() => {
    fetch('/api/library')
      .then((r) => r.json())
      .then((data) => setDocuments(data.documents ?? []))
      .catch(() => setDocuments([]));
  }, []);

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
          Library
        </h1>
      </div>

      <div className="px-4">
        {documents === null ? (
          <p className="py-6 text-sm text-text-secondary">Loading…</p>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <PaperclipCircleIcon className="h-8 w-8 text-text-secondary" />
            <p className="text-sm text-text-secondary">
              Files you attach to chats will show up here.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {documents.map((doc, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => router.push(`/?chatId=${doc.chatId}`)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-base-card px-4 py-3.5 text-left transition-colors hover:bg-base-card-hover"
                >
                  <PaperclipCircleIcon className="h-5 w-5 shrink-0 text-text-secondary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] text-text-primary">
                      {doc.fileName}
                    </p>
                    <p className="truncate text-xs text-text-secondary">
                      From &ldquo;{doc.chatTitle}&rdquo;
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
