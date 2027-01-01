import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function validObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Activity input is required');
  const { userId, teamId, type, minutes } = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (!validObjectId(userId) || !validObjectId(teamId)) throw httpError(400, 'Valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) throw httpError(400, 'Activity minutes must be positive');
  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');
  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Team input is required');
  const { name, mascot, members } = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'Team name is required');
  const memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members)) throw httpError(400, 'Team members must be an array');
    for (const member of members) {
      if (!validObjectId(member)) throw httpError(400, 'Team member IDs must be valid');
      const exists = await User.exists({ _id: member });
      if (!exists) throw httpError(404, 'Team member not found');
      memberIds.push(new mongoose.Types.ObjectId(member));
    }
  }
  return Team.create({
    name: name.trim(),
    mascot: typeof mascot === 'string' ? mascot : '',
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1 } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  return totals.map((entry, index) => ({
    teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team',
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User not found');
  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus = recentActivity?.type === 'run'
    ? 'endurance'
    : recentActivity?.type === 'strength'
      ? 'strength'
      : typeof user.fitnessGoal === 'string'
        ? user.fitnessGoal
        : undefined;
  const workouts = await Workout.find(activityFocus ? { focus: activityFocus } : {}).lean();
  if (!workouts.length) {
    const fallback = await Workout.find().limit(1).lean();
    return fallback.map((workout) => ({
      ...workout,
      reason: `Suggested for ${user.name}'s ${user.fitnessGoal ?? 'fitness'} goal`,
    }));
  }
  return workouts.map((workout) => ({
    ...workout,
    reason: `Matches ${recentActivity?.type ?? user.fitnessGoal ?? 'your'} activity and fitness goal`,
  }));
}

export { User };
