import { Schema, model } from 'mongoose';

const activitySchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: [true, 'User is required'] },
  team: { type: Schema.Types.ObjectId, ref: 'Team', required: [true, 'Team is required'] },
  type: { type: String, required: [true, 'Activity type is required'] },
  minutes: { type: Number, required: [true, 'Activity minutes are required'] },
  points: { type: Number, required: [true, 'Activity points are required'] },
  occurredAt: { type: Date, required: [true, 'Activity date is required'] },
});

export const Activity = model('Activity', activitySchema);
