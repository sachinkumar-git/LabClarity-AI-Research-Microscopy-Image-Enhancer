/**
 * Admission control for GPU work. A global cap keeps the in-process queue bounded (503 when the
 * server is saturated) and a per-user quota stops one account monopolising the GPU (429).
 */
import { JOB_STATUS } from '../config/constants.js';
import { Job } from '../models/Job.js';
import { AppError } from '../utils/AppError.js';

export function createCapacityService({ maxQueued, maxActivePerUser, queueDepth }) {
  return {
    async assertCanQueue(ownerId, adding) {
      if (queueDepth() + adding > maxQueued) {
        throw new AppError('The processing queue is full, please try again later', { status: 503, code: 'SERVER_BUSY' });
      }
      const active = await Job.countDocuments({
        ownerId,
        status: { $in: [JOB_STATUS.QUEUED, JOB_STATUS.PROCESSING] },
      });
      if (active + adding > maxActivePerUser) {
        throw new AppError(
          `You have ${active} active runs; at most ${maxActivePerUser} may be queued or processing at once`,
          { status: 429, code: 'QUOTA_EXCEEDED' },
        );
      }
    },
  };
}
