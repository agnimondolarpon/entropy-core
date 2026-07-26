import mongoose, { Schema, models, model } from 'mongoose';

export interface IChat {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId; // ref: User
  projectId?: mongoose.Types.ObjectId | null; // ref: Project — "Add to project"
  title: string; // auto-generated from first message, or renamed by user
  starred: boolean;
  shareId?: string | null; // set when the user generates a public share link
  createdAt: Date;
  updatedAt: Date; // doubles as "last activity" for sorting Recents
}

const ChatSchema = new Schema<IChat>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    title: { type: String, required: true, trim: true, default: 'New chat' },
    starred: { type: Boolean, default: false },
    shareId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

// Recents list is "chats for this user, most recent first" — this compound
// index makes that the fast path instead of a full collection scan.
ChatSchema.index({ userId: 1, updatedAt: -1 });

export const Chat = models.Chat || model<IChat>('Chat', ChatSchema);

export default Chat;
