import mongoose, { Schema, models, model } from 'mongoose';

export interface IAttachment {
  type: 'image' | 'document';
  fileName: string;
  mimeType: string;
  // Images: base64 data URI (already resized/compressed client-side per spec
  // Section 8) so we can send it straight to Grok's vision input without a
  // separate file store.
  dataUrl?: string;
  // Documents (PDF/.docx): we never keep the original file — only the
  // extracted plain text, produced by the serverless extraction route
  // added in a later step. Keeps storage small and avoids holding
  // arbitrary binary uploads in the database.
  extractedText?: string;
}

const AttachmentSchema = new Schema<IAttachment>(
  {
    type: { type: String, enum: ['image', 'document'], required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    dataUrl: { type: String },
    extractedText: { type: String },
  },
  { _id: false }
);

export interface IMessage {
  _id: mongoose.Types.ObjectId;
  chatId: mongoose.Types.ObjectId; // ref: Chat
  role: 'user' | 'assistant';
  content: string;
  attachments: IAttachment[];
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    attachments: { type: [AttachmentSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Fetching a chat's transcript is "messages for this chat, oldest first" —
// this is the index that query needs.
MessageSchema.index({ chatId: 1, createdAt: 1 });

export const Message = models.Message || model<IMessage>('Message', MessageSchema);

export default Message;
