'use client';

import { useEffect } from 'react';
import { useUser } from '@clerk/nextjs';

function readableForegroundFor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1A1207' : '#FFFFFF';
}

/**
 * Renders nothing — just fetches the signed-in user's saved appearance
 * preferences once and applies them to the document root. Placed in
 * the root layout so every page (not just Settings) reflects the
 * user's chosen accent color and font style immediately, including on
 * a fresh page load before any Settings screen has been visited.
 */
export function ThemeInitializer() {
  const { isSignedIn } = useUser();

  useEffect(() => {
    if (!isSignedIn) return;
    let cancelled = false;

    async function applySavedTheme() {
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        if (data.accentColor) {
          document.documentElement.style.setProperty(
            '--accent',
            data.accentColor
          );
          document.documentElement.style.setProperty(
            '--accent-fg',
            readableForegroundFor(data.accentColor)
          );
        }
        if (data.fontStyle) {
          document.documentElement.setAttribute(
            'data-font-style',
            data.fontStyle
          );
        }
      } catch {
        // Falls back to the CSS defaults (Signal Amber, default font) —
        // not applying a saved preference is a much smaller problem
        // than blocking the page on a failed fetch.
      }
    }

    applySavedTheme();
    return () => {
      cancelled = true;
    };
  }, [isSignedIn]);

  return null;
}

export default ThemeInitializer;
