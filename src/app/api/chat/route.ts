import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';
import { Message, type IAttachment } from '@/models/Message';
import {
  getGroqChatCompletion,
  type GroqMessage,
  type GroqContentBlock,
} from '@/lib/groq';
import { getModel, DEFAULT_MODEL_ID } from '@/lib/models';

const SYSTEM_PROMPT =
  'You are Banana 1, the assistant inside Entropy Core, a chat workspace. Be helpful, clear, and concise.';

// Auto-title a new chat from its first message — same idea as most chat
// products: not a summary, just a trimmed first line so the sidebar has
// something readable instead of "New chat" for every conversation.
function titleFromFirstMessage(text: string): string {
  const firstLine = text.split('\n')[0].trim();
  if (!firstLine) return 'New chat';
  return firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine;
}

// Maps Entropy Core's model id (src/lib/models.ts) to the actual Groq
// model string via env vars, so this is the one place that needs to
// know both naming schemes.
function resolveGroqModel(modelId: string | undefined): {
  groqModel: string | undefined;
  supportsImages: boolean;
} {
  const model = getModel(modelId ?? DEFAULT_MODEL_ID) ?? getModel(DEFAULT_MODEL_ID);
  if (model?.supportsImages) {
    return { groqModel: process.env.GROQ_VISION_MODEL, supportsImages: true };
  }
  return { groqModel: process.env.GROQ_MODEL, supportsImages: false };
}

// Builds the content for the CURRENT turn only. Images from earlier
// turns in the conversation are represented as a short text stand-in
// rather than re-sent as base64 on every follow-up request — re-
// sending every prior image on every turn would make token/payload
// cost grow with conversation length for no benefit once the model has
// already "seen" and responded to it once.
function buildCurrentTurnContent(
  message: string,
  attachments: IAttachment[],
  supportsImages: boolean
): string | GroqContentBlock[] {
  const images = attachments.filter((a) => a.type === 'image' && a.dataUrl);
  const documents = attachments.filter(
    (a) => a.type === 'document' && a.extractedText
  );

  // Document text becomes part of the plain-text portion of the
  // message — prefixed so the model can tell "here's a file the user
  // attached" apart from what they actually typed, even when both are
  // present in the same turn.
  const textWithDocuments = documents.length
    ? [
        message,
        ...documents.map(
          (d) =>
            `--- Attached file: ${d.fileName} ---\n${d.extractedText}\n--- End of ${d.fileName} ---`
        ),
      ]
        .filter(Boolean)
        .join('\n\n')
    : message;

  if (images.length === 0 || !supportsImages) {
    return textWithDocuments || '(no text)';
  }

  const blocks: GroqContentBlock[] = [];
  if (textWithDocuments) blocks.push({ type: 'text', text: textWithDocuments });
  for (const img of images) {
    blocks.push({ type: 'image_url', image_url: { url: img.dataUrl as string } });
  }
  return blocks;
}

function historyMessageToGroqContent(m: {
  role: string;
  content: string;
  attachments?: IAttachment[];
}): string {
  const hasImage = m.attachments?.some((a) => a.type === 'image');
  const documentNames = (m.attachments ?? [])
    .filter((a) => a.type === 'document')
    .map((a) => a.fileName);

  const notes: string[] = [];
  if (hasImage) {
    notes.push('User previously attached an image in this message.');
  }
  if (documentNames.length > 0) {
    // Unlike images, we don't re-send extracted document text on every
    // follow-up turn either — same reasoning (avoid unbounded prompt
    // growth), but the filename stand-in still lets the model recall
    // "a file called X was shared here" if the user references it later.
    notes.push(
      `User previously attached ${documentNames.length === 1 ? 'a file' : 'files'}: ${documentNames.join(', ')}.`
    );
  }

  if (notes.length === 0) return m.content;
  return m.content ? `${m.content}\n[${notes.join(' ')}]` : `[${notes.join(' ')}]`;
}

interface ChatRequestBody {
  chatId?: string | null;
  message: string;
  attachments?: IAttachment[];
  incognito?: boolean;
  modelId?: string;
}

export async function POST(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const {
    chatId,
    message,
    attachments = [],
    incognito = false,
    modelId,
  } = body;

  if (!message?.trim() && attachments.length === 0) {
    return NextResponse.json(
      { error: 'Message or attachment is required' },
      { status: 400 }
    );
  }

  const { groqModel, supportsImages } = resolveGroqModel(modelId);
  if (!groqModel) {
    // Missing env var for whichever model was selected — a config
    // problem, not a user error, so this is the one case worth a
    // slightly more specific message than the generic Groq failure text.
    return NextResponse.json(
      {
        error:
          'This model isn\u2019t configured on the server yet. Check GROQ_MODEL / GROQ_VISION_MODEL in .env.local.',
      },
      { status: 500 }
    );
  }

  await connectDB();

  // Every write below is scoped to this Mongo user, never the raw Clerk
  // ID — this upsert is how we go from "Clerk says who you are" to "we
  // have a document to attach chats/messages to".
  const user = await User.findOneAndUpdate(
    { clerkId },
    { $setOnInsert: { clerkId } },
    { upsert: true, new: true }
  );

  const currentTurnContent = buildCurrentTurnContent(
    message,
    attachments,
    supportsImages
  );

  // Incognito chats never touch the database — no Chat document, no
  // Message documents. We still need conversation history for this
  // request's Groq call, so the client sends it in the request body
  // instead of us loading it from Mongo.
  if (incognito) {
    const reply = await callGroqSafely(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: currentTurnContent },
      ],
      groqModel
    );
    if ('error' in reply) {
      return NextResponse.json({ error: reply.error }, { status: 502 });
    }
    return NextResponse.json({
      chatId: null,
      incognito: true,
      reply: reply.content,
    });
  }

  // Resolve which Chat document this message belongs to: reuse the one
  // the client passed, or create a fresh one on the first message of a
  // new conversation.
  let chat = chatId ? await Chat.findOne({ _id: chatId, userId: user._id }) : null;
  if (!chat) {
    chat = await Chat.create({
      userId: user._id,
      title: titleFromFirstMessage(message || attachments[0]?.fileName || 'New chat'),
    });
  }

  await Message.create({
    chatId: chat._id,
    role: 'user',
    content: message,
    attachments,
  });

  // Pull prior turns so Groq has context beyond just this one message.
  // Capped at the most recent 20 messages — enough continuity for a
  // normal conversation without the prompt growing unbounded as a chat
  // gets long. Sorted descending + limited + reversed (rather than
  // sorted ascending + limited) specifically to get the most RECENT 20
  // messages — the ascending+limit version would silently return the
  // OLDEST 20 messages in any conversation longer than 20 turns, which
  // is backwards from what "recent context" should mean.
  const recentDescending = await Message.find({ chatId: chat._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  const history = recentDescending.reverse(); // back to chronological order

  const priorMessages = history.slice(0, -1); // everything except the one we just created

  // Defense in depth against Groq's tokens-per-minute limit. Sized
  // together with DOCUMENT_MAX_CHARS in /api/extract-document/route.ts
  // so that even the worst case — a maximum-length document AND a full
  // 20-message history in the same request — stays within an 8,000 TPM
  // budget once the system prompt and the model's own response tokens
  // are accounted for too. This is a rough character-based heuristic,
  // not an exact token count — deliberately conservative so it trims
  // before hitting the actual limit rather than after.
  const HISTORY_CHAR_BUDGET = Number(process.env.HISTORY_CHAR_BUDGET) || 8_000;
  let historyChars = 0;
  const trimmedPriorMessages = [];
  for (let i = priorMessages.length - 1; i >= 0; i--) {
    const contentLength = priorMessages[i].content?.length ?? 0;
    if (historyChars + contentLength > HISTORY_CHAR_BUDGET) break;
    historyChars += contentLength;
    trimmedPriorMessages.unshift(priorMessages[i]);
  }

  const groqMessages: GroqMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...trimmedPriorMessages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: historyMessageToGroqContent({
        role: m.role,
        content: m.content,
        attachments: m.attachments as IAttachment[] | undefined,
      }),
    })),
    { role: 'user', content: currentTurnContent },
  ];

  const reply = await callGroqSafely(groqMessages, groqModel);
  if ('error' in reply) {
    // The user's message is already saved even though the reply failed —
    // that's intentional so a transient Groq error doesn't silently
    // discard what they typed. They can retry and the conversation
    // history is intact.
    return NextResponse.json({ error: reply.error }, { status: 502 });
  }

  await Message.create({
    chatId: chat._id,
    role: 'assistant',
    content: reply.content,
  });

  // Bump updatedAt so this chat sorts to the top of Recents.
  chat.updatedAt = new Date();
  await chat.save();

  return NextResponse.json({
    chatId: chat._id.toString(),
    title: chat.title,
    incognito: false,
    reply: reply.content,
  });
}

async function callGroqSafely(
  messages: GroqMessage[],
  model: string
): Promise<{ content: string } | { error: string }> {
  try {
    const content = await getGroqChatCompletion(messages, model);
    return { content };
  } catch (err) {
    // Logged server-side for debugging; the client only sees a generic
    // message so we don't leak API error internals (rate limit details,
    // key hints, etc.) to the browser.
    console.error('Groq API error:', err);
    return {
      error:
        'Something went wrong reaching the AI model. Please try again in a moment.',
    };
  }
}
