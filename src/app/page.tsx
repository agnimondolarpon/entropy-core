'use client';

import { useState } from 'react';
import { TopBar } from '@/components/TopBar';
import { WelcomeState } from '@/components/WelcomeState';
import { Composer, type PendingAttachment } from '@/components/Composer';

interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function Home() {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [incognito, setIncognito] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend(
    text: string,
    attachments: PendingAttachment[],
    modelId: string
  ) {
    if (!text && attachments.length === 0) return;

    const userMessage: DisplayMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setError(null);
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId,
          message: text,
          incognito,
          modelId,
          // Attachment upload/extraction pipeline (image compression,
          // PDF/.docx text extraction) lands in a later step — file
          // metadata isn't sent yet, only the text portion of the
          // message reaches Groq for now.
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error ?? 'Something went wrong. Please try again.');
      }

      if (!incognito && data.chatId) {
        setChatId(data.chatId);
      }

      const assistantMessage: DisplayMessage = {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        content: data.reply,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsSending(false);
    }
  }

  const hasMessages = messages.length > 0;

  return (
    <main className="flex min-h-screen flex-col">
      <TopBar
        onOpenNav={() => {
          /* side nav lands in Step 6 */
        }}
        incognito={incognito}
        onToggleIncognito={() => {
          // Switching incognito mid-conversation would mix a persisted
          // chat with an unpersisted one, which is confusing at best. We
          // treat toggling as "start fresh" instead.
          setIncognito((v) => !v);
          setMessages([]);
          setChatId(null);
          setError(null);
        }}
      />

      {hasMessages ? (
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === 'user'
                  ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-base-card px-4 py-2.5 text-[15px] text-text-primary'
                  : 'mr-auto max-w-[85%] rounded-2xl rounded-bl-sm bg-transparent px-1 py-2.5 text-[15px] text-text-primary'
              }
            >
              {m.content}
            </div>
          ))}
          {isSending && (
            <div className="mr-auto max-w-[85%] rounded-2xl rounded-bl-sm px-1 py-2.5 text-[15px] text-text-secondary">
              Thinking…
            </div>
          )}
        </div>
      ) : (
        <WelcomeState />
      )}

      {error && (
        <div className="mx-4 mb-2 rounded-xl bg-warn/10 px-3 py-2 text-xs text-warn">
          {error}
        </div>
      )}

      <div className="px-4 pb-4">
        <Composer onSend={handleSend} disabled={isSending} />
      </div>
    </main>
  );
}
