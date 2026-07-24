import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

// Explicit rather than relying on Vercel's default inference — pdf-parse
// and mammoth both need Node's file/buffer APIs, which the Edge runtime
// doesn't provide. Without this, a misdetected runtime would fail in a
// way that looks identical to a network problem (the request either
// never completes or the function crashes before returning a response),
// which is exactly the kind of failure a generic "Failed to fetch" on
// the client can't distinguish from an actual dropped connection.
export const runtime = 'nodejs';
// Matches EXTRACTION_TIMEOUT_MS below with a few seconds of headroom
// for request parsing — otherwise Vercel's platform-level function
// timeout would cut in first with an even less informative failure.
export const maxDuration = 30;

// Serverless functions have a request-size ceiling (Vercel's default is
// 4.5MB on the Hobby tier). Capping well under that gives a clear error
// instead of a generic platform-level failure for large uploads.
const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4MB

// Extraction can be slow for image-heavy PDFs — bail out with a clear
// error rather than letting the request hang until the platform's own
// (less friendly) timeout kicks in.
const EXTRACTION_TIMEOUT_MS = 25_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Extraction timed out.')), ms)
    ),
  ]);
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get('file');

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: `File is too large (max ${MAX_FILE_BYTES / (1024 * 1024)}MB).` },
      { status: 413 }
    );
  }

  const name = file.name.toLowerCase();
  const isPdf = name.endsWith('.pdf') || file.type === 'application/pdf';
  const isDocx =
    name.endsWith('.docx') ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (!isPdf && !isDocx) {
    return NextResponse.json(
      { error: 'Only PDF and .docx files are supported.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const text = await withTimeout(
      isPdf ? extractPdfText(buffer) : extractDocxText(buffer),
      EXTRACTION_TIMEOUT_MS
    );

    if (!text.trim()) {
      return NextResponse.json(
        {
          error:
            'Couldn\u2019t find any text in this file. It may be a scanned/image-only document.',
        },
        { status: 422 }
      );
    }

    // Cap what we keep — an extremely long document would otherwise
    // blow the request past Groq's tokens-per-minute (TPM) rate limit.
    // Groq's free/on-demand tier commonly caps at 8,000 TPM, which
    // covers the ENTIRE request (system prompt + conversation history +
    // this document + the model's own response), not just the
    // document's share of it. This cap and HISTORY_CHAR_BUDGET in
    // /api/chat/route.ts are sized together (~19,000 + ~8,000 chars,
    // roughly 4,865 + 2,085 tokens) so that even the worst case —
    // maximum document AND maximum history in the same request — still
    // leaves headroom for the system prompt and the response itself.
    // Configurable via env because this is a property of your Groq
    // plan/tier, not a fixed application limit — raise both together
    // if you're on a higher tier with more TPM headroom.
    const MAX_CHARS = Number(process.env.DOCUMENT_MAX_CHARS) || 19_000;
    const truncated = text.length > MAX_CHARS;
    const finalText = truncated
      ? `${text.slice(0, MAX_CHARS)}\n\n[Content truncated \u2014 document was longer than the ${MAX_CHARS.toLocaleString()} character limit. Increase DOCUMENT_MAX_CHARS in .env.local if your Groq plan has a higher tokens-per-minute limit.]`
      : text;

    return NextResponse.json({ text: finalText, truncated });
  } catch (err) {
    console.error('Document extraction error:', err);
    const message =
      err instanceof Error && err.message === 'Extraction timed out.'
        ? err.message
        : 'Could not extract text from this file. It may be corrupted or password-protected.';
    return NextResponse.json({ error: message }, { status: 422 });
  }
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  // Dynamic import: pdf-parse's module-level code does a debug-mode
  // file read that assumes a specific directory layout, which trips up
  // some bundlers if imported at the top of the file. Importing inside
  // the handler (only when a PDF is actually being processed) avoids
  // that path being evaluated on every cold start.
  const pdfParse = (await import('pdf-parse')).default;
  const result = await pdfParse(buffer);
  return result.text;
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth');
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}
