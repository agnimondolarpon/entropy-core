import mongoose, { Schema, models, model } from 'mongoose';

export interface IUser {
  _id: mongoose.Types.ObjectId;
  clerkId: string; // Clerk's user.id — the single source of truth for identity
  accentColor: string; // hex value, one of the 6 spec swatches (default: Signal Amber)
  fontStyle: 'default' | 'serif' | 'monospace' | 'dyslexic'; // Settings → Appearance → font style
  hapticsEnabled: boolean; // no-op on web, kept for parity with the spec's toggle
  voiceEnabled: boolean; // Settings → Voice
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    clerkId: { type: String, required: true, unique: true, index: true },
    accentColor: { type: String, default: '#E8935A' }, // Signal Amber, spec's default
    fontStyle: {
      type: String,
      enum: ['default', 'serif', 'monospace', 'dyslexic'],
      default: 'default',
    },
    hapticsEnabled: { type: Boolean, default: true },
    voiceEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Prevent Next.js dev-mode hot-reload from redefining the model on every
// file change, which throws "Cannot overwrite model once compiled".
export const User = models.User || model<IUser>('User', UserSchema);

export default User;
