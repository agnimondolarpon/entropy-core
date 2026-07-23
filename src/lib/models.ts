/**
 * Single source of truth for which models the app offers. The `id` is
 * what UI code keys off of and what gets sent to the backend; the
 * backend then maps `id` to the real Groq model string via
 * GROQ_MODEL / GROQ_VISION_MODEL in .env — so this file never needs to
 * know the actual Groq model ID, only Entropy Core's own naming for it.
 *
 * To add a model later: add an entry here, then add matching env-based
 * routing in the /api/chat route.
 */
export interface ModelOption {
  id: string;
  label: string;
  supportsImages: boolean;
  /** Shown as a badge in the model picker — set when the underlying
   * Groq model is a preview/evaluation model rather than a stable,
   * production-recommended one. */
  preview?: boolean;
}

export const MODELS: ModelOption[] = [
  { id: 'banana-1', label: 'Banana 1', supportsImages: false },
  {
    id: 'banana-vision',
    label: 'Banana Vision',
    supportsImages: true,
    preview: true,
  },
];

export const DEFAULT_MODEL_ID = MODELS[0].id;

export function getModel(id: string): ModelOption | undefined {
  return MODELS.find((m) => m.id === id);
}

/** First model in the registry that can handle images — used to
 * auto-switch the composer when the user attaches a photo while a
 * text-only model is selected. */
export function getDefaultVisionModelId(): string {
  return MODELS.find((m) => m.supportsImages)?.id ?? DEFAULT_MODEL_ID;
}
