import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';

// Powers the Recents list (spec Section 4): most-recently-active chat
// first. updatedAt gets bumped on every new message in /api/chat, so
// sorting by it is equivalent to "most recently chatted in".
export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  await connectDB();

  const user = await User.findOne({ clerkId });
  if (!user) {
    // No User document yet means no chats exist either — an empty list
    // is the correct answer, not an error.
    return NextResponse.json({ chats: [] });
  }

  const chats = await Chat.find({ userId: user._id })
    .sort({ updatedAt: -1 })
    .select('_id title starred projectId shareId updatedAt createdAt')
    .lean();

  return NextResponse.json({
    chats: chats.map((c) => ({
      id: String(c._id),
      title: c.title,
      starred: c.starred,
      projectId: c.projectId ? String(c.projectId) : null,
      shared: Boolean(c.shareId),
      updatedAt: c.updatedAt,
    })),
  });
}
