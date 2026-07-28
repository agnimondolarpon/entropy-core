import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Chat } from '@/models/Chat';
import { Message } from '@/models/Message';

interface PatchBody {
  title?: string;
  starred?: boolean;
  projectId?: string | null;
}

// Every handler below re-derives the Mongo user from the Clerk session
// and includes { userId: user._id } in the Chat query. That's not
// redundant with auth() — it's what stops user A from renaming or
// deleting user B's chat by guessing an ID, since a chat ID alone
// doesn't prove ownership.
async function getOwnedChat(clerkId: string, chatId: string) {
  const user = await User.findOne({ clerkId });
  if (!user) return { user: null, chat: null };
  const chat = await Chat.findOne({ _id: chatId, userId: user._id });
  return { user, chat };
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  const { id } = await params;
  let body: PatchBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  await connectDB();
  const { chat } = await getOwnedChat(clerkId, id);
  if (!chat) {
    return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
  }

  if (typeof body.title === 'string') {
    const trimmed = body.title.trim();
    if (!trimmed) {
      return NextResponse.json(
        { error: 'Title cannot be empty' },
        { status: 400 }
      );
    }
    chat.title = trimmed.slice(0, 100); // guard against pasted essays as a title
  }
  if (typeof body.starred === 'boolean') {
    chat.starred = body.starred;
  }
  if (body.projectId !== undefined) {
    // Explicit null clears the project (spec's "Add to project" also
    // implies its reverse — removing a chat from a project).
    if (body.projectId === null) {
      chat.projectId = null;
    } else if (mongoose.isValidObjectId(body.projectId)) {
      chat.projectId = new mongoose.Types.ObjectId(body.projectId);
    } else {
      return NextResponse.json(
        { error: 'Invalid projectId' },
        { status: 400 }
      );
    }
  }

  await chat.save();

  return NextResponse.json({
    id: String(chat._id),
    title: chat.title,
    starred: chat.starred,
    projectId: chat.projectId ? String(chat.projectId) : null,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  const { id } = await params;
  await connectDB();
  const { chat } = await getOwnedChat(clerkId, id);
  if (!chat) {
    return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
  }

  // Spec calls this "permanently removes this chat" — we delete the
  // Chat document and every Message under it together so nothing
  // orphaned is left behind in the messages collection.
  await Message.deleteMany({ chatId: chat._id });
  await Chat.deleteOne({ _id: chat._id });

  return NextResponse.json({ deleted: true });
}
