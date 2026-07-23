import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  await connectDB();
  const user = await User.findOne({ clerkId });
  if (!user) {
    return NextResponse.json({ links: [] });
  }

  const shared = await Chat.find({
    userId: user._id,
    shareId: { $ne: null },
  })
    .select('_id title shareId updatedAt')
    .lean();

  return NextResponse.json({
    links: shared.map((c) => ({
      chatId: c._id.toString(),
      title: c.title,
      shareId: c.shareId,
      updatedAt: c.updatedAt,
    })),
  });
}
