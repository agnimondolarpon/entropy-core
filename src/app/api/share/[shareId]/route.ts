import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Chat, type IChat } from '@/models/Chat';
import { Message, type IAttachment } from '@/models/Message';

// Deliberately public — no auth() call here at all. This is the one
// route in the app designed to be reachable by someone with no account,
// which is the entire point of a share link. The response is scoped
// tightly on purpose: only title, message role/content, and attached
// image data URLs. Never userId, never the owner's Clerk ID, never
// anything from the User document — a share link should reveal the
// conversation, not who owns it or any other account they have.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await params;

  await connectDB();

  // Explicit generic on findOne() rather than letting it infer — without
  // this, chat's type included an array variant that findOne() should
  // never actually produce, which meant the `if (!chat)` null-check below
  // wasn't narrowing chat down to a single object afterward, and
  // chat._id kept failing to typecheck even after the check.
  const chat = await Chat.findOne<IChat>({ shareId }).lean();
  if (!chat) {
    return NextResponse.json({ error: 'This link is invalid or has expired.' }, { status: 404 });
  }

  const messages = await Message.find({ chatId: chat._id })
    .sort({ createdAt: 1 })
    .lean();

  return NextResponse.json({
    title: chat.title,
    messages: messages.map((m) => ({
      role: m.role,
      content: m.content,
      images: (m.attachments ?? [])
        .filter((a: IAttachment) => a.type === 'image' && a.dataUrl)
        .map((a: IAttachment) => a.dataUrl),
      documents: (m.attachments ?? [])
        .filter((a: IAttachment) => a.type === 'document')
        .map((a: IAttachment) => a.fileName),
    })),
  });
}
