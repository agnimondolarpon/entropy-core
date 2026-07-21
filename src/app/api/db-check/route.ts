import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';

/**
 * Temporary verification route for Step 3. Visiting /api/db-check while
 * signed in confirms three things at once: the DB connects, the User
 * model can read/write, and Clerk's auth() resolves inside a route
 * handler. Safe to delete once Step 3 is confirmed working, or leave in
 * place — it does nothing risky (no writes beyond the current user's own
 * document, no data exposed beyond that document).
 */
export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  await connectDB();

  // findOneAndUpdate with upsert: first visit creates the User document,
  // every subsequent visit just fetches it. This is the pattern every
  // future route will use to go from "Clerk knows who you are" to
  // "we have a Mongo document for you".
  const user = await User.findOneAndUpdate(
    { clerkId: userId },
    { $setOnInsert: { clerkId: userId } },
    { upsert: true, new: true }
  );

  return NextResponse.json({
    status: 'connected',
    user: {
      id: user._id,
      clerkId: user.clerkId,
      accentColor: user.accentColor,
      createdAt: user.createdAt,
    },
  });
}
