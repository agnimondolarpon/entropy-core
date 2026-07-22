import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { randomBytes } from 'crypto';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';

// Short, URL-safe ID for the public share link — collision odds at this
// length are negligible for this app's scale, and the Chat schema's
// unique index on shareId is the actual backstop if one ever happened.
function generateShareId(): string {
  return randomBytes(6).toString('base64url');
}

export async function POST(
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

  const chat = await Chat.findOne({ _id: id, userId: user._id });
  if (!chat) {
    return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
  }

  // Re-sharing an already-shared chat returns the same link rather than
  // silently invalidating the old one — a link someone already has
  // shouldn't break because the owner tapped Share again.
  if (!chat.shareId) {
    chat.shareId = generateShareId();
    await chat.save();
  }

  return NextResponse.json({ shareId: chat.shareId });
}
