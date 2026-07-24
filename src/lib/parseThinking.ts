/**
 * Some Groq models (notably the vision/reasoning ones) prepend their
 * response with a <think>...</think> block containing the model's
 * reasoning before the actual answer. Left as-is, this reads as garbled
 * text mixed in with the real reply. This splits the two apart so the
 * UI can render them separately — a collapsed "Thought for a bit"
 * section plus a clean final answer, similar to Claude's extended
 * thinking presentation.
 */
export interface ParsedResponse {
  thinking: string | null;
  answer: string;
}

const THINK_BLOCK_REGEX = /<think>([\s\S]*?)<\/think>/i;

export function parseThinkingResponse(raw: string): ParsedResponse {
  const match = raw.match(THINK_BLOCK_REGEX);

  if (!match) {
    return { thinking: null, answer: raw.trim() };
  }

  const thinking = match[1].trim();
  // Everything outside the matched <think> block is the real answer —
  // remove just that one block rather than assuming it's at the start,
  // since some models place it differently.
  const answer = raw.replace(THINK_BLOCK_REGEX, '').trim();

  return {
    thinking: thinking || null,
    answer: answer || '',
  };
}
