import mongoose, { Schema, models, model } from 'mongoose';

export interface IProject {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId; // ref: User
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Project = models.Project || model<IProject>('Project', ProjectSchema);

export default Project;
