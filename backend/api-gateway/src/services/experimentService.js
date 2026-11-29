/** Experiments: CRUD plus summary counts, scoped to their owner. Deleting cascades to images and runs. */
import { Asset } from '../models/Asset.js';
import { Experiment } from '../models/Experiment.js';
import { Job } from '../models/Job.js';
import { AppError } from '../utils/AppError.js';
import { ownerFilter, ownerIdFor } from '../utils/ownership.js';

export function createExperimentService({ getAssetService }) {
  async function findByPublicId(publicId, owner) {
    const experiment = await Experiment.findOne({ publicId, ...ownerFilter(owner) });
    if (!experiment) throw AppError.notFound('Experiment not found');
    return experiment;
  }

  /** `ids` must already be owner-scoped (they come from findByPublicId/list). */
  async function countsFor(ids) {
    const group = (Model) =>
      Model.aggregate([{ $match: { experimentId: { $in: ids } } }, { $group: { _id: '$experimentId', n: { $sum: 1 } } }]);
    const [assets, jobs] = await Promise.all([group(Asset), group(Job)]);
    const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
    return { assets: toMap(assets), jobs: toMap(jobs) };
  }

  return {
    findByPublicId,
    countsFor,

    create(input, owner) {
      return Experiment.create({ ...input, ownerId: ownerIdFor(owner) });
    },

    async list(owner, { limit = 100 } = {}) {
      const experiments = await Experiment.find(ownerFilter(owner)).sort({ updatedAt: -1 }).limit(limit);
      return { experiments, counts: await countsFor(experiments.map((e) => e.publicId)) };
    },

    async update(publicId, changes, owner) {
      const experiment = await findByPublicId(publicId, owner);
      experiment.set(changes);
      return experiment.save();
    },

    async remove(publicId, owner) {
      await findByPublicId(publicId, owner);
      const scope = ownerFilter(owner);
      const assets = await Asset.find({ experimentId: publicId, ...scope }).select('publicId');
      for (const { publicId: assetId } of assets) await getAssetService().remove(assetId, owner);
      await Job.deleteMany({ experimentId: publicId, assetId: { $exists: false }, ...scope });
      await Experiment.deleteOne({ publicId, ...scope });
    },
  };
}
