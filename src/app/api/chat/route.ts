import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';
import { Message, type IAttachment } from '@/models/Message';
import { getGroqChatCompletion, type GroqMessage } from '@/lib/groq';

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

interface ChatRequestBody {
  chatId?: string | null;
  message: string;
  attachments?: IAttachment[];
  incognito?: boolean;
  // Accepted for forward-compatibility with the model registry
  // (src/lib/models.ts). Not yet used to pick a backend target since
  // there's exactly one configured Groq model — once a second model is
  // added, this is where its routing decision would happen.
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

  const { chatId, message, attachments = [], incognito = false } = body;

  if (!message?.trim() && attachments.length === 0) {
    return NextResponse.json(
      { error: 'Message or attachment is required' },
      { status: 400 }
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

  // Incognito chats never touch the database — no Chat document, no
  // Message documents. We still need conversation history for this
  // request's Groq call, so the client sends it in the request body
  // instead of us loading it from Mongo.
  if (incognito) {
    const reply = await callGroqSafely([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: message },
    ]);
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
  // gets long.
  const history = await Message.find({ chatId: chat._id })
    .sort({ createdAt: 1 })
    .limit(20)
    .lean();

  const groqMessages: GroqMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
  ];

  const reply = await callGroqSafely(groqMessages);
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
  messages: GroqMessage[]
): Promise<{ content: string } | { error: string }> {
  try {
    const content = await getGroqChatCompletion(messages);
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
