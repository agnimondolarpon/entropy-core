'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { PlusIcon, MicIcon, ArrowUpIcon, PaperclipCircleIcon } from './icons';
import { AttachMenu } from './AttachMenu';
import { ModelSelector } from './ModelSelector';
import {
  DEFAULT_MODEL_ID,
  getModel,
  getDefaultVisionModelId,
} from '@/lib/models';
import {
  processImageForUpload,
  HeicNotSupportedError,
} from '@/lib/imageProcessing';

export interface PendingAttachment {
  id: string;
  file: File;
  previewUrl?: string; // object URL, for images only
  kind: 'file' | 'image';
  processing: boolean;
  error?: string;
  processedDataUrl?: string; // set once resize/compress finishes (images only)
  extractedText?: string; // set once server-side extraction finishes (documents only)
}

interface ComposerProps {
  onSend: (
    text: string,
    attachments: PendingAttachment[],
    modelId: string
  ) => void;
  disabled?: boolean;
}

// Composer grows with content instead of scrolling internally at a fixed
// height (spec Section 1). Capped so a huge paste doesn't push the send
// button off-screen — beyond this height the textarea scrolls instead.
const MAX_TEXTAREA_HEIGHT_PX = 200;

async function extractDocumentText(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  // "Failed to fetch" (a TypeError thrown by fetch() itself, before any
  // HTTP response exists) usually means a dropped connection rather
  // than anything the server did — retried once after a short delay
  // rather than failing immediately, since this project's dev network
  // has shown exactly this kind of transient flakiness before (see the
  // Step 1/2 npm install retries in the README).
  const attempt = async (): Promise<string> => {
    const res = await fetch('/api/extract-document', {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.error ?? 'Could not extract text from this file.');
    }

    return data.text as string;
  };

  try {
    return await attempt();
  } catch (err) {
    const isNetworkError = err instanceof TypeError;
    if (!isNetworkError) throw err; // a real server-reported error — don't retry, just surface it

    await new Promise((resolve) => setTimeout(resolve, 1200));
    try {
      return await attempt();
    } catch {
      throw new Error(
        'Network connection dropped while uploading. Check your connection and try attaching the file again.'
      );
    }
  }
}

export function Composer({ onSend, disabled }: ComposerProps) {
  const [text, setText] = useState('');
  const [model, setModel] = useState(DEFAULT_MODEL_ID);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  function resizeTextarea() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
  }

  function handleTextChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setText(e.target.value);
    resizeTextarea();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter inserts a newline. Standard chat-app
    // convention and what the spec's "typed text appears in the composer"
    // behavior implies alongside a dedicated send button.
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    if (disabled) return;

    const stillProcessing = attachments.some((a) => a.processing);
    const hasErrors = attachments.some((a) => a.error);
    if (stillProcessing || hasErrors) return; // send button is disabled in this case too — see below

    onSend(trimmed, attachments, model);
    setText('');
    setAttachments([]);
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    });
  }

  function addFiles(fileList: FileList | null, kind: 'file' | 'image') {
    if (!fileList || fileList.length === 0) return;

    const newAttachments: PendingAttachment[] = Array.from(fileList).map(
      (file) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        previewUrl: kind === 'image' ? URL.createObjectURL(file) : undefined,
        kind,
        processing: true, // both images and documents resolve asynchronously
      })
    );

    setAttachments((prev) => [...prev, ...newAttachments]);

    // If any image is attached while the current model can't see images,
    // switch to the vision model automatically rather than silently
    // sending a photo the model will never actually look at.
    if (kind === 'image') {
      const current = getModel(model);
      if (!current?.supportsImages) {
        setModel(getDefaultVisionModelId());
      }
    }

    for (const attachment of newAttachments) {
      const task =
        kind === 'image'
          ? processImageForUpload(attachment.file).then((processed) => ({
              processedDataUrl: processed.dataUrl,
            }))
          : extractDocumentText(attachment.file).then((extractedText) => ({
              extractedText,
            }));

      task
        .then((result) => {
          setAttachments((prev) =>
            prev.map((a) =>
              a.id === attachment.id ? { ...a, processing: false, ...result } : a
            )
          );
        })
        .catch((err) => {
          const message =
            err instanceof HeicNotSupportedError
              ? err.message
              : err instanceof Error
              ? err.message
              : `Could not process this ${kind === 'image' ? 'image' : 'file'}.`;
          setAttachments((prev) =>
            prev.map((a) =>
              a.id === attachment.id
                ? { ...a, processing: false, error: message }
                : a
            )
          );
        });
    }
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((a) => a.id !== id);
    });
  }

  function handleMicClick() {
    // Web Speech API — the browser-side equivalent of the native
    // speech-recognition service the spec recommends (Section 8). Not
    // every browser implements this; we degrade quietly rather than
    // throwing, since a missing mic button is a smaller problem than a
    // crashed composer.
    interface SpeechRecognitionResultLike {
      results: { [index: number]: { [index: number]: { transcript: string } } };
    }
    interface SpeechRecognitionLike {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onstart: (() => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
      onresult: ((event: SpeechRecognitionResultLike) => void) | null;
      start: () => void;
    }
    type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!Ctor) {
      alert(
        'Voice input isn\u2019t supported in this browser. Try Chrome on Android or desktop.'
      );
      return;
    }

    if (isRecording) return;

    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onerror = () => setIsRecording(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      requestAnimationFrame(resizeTextarea);
    };

    recognition.start();
  }

  return (
    <div className="w-full">
      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2 px-1">
          {attachments.map((a) => (
            <div
              key={a.id}
              className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs ${
                a.error ? 'bg-warn/10 text-warn' : 'bg-base-card text-text-secondary'
              }`}
            >
              {a.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.previewUrl}
                  alt=""
                  className="h-5 w-5 rounded object-cover"
                />
              ) : a.kind === 'file' ? (
                <PaperclipCircleIcon className="h-4 w-4 shrink-0" />
              ) : null}
              <span className="max-w-[10rem] truncate">
                {a.error ?? a.file.name}
                {a.processing && ' \u2022 processing\u2026'}
              </span>
              <button
                type="button"
                onClick={() => removeAttachment(a.id)}
                aria-label={`Remove ${a.file.name}`}
                className="shrink-0 text-current opacity-70 hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mb-2">
        <ModelSelector value={model} onChange={setModel} />
      </div>

      <div className="flex items-end gap-2 rounded-3xl bg-base-card px-2 py-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setAttachMenuOpen((o) => !o)}
            aria-label="Add attachment"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-base-card-hover text-text-primary transition-colors hover:bg-base-border"
          >
            <PlusIcon className="h-5 w-5" />
          </button>
          <AttachMenu
            open={attachMenuOpen}
            onClose={() => setAttachMenuOpen(false)}
            onSelectFile={() => fileInputRef.current?.click()}
            onSelectImage={() => imageInputRef.current?.click()}
            onSelectProject={() => {
              /* wired up once Projects UI lands */
            }}
            onSelectCamera={() => cameraInputRef.current?.click()}
          />
        </div>

        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Message Entropy Core"
          disabled={disabled}
          className="max-h-[200px] flex-1 resize-none bg-transparent py-1.5 text-[15px] text-text-primary placeholder:text-text-secondary focus:outline-none"
        />

        <button
          type="button"
          onClick={handleMicClick}
          aria-label="Voice input"
          aria-pressed={isRecording}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
            isRecording
              ? 'bg-accent text-accent-fg'
              : 'bg-base-card-hover text-text-primary hover:bg-base-border'
          }`}
        >
          <MicIcon className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={handleSend}
          disabled={
            disabled ||
            (!text.trim() && attachments.length === 0) ||
            attachments.some((a) => a.processing || a.error)
          }
          aria-label="Send message"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition-opacity disabled:opacity-40"
        >
          <ArrowUpIcon className="h-5 w-5" />
        </button>
      </div>

      {/* Hidden file inputs, triggered from the attach menu */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx"
        className="hidden"
        onChange={(e) => addFiles(e.target.files, 'file')}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => addFiles(e.target.files, 'image')}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => addFiles(e.target.files, 'image')}
      />
    </div>
  );
}

export default Composer;
