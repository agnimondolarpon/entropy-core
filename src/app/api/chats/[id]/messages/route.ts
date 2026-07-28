import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';
import { Message, type IAttachment } from '@/models/Message';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  const { id } = await params;
  await connectDB();

  const user = await User.findOne({ clerkId });
  if (!user) {
    return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
  }

  // Ownership check by query, same pattern as the other chat routes —
  // a chat ID alone isn't proof of access.
  const chat = await Chat.findOne({ _id: id, userId: user._id });
  if (!chat) {
    return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
  }

  const messages = await Message.find({ chatId: chat._id })
    .sort({ createdAt: 1 })
    .lean();

  return NextResponse.json({
    chat: {
      id: String(chat._id),
      title: chat.title,
      starred: chat.starred,
      shared: Boolean(chat.shareId),
      projectId: chat.projectId ? String(chat.projectId) : null,
    },
    messages: messages.map((m) => ({
      id: String(m._id),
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
