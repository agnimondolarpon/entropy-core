'use client';

import { useEffect, useState } from 'react';
import { SparkIcon } from '@/components/icons';
import { parseThinkingResponse } from '@/lib/parseThinking';
import { ThinkingBlock } from '@/components/ThinkingBlock';
import { Markdown } from '@/components/Markdown';

interface SharedMessage {
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  documents?: string[];
}

export default function SharePage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  // Next.js 15 passes params as a Promise even in client components.
  // The React 19 `use()` hook would unwrap it directly, but this
  // project runs React 18.3.1, so it's resolved the React-18-compatible
  // way instead: awaited in an effect and stored in state.
  const [shareId, setShareId] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<SharedMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    params.then((p) => setShareId(p.shareId));
  }, [params]);

  useEffect(() => {
    if (!shareId) return; // params Promise hasn't resolved yet
    let cancelled = false;

    fetch(`/api/share/${shareId}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data?.error ?? 'This link is invalid or has expired.');
          return;
        }
        setTitle(data.title);
        setMessages(data.messages);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load this conversation.');
      });

    return () => {
      cancelled = true;
    };
  }, [shareId]);

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <SparkIcon className="h-7 w-7 text-text-secondary" />
        <p className="text-sm text-text-secondary">{error}</p>
      </main>
    );
  }

  if (!messages) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-text-secondary">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center gap-2 border-b border-base-border pb-4">
        <SparkIcon className="h-5 w-5 text-accent" />
        <div>
          <p className="font-serif text-lg font-medium text-text-primary">
            {title}
          </p>
          <p className="text-xs text-text-secondary">
            Shared from Entropy Core — view only
          </p>
        </div>
      </div>

      <div className="space-y-4 pb-10">
        {messages.map((m, i) => {
          const parsed =
            m.role === 'assistant' ? parseThinkingResponse(m.content) : null;

          return (
            <div
              key={i}
              className={m.role === 'user' ? 'ml-auto max-w-[85%]' : 'mr-auto max-w-[85%]'}
            >
              <div
                className={
                  m.role === 'user'
                    ? 'rounded-2xl rounded-br-sm bg-base-card px-4 py-2.5 text-[15px] text-text-primary'
                    : 'rounded-2xl rounded-bl-sm bg-transparent px-1 py-2.5'
                }
              >
                {m.images && m.images.length > 0 && (
                  <div
                    className={`mb-2 grid gap-1.5 ${
                      m.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                    }`}
                  >
                    {m.images.map((src, imgIdx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={imgIdx}
                        src={src}
                        alt="Attached"
                        className="max-h-64 w-full rounded-xl object-cover"
                      />
                    ))}
                  </div>
                )}
                {m.documents && m.documents.length > 0 && (
                  <div className="mb-2 flex flex-col gap-1.5">
                    {m.documents.map((name, docIdx) => (
                      <div
                        key={docIdx}
                        className="rounded-xl bg-base-card-hover px-3 py-2 text-xs text-text-secondary"
                      >
                        {name}
                      </div>
                    ))}
                  </div>
                )}
                {m.role === 'user' ? (
                  m.content && <div>{m.content}</div>
                ) : (
                  <>
                    {parsed?.thinking && (
                      <ThinkingBlock thinking={parsed.thinking} />
                    )}
                    {parsed?.answer && <Markdown content={parsed.answer} />}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
