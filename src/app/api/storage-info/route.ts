import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';
import { Message } from '@/models/Message';

// Spec Section 5/6 describes a 512 MB on-device storage meter. Since
// Entropy Core stores data in MongoDB instead (confirmed early in this
// project), there's no device quota to report against — this endpoint
// reports what "storage usage" actually means here: how much has
// accumulated in your account, not a fraction of a phone-storage cap.
export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  await connectDB();
  const user = await User.findOne({ clerkId });
  if (!user) {
    return NextResponse.json({ chatCount: 0, messageCount: 0, approxBytes: 0 });
  }

  const chatIds = await Chat.find({ userId: user._id }).select('_id').lean();
  const chatCount = chatIds.length;

  const messages = await Message.find({
    chatId: { $in: chatIds.map((c) => c._id) },
  })
    .select('content')
    .lean();

  const messageCount = messages.length;
  // Rough estimate only (UTF-16 in-memory string length, not actual
  // BSON-on-disk size) — good enough for "here's roughly how much
  // you've accumulated", not meant to be a precise billing figure.
  const approxBytes = messages.reduce(
    (sum, m) => sum + (m.content?.length ?? 0) * 2,
    0
  );

  return NextResponse.json({ chatCount, messageCount, approxBytes });
}
