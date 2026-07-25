'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { TopBar } from '@/components/TopBar';
import { WelcomeState } from '@/components/WelcomeState';
import { Composer, type PendingAttachment } from '@/components/Composer';
import { SideNav } from '@/components/SideNav';
import { OverflowMenu } from '@/components/OverflowMenu';
import {
  RenameModal,
  DeleteConfirmModal,
  ShareModal,
  AddToProjectModal,
} from '@/components/ChatModals';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { SpeakerIcon, SpeakerOffIcon, PaperclipCircleIcon } from '@/components/icons';
import { parseThinkingResponse } from '@/lib/parseThinking';
import { ThinkingBlock } from '@/components/ThinkingBlock';
import { Markdown } from '@/components/Markdown';

interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: string[]; // data URLs — shown as thumbnails in the message bubble
  documents?: string[]; // file names — shown as a small chip in the message bubble
}

function HomeInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const userInitial =
    user?.firstName?.[0]?.toUpperCase() ??
    user?.primaryEmailAddress?.emailAddress?.[0]?.toUpperCase() ??
    '?';

  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [incognito, setIncognito] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [chatTitle, setChatTitle] = useState('New chat');
  const [starred, setStarred] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [addToProjectOpen, setAddToProjectOpen] = useState(false);
  const [projectOptions, setProjectOptions] = useState<
    { id: string; name: string }[] | null
  >(null);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [navOpen, setNavOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [recentsRefreshKey, setRecentsRefreshKey] = useState(0);
  const tts = useSpeechSynthesis();

  function resetToNewChat() {
    setMessages([]);
    setChatId(null);
    setChatTitle('New chat');
    setStarred(false);
    setProjectId(null);
    setError(null);
  }

  // Settings' Home button links here with ?newChat=1, and a Project's
  // chat list links here with ?chatId=<id> — handles both cases where
  // this page was already mounted (Next.js can reuse it on client-side
  // navigation) and a plain route push wouldn't otherwise update the
  // visible conversation. The param is stripped right after so a
  // manual refresh doesn't keep re-triggering it.
  useEffect(() => {
    if (searchParams.get('newChat') === '1') {
      resetToNewChat();
      router.replace('/');
      return;
    }
    const chatIdParam = searchParams.get('chatId');
    if (chatIdParam) {
      handleSelectChat(chatIdParam);
      router.replace('/');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  async function handleSelectChat(id: string) {
    setIsLoadingChat(true);
    setError(null);
    try {
      const res = await fetch(`/api/chats/${id}/messages`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error ?? 'Could not load this chat.');
      }
      setChatId(data.chat.id);
      setChatTitle(data.chat.title);
      setStarred(data.chat.starred);
      setProjectId(data.chat.projectId ?? null);
      setMessages(
        data.messages.map((m: DisplayMessage) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          images: m.images,
          documents: m.documents,
        }))
      );
      setIncognito(false); // a loaded chat, by definition, was persisted
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this chat.');
    } finally {
      setIsLoadingChat(false);
    }
  }

  async function handleSend(
    text: string,
    attachments: PendingAttachment[],
    modelId: string
  ) {
    if (!text && attachments.length === 0) return;

    const imagePayload = attachments
      .filter((a) => a.kind === 'image' && a.processedDataUrl)
      .map((a) => ({
        type: 'image' as const,
        fileName: a.file.name,
        mimeType: 'image/jpeg', // processed images are always re-encoded to JPEG
        dataUrl: a.processedDataUrl,
      }));

    const documentPayload = attachments
      .filter((a) => a.kind === 'file' && a.extractedText)
      .map((a) => ({
        type: 'document' as const,
        fileName: a.file.name,
        mimeType: a.file.type || 'application/octet-stream',
        extractedText: a.extractedText,
      }));

    const userMessage: DisplayMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      content: text,
      images: imagePayload
        .map((a) => a.dataUrl)
        .filter((url): url is string => Boolean(url)),
      documents: documentPayload.map((a) => a.fileName),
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
          attachments: [...imagePayload, ...documentPayload],
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error ?? 'Something went wrong. Please try again.');
      }

      if (!incognito && data.chatId) {
        const isNewChat = !chatId;
        setChatId(data.chatId);
        if (isNewChat && data.title) setChatTitle(data.title);
        setRecentsRefreshKey((k) => k + 1); // new/updated chat should reorder Recents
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

  async function handleRename(newTitle: string) {
    setRenameOpen(false);
    if (!chatId) return;
    const previous = chatTitle;
    setChatTitle(newTitle); // optimistic — feels instant, reverted on failure below
    try {
      const res = await fetch(`/api/chats/${chatId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
      if (!res.ok) throw new Error();
      setRecentsRefreshKey((k) => k + 1);
    } catch {
      setChatTitle(previous);
      setError('Could not rename this chat.');
    }
  }

  async function handleToggleStar() {
    if (!chatId) return;
    const previous = starred;
    setStarred(!previous);
    try {
      const res = await fetch(`/api/chats/${chatId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ starred: !previous }),
      });
      if (!res.ok) throw new Error();
      setRecentsRefreshKey((k) => k + 1);
    } catch {
      setStarred(previous);
      setError('Could not update star.');
    }
  }

  async function handleDelete() {
    setDeleteOpen(false);
    if (!chatId) return;
    try {
      const res = await fetch(`/api/chats/${chatId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      resetToNewChat();
      setRecentsRefreshKey((k) => k + 1);
    } catch {
      setError('Could not delete this chat.');
    }
  }

  async function handleShare() {
    setShareOpen(true);
    if (!chatId) return;
    setShareLoading(true);
    setShareUrl(null);
    try {
      const res = await fetch(`/api/chats/${chatId}/share`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setShareUrl(`${window.location.origin}/share/${data.shareId}`);
    } catch {
      setShareUrl(null);
    } finally {
      setShareLoading(false);
    }
  }

  async function handleOpenAddToProject() {
    setAddToProjectOpen(true);
    if (projectOptions !== null) return; // already loaded this session
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      setProjectOptions(data.projects ?? []);
    } catch {
      setProjectOptions([]);
    }
  }

  async function handleSelectProject(newProjectId: string | null) {
    setAddToProjectOpen(false);
    if (!chatId) return; // shouldn't happen — overflow menu only shows once a chat exists
    const previous = projectId;
    setProjectId(newProjectId);
    try {
      const res = await fetch(`/api/chats/${chatId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: newProjectId }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setProjectId(previous);
      setError('Could not update project.');
    }
  }

  async function handleCreateProjectFromModal() {
    const name = window.prompt('Project name');
    const trimmed = name?.trim();
    if (!trimmed) return;
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setProjectOptions((prev) => [{ id: data.id, name: data.name }, ...(prev ?? [])]);
      handleSelectProject(data.id); // assign the chat right away — the whole point of creating it here
    } catch {
      setError('Could not create project.');
    }
  }

  const hasMessages = messages.length > 0;
  const hasActiveChat = hasMessages || Boolean(chatId);

  return (
    <main
      className="flex h-screen flex-col overflow-hidden"
      style={{ height: '100dvh' }}
    >
      <SideNav
        open={navOpen}
        onClose={() => setNavOpen(false)}
        onSelectChat={handleSelectChat}
        onNewChat={resetToNewChat}
        onOpenSettings={() => router.push('/settings')}
        onOpenProjects={() => router.push('/projects')}
        onOpenLibrary={() => router.push('/library')}
        incognito={incognito}
        onToggleIncognito={() => {
          setIncognito((v) => !v);
          resetToNewChat();
        }}
        activeChatId={chatId}
        userInitial={userInitial}
        refreshKey={recentsRefreshKey}
      />

      <TopBar
        onOpenNav={() => setNavOpen(true)}
        hasActiveChat={hasActiveChat}
        incognito={incognito}
        onToggleIncognito={() => {
          // Switching incognito mid-conversation would mix a persisted
          // chat with an unpersisted one, which is confusing at best. We
          // treat toggling as "start fresh" instead.
          setIncognito((v) => !v);
          resetToNewChat();
        }}
        onNewChat={resetToNewChat}
        onOpenOverflow={() => setOverflowOpen((v) => !v)}
        overflowSlot={
          <OverflowMenu
            open={overflowOpen}
            onClose={() => setOverflowOpen(false)}
            starred={starred}
            onShare={handleShare}
            onRename={() => setRenameOpen(true)}
            onAddToProject={handleOpenAddToProject}
            onToggleStar={handleToggleStar}
            onDelete={() => setDeleteOpen(true)}
          />
        }
      />

      {isLoadingChat ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <p className="text-sm text-text-secondary">Loading conversation…</p>
        </div>
      ) : hasMessages ? (
        <div
          className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
          style={{
            // Fades message content to transparent over the top/bottom
            // ~32px rather than clipping it hard at the exact pixel
            // where it meets the fixed top bar / composer — this is
            // what makes a message look like it's gently dissolving
            // out of view on scroll instead of being cut off abruptly.
            // -webkit- prefix included since this property still needs
            // it on several mobile browsers even where the unprefixed
            // version also works.
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0, black 32px, black calc(100% - 32px), transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0, black 32px, black calc(100% - 32px), transparent 100%)',
          }}
        >
          {messages.map((m) => {
            // Only assistant replies can contain a <think> block or
            // markdown formatting worth parsing — user messages are
            // whatever the person actually typed, shown as-is.
            const parsed =
              m.role === 'assistant' ? parseThinkingResponse(m.content) : null;

            return (
              <div key={m.id} className={m.role === 'user' ? 'ml-auto max-w-[85%]' : 'mr-auto max-w-[85%]'}>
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
                      {m.images.map((src, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={i}
                          src={src}
                          alt="Attached"
                          className="max-h-64 w-full rounded-xl object-cover"
                        />
                      ))}
                    </div>
                  )}
                  {m.documents && m.documents.length > 0 && (
                    <div className="mb-2 flex flex-col gap-1.5">
                      {m.documents.map((name, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 rounded-xl bg-base-card-hover px-3 py-2 text-xs text-text-secondary"
                        >
                          <PaperclipCircleIcon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{name}</span>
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
                {m.role === 'assistant' && tts.supported && (
                  <button
                    type="button"
                    onClick={() => tts.speak(parsed?.answer ?? m.content, m.id)}
                    aria-label={
                      tts.speakingId === m.id ? 'Stop reading aloud' : 'Read aloud'
                    }
                    aria-pressed={tts.speakingId === m.id}
                    className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-base-card hover:text-text-primary"
                  >
                    {tts.speakingId === m.id ? (
                      <SpeakerOffIcon className="h-4 w-4" />
                    ) : (
                      <SpeakerIcon className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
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
        <div className="mx-4 mb-2 shrink-0 rounded-xl bg-warn/10 px-3 py-2 text-xs text-warn">
          {error}
        </div>
      )}

      <div className="shrink-0 bg-base-bg px-4 pb-4">
        <Composer onSend={handleSend} disabled={isSending || isLoadingChat} />
      </div>

      <RenameModal
        open={renameOpen}
        currentTitle={chatTitle}
        onCancel={() => setRenameOpen(false)}
        onConfirm={handleRename}
      />
      <DeleteConfirmModal
        open={deleteOpen}
        chatTitle={chatTitle}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
      <ShareModal
        open={shareOpen}
        shareUrl={shareUrl}
        loading={shareLoading}
        onClose={() => setShareOpen(false)}
      />
      <AddToProjectModal
        open={addToProjectOpen}
        projects={projectOptions}
        currentProjectId={projectId}
        onClose={() => setAddToProjectOpen(false)}
        onSelect={handleSelectProject}
        onCreateNew={handleCreateProjectFromModal}
      />
    </main>
  );
}

// useSearchParams() requires a Suspense boundary in the App Router (it
// can suspend during prerendering) — this wrapper is boilerplate the
// hook needs, not a loading state users will actually see in practice
// since this page has no server data fetch to wait on.
export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeInner />
    </Suspense>
  );
}
