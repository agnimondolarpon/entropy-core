/**
 * Single source of truth for which models the app offers. The `id` is
 * what UI code keys off of and what gets sent to the backend; the
 * backend then maps `id` to the real Groq model string via
 * GROQ_MODEL in .env — so this file never needs to know the actual
 * Groq model ID, only Entropy Core's own naming for it.
 *
 * To add a model later: add an entry here, then add matching env-based
 * routing in the /api/chat route if you want per-model backend targets.
 * For now there's exactly one entry because there's exactly one
 * configured Groq model.
 */
export interface ModelOption {
  id: string;
  label: string;
}

export const MODELS: ModelOption[] = [{ id: 'banana-1', label: 'Banana 1' }];

export const DEFAULT_MODEL_ID = MODELS[0].id;
