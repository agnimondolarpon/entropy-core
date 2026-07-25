import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Project } from '@/models/Project';
import { Chat } from '@/models/Chat';

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  await connectDB();
  const user = await User.findOne({ clerkId });
  if (!user) {
    return NextResponse.json({ projects: [] });
  }

  const projects = await Project.find({ userId: user._id })
    .sort({ updatedAt: -1 })
    .lean();

  // A chat count per project is worth showing in the list (spec's
  // "Add to project" implies projects group chats), so aggregate it in
  // one query rather than N+1 queries per project.
  const counts = await Chat.aggregate([
    { $match: { userId: user._id, projectId: { $ne: null } } },
    { $group: { _id: '$projectId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  return NextResponse.json({
    projects: projects.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      description: p.description ?? null,
      chatCount: countMap.get(p._id.toString()) ?? 0,
      updatedAt: p.updatedAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  let body: { name?: string; description?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: 'Project name is required' }, { status: 400 });
  }

  await connectDB();
  const user = await User.findOneAndUpdate(
    { clerkId },
    { $setOnInsert: { clerkId } },
    { upsert: true, new: true }
  );

  const project = await Project.create({
    userId: user._id,
    name: name.slice(0, 100),
    description: body.description?.trim().slice(0, 500),
  });

  return NextResponse.json({
    id: project._id.toString(),
    name: project.name,
    description: project.description ?? null,
    chatCount: 0,
  });
}
