import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';
import { Message, type IAttachment } from '@/models/Message';

// The Library is not a separate collection — documents already live as
// attachments on individual Message documents (Step 9). Rather than
// duplicate that data into a new model, this aggregates across all of
// the user's messages to find every document attachment, joined back
// to its parent chat so the user can jump to the conversation it came
// from. Simpler to keep in sync (there's only one source of truth) at
// the cost of a heavier query than a dedicated collection would need —
// an acceptable trade for how infrequently this list is likely to be
// opened compared to, say, the Recents list.
export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  await connectDB();
  const user = await User.findOne({ clerkId });
  if (!user) {
    return NextResponse.json({ documents: [] });
  }

  const userChatIds = await Chat.find({ userId: user._id }).select('_id title').lean();
  const chatTitleById = new Map(
    userChatIds.map((c) => [c._id.toString(), c.title])
  );

  const messagesWithDocs = await Message.find({
    chatId: { $in: userChatIds.map((c) => c._id) },
    'attachments.type': 'document',
  })
    .select('chatId attachments createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const documents = messagesWithDocs.flatMap((m) =>
    (m.attachments ?? [])
      .filter((a: IAttachment) => a.type === 'document')
      .map((a: IAttachment) => ({
        fileName: a.fileName,
        chatId: m.chatId.toString(),
        chatTitle: chatTitleById.get(m.chatId.toString()) ?? 'Untitled chat',
        attachedAt: m.createdAt,
      }))
  );

  return NextResponse.json({ documents });
}
