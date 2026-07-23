import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { connectDB } from '@/lib/db';
import { User } from '@/models/User';

// The six starter swatches from spec Section 7. Validated server-side so
// a PATCH can't set accentColor to an arbitrary string — this keeps the
// picker's UI (which only ever offers these six) as the actual source of
// truth, not just a suggestion.
const VALID_ACCENT_COLORS = [
  '#E8935A', // Signal Amber (default)
  '#3B82F6', // Electric Blue
  '#10B981', // Emerald Green
  '#8B5CF6', // Violet Purple
  '#EF4444', // Crimson Red
  '#14B8A6', // Cyan Teal
];

const VALID_FONT_STYLES = ['default', 'serif', 'monospace', 'dyslexic'];

interface SettingsPatchBody {
  accentColor?: string;
  fontStyle?: string;
  hapticsEnabled?: boolean;
  voiceEnabled?: boolean;
}

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  await connectDB();
  const user = await User.findOneAndUpdate(
    { clerkId },
    { $setOnInsert: { clerkId } },
    { upsert: true, new: true }
  );

  return NextResponse.json({
    accentColor: user.accentColor,
    fontStyle: user.fontStyle,
    hapticsEnabled: user.hapticsEnabled,
    voiceEnabled: user.voiceEnabled,
  });
}

export async function PATCH(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }

  let body: SettingsPatchBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (body.accentColor && !VALID_ACCENT_COLORS.includes(body.accentColor)) {
    return NextResponse.json({ error: 'Invalid accentColor' }, { status: 400 });
  }
  if (body.fontStyle && !VALID_FONT_STYLES.includes(body.fontStyle)) {
    return NextResponse.json({ error: 'Invalid fontStyle' }, { status: 400 });
  }

  await connectDB();

  const update: Record<string, unknown> = {};
  if (body.accentColor) update.accentColor = body.accentColor;
  if (body.fontStyle) update.fontStyle = body.fontStyle;
  if (typeof body.hapticsEnabled === 'boolean') {
    update.hapticsEnabled = body.hapticsEnabled;
  }
  if (typeof body.voiceEnabled === 'boolean') {
    update.voiceEnabled = body.voiceEnabled;
  }

  const user = await User.findOneAndUpdate(
    { clerkId },
    { $set: update, $setOnInsert: { clerkId } },
    { upsert: true, new: true }
  );

  return NextResponse.json({
    accentColor: user.accentColor,
    fontStyle: user.fontStyle,
    hapticsEnabled: user.hapticsEnabled,
    voiceEnabled: user.voiceEnabled,
  });
}
