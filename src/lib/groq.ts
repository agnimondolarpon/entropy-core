const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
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
 * Throws on any failure (missing config, non-OK response, or an
 * unexpected response shape) so the calling API route can turn it into
 * a clean error response instead of silently returning empty content.
 */
export async function getGroqChatCompletion(
  messages: GroqMessage[]
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL;

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not set. Add it to .env.local.');
  }
  if (!model) {
    throw new Error('GROQ_MODEL is not set. Add it to .env.local.');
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
