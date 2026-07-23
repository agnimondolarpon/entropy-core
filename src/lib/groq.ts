const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface GroqTextContentBlock {
  type: 'text';
  text: string;
}

export interface GroqImageContentBlock {
  type: 'image_url';
  image_url: { url: string }; // data URI (base64) or a public https URL
}

export type GroqContentBlock = GroqTextContentBlock | GroqImageContentBlock;

export interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  // Plain string for ordinary text turns; an array of blocks only when
  // this specific message carries an image (vision requests). Mixing
  // both shapes in one messages[] array is valid per the OpenAI-
  // compatible format Groq follows.
  content: string | GroqContentBlock[];
}

interface GroqChatCompletionResponse {
  choices: {
    message: { role: string; content: string };
    finish_reason: string;
  }[];
  error?: { message: string; type?: string };
}

/**
 * Calls Groq's chat completions endpoint. Groq's API mirrors OpenAI's
 * shape, so this is a plain fetch rather than a dedicated SDK — one
 * fewer dependency for a single endpoint.
 *
 * `model` is the actual Groq model ID (not Entropy Core's display
 * name) — the caller decides which of GROQ_MODEL / GROQ_VISION_MODEL
 * applies based on whether this request has an image attached.
 *
 * Throws on any failure (missing config, non-OK response, or an
 * unexpected response shape) so the calling API route can turn it into
 * a clean error response instead of silently returning empty content.
 */
export async function getGroqChatCompletion(
  messages: GroqMessage[],
  model: string
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not set. Add it to .env.local.');
  }
  if (!model) {
    throw new Error('No Groq model ID was provided for this request.');
  }

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
    }),
  });

  const data: GroqChatCompletionResponse = await response.json();

  if (!response.ok) {
    // Surface Groq's own error message when available (e.g. invalid
    // key, rate limit, or a model ID that no longer exists) rather than
    // a generic "request failed" — this is what shows up in server logs
    // when something needs fixing.
    throw new Error(
      data?.error?.message ??
        `Groq API request failed with status ${response.status}`
    );
  }

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq API returned an empty response.');
  }

  return content;
}
