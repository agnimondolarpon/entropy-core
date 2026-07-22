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

  // Wiring to Grok + MongoDB persistence lands in Step 5. For now, sending
  // a message only updates local UI state so we can verify the Composer's
  // behavior (growing textarea, attachments, the Welcome state disappearing
  // once a message exists) before the backend call is in place. The reply
  // below is a clearly-labeled stand-in, not a real model response.
  function handleSend(text: string, attachments: PendingAttachment[]) {
    if (!text && attachments.length === 0) return;
    const userMessage: DisplayMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: text,
    };
    const placeholderReply: DisplayMessage = {
      id: `${Date.now()}-assistant`,
      role: 'assistant',
      content:
        '(Step 4 preview — Grok isn\u2019t connected yet. Your message above is real; this reply is a placeholder so you can see the conversation layout. Step 5 wires up real responses.)',
    };
    setMessages((prev) => [...prev, userMessage, placeholderReply]);
  }

  const hasMessages = messages.length > 0;

  return (
    <main className="flex min-h-screen flex-col">
      <TopBar
        onOpenNav={() => {
          /* side nav lands in Step 6 */
        }}
        incognito={incognito}
        onToggleIncognito={() => setIncognito((v) => !v)}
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
        </div>
      ) : (
        <WelcomeState />
      )}

      <div className="px-4 pb-4">
        <Composer onSend={handleSend} />
      </div>
    </main>
  );
}
