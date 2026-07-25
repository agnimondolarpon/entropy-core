import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';
import { Project } from '@/models/Project';
import { Chat } from '@/models/Chat';

async function getOwnedProject(clerkId: string, projectId: string) {
  const user = await User.findOne({ clerkId });
  if (!user) return { user: null, project: null };
  const project = await Project.findOne({ _id: projectId, userId: user._id });
  return { user, project };
}

// Returns the project's chats — lets the Project detail screen show
// "what's in this project" without a separate /api/chats?projectId=
// query param scheme.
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
  const { user, project } = await getOwnedProject(clerkId, id);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const chats = await Chat.find({ userId: user!._id, projectId: project._id })
    .sort({ updatedAt: -1 })
    .select('_id title starred updatedAt')
    .lean();

  return NextResponse.json({
    project: {
      id: project._id.toString(),
      name: project.name,
      description: project.description ?? null,
    },
    chats: chats.map((c) => ({
      id: c._id.toString(),
      title: c.title,
      starred: c.starred,
      updatedAt: c.updatedAt,
    })),
  });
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
  let body: { name?: string; description?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  await connectDB();
  const { project } = await getOwnedProject(clerkId, id);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  if (typeof body.name === 'string') {
    const trimmed = body.name.trim();
    if (!trimmed) {
      return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 });
    }
    project.name = trimmed.slice(0, 100);
  }
  if (typeof body.description === 'string') {
    project.description = body.description.trim().slice(0, 500);
  }

  await project.save();

  return NextResponse.json({
    id: project._id.toString(),
    name: project.name,
    description: project.description ?? null,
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
  const { user, project } = await getOwnedProject(clerkId, id);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Deleting a project unassigns its chats rather than deleting them —
  // losing a folder shouldn't mean losing the conversations inside it.
  // A user who wants the chats gone too can delete them individually
  // from Recents, which is the explicit, harder-to-do-by-accident path.
  await Chat.updateMany(
    { userId: user!._id, projectId: project._id },
    { $set: { projectId: null } }
  );
  await Project.deleteOne({ _id: project._id });

  return NextResponse.json({ deleted: true });
}
