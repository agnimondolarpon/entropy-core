'use client';

import { useState } from 'react';
import { ChevronDownIcon } from './icons';
import { Markdown } from './Markdown';

interface ThinkingBlockProps {
  thinking: string;
  /** True while this message is still streaming/being generated — shows
   * "Thinking…" instead of the settled "Thought" label. Currently
   * always false since responses arrive whole rather than streamed,
   * but kept as a prop so streaming can be wired in later without
   * touching this component. */
  inProgress?: boolean;
}

export function ThinkingBlock({ thinking, inProgress }: ThinkingBlockProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex items-center gap-1.5 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary"
      >
        <ChevronDownIcon
          className={`h-3.5 w-3.5 transition-transform ${
            expanded ? 'rotate-0' : '-rotate-90'
          }`}
        />
        {inProgress ? 'Thinking\u2026' : 'Thought for a moment'}
      </button>
      {expanded && (
        <div className="mt-2 border-l-2 border-base-border pl-3">
          <Markdown content={thinking} variant="muted" />
        </div>
      )}
    </div>
  );
}

export default ThinkingBlock;
