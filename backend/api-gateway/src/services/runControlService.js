/**
 * Batch/run controls: retry failed runs and cancel queued ones.
 * A run that is already processing cannot be interrupted mid-inference; cancel reports how
 * many runs were left running so the UI can say so instead of pretending.
 */
import { JOB_STATUS } from '../config/constants.js';
import { Job } from '../models/Job.js';
import { AppError } from '../utils/AppError.js';
import { ownerFilter } from '../utils/ownership.js';

export function createRunControlService({ storage, capacity, onJobCreated }) {
  async function retry(filter, owner) {
    const failed = await Job.find({ ...filter, ...ownerFilter(owner), status: JOB_STATUS.FAILED });
    if (failed.length) await capacity.assertCanQueue(owner, failed.length);
    for (const job of failed) {
      const { enhanced, enhancedData, diff } = job.files;
      await Promise.all([enhanced, enhancedData, diff].map((key) => storage.remove(key)));
      job.set({
        status: JOB_STATUS.QUEUED,
        errorMessage: undefined,
        startedAt: undefined,
        completedAt: undefined,
        audit: null,
        quality: null,
        metrics: undefined,
        'files.enhanced': undefined,
        'files.enhancedData': undefined,
        'files.diff': undefined,
      });
      await job.save();
      onJobCreated(job);
    }
    return failed.length;
  }

  async function assertExists(filter, owner, message) {
    if (!(await Job.exists({ ...filter, ...ownerFilter(owner) }))) throw AppError.notFound(message);
  }

  return {
    async retryBatch(batchId, owner) {
      await assertExists({ batchId }, owner, 'Batch not found');
      return { retried: await retry({ batchId }, owner) };
    },

    async retryJob(publicId, owner) {
      await assertExists({ publicId }, owner, 'Job not found');
      const retried = await retry({ publicId }, owner);
      if (!retried) throw AppError.conflict('Only failed runs can be retried');
      return { retried };
    },

    async cancelBatch(batchId, owner) {
      await assertExists({ batchId }, owner, 'Batch not found');
      const scope = ownerFilter(owner);
      const result = await Job.updateMany(
        { batchId, ...scope, status: JOB_STATUS.QUEUED },
        { status: JOB_STATUS.FAILED, errorMessage: 'Cancelled by user', completedAt: new Date() },
      );
      const stillRunning = await Job.countDocuments({ batchId, ...scope, status: JOB_STATUS.PROCESSING });
      return { cancelled: result.modifiedCount, stillRunning };
    },
  };
}
