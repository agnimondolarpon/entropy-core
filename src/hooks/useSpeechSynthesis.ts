'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Wraps the browser's SpeechSynthesis API for reading assistant replies
 * aloud (spec Section 8's voice output, browser-side equivalent of the
 * native TTS service). Degrades quietly — `supported` lets callers hide
 * the speaker button entirely rather than show one that does nothing.
 */
export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    setSupported(
      typeof window !== 'undefined' && 'speechSynthesis' in window
    );
  }, []);

  const speak = useCallback(
    (text: string, id: string) => {
      if (!supported) return;

      // Toggle off if this exact message is already being read.
      if (speakingId === id) {
        window.speechSynthesis.cancel();
        setSpeakingId(null);
        return;
      }

      // Only one utterance at a time — starting a new one replaces
      // whatever was playing rather than queuing behind it, which
      // matches how a single speaker-icon-per-message should behave.
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [supported, speakingId]
  );

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [supported]);

  return { supported, speakingId, speak, stop };
}
