/**
 * Data created before accounts existed has no owner. It is never shown to anyone (fail closed)
 * until an operator assigns it to a user with `npm run data:claim -- <email>`. Nothing is deleted.
 */
import { Asset } from '../models/Asset.js';
import { Experiment } from '../models/Experiment.js';
import { Job } from '../models/Job.js';

const unowned = () => ({ $or: [{ ownerId: null }, { ownerId: { $exists: false } }] });
const MODELS = { experiments: Experiment, images: Asset, runs: Job };

export async function countLegacyData() {
  const entries = await Promise.all(Object.entries(MODELS).map(async ([k, M]) => [k, await M.countDocuments(unowned())]));
  const counts = Object.fromEntries(entries);
  return { ...counts, total: entries.reduce((sum, [, n]) => sum + n, 0) };
}

export async function claimLegacyData(ownerId) {
  if (typeof ownerId !== 'string' || !ownerId) throw new Error('claimLegacyData requires a user id');
  const entries = await Promise.all(
    Object.entries(MODELS).map(async ([k, M]) => [k, (await M.updateMany(unowned(), { $set: { ownerId } })).modifiedCount]),
  );
  return Object.fromEntries(entries);
}
