/** Run creation (single / comparison / batch) and batch progress. */
import { auditLog } from '../utils/auditLog.js';
import { sendSuccess } from '../views/responseView.js';
import { toBatchView } from '../views/researchViews.js';

export function createRunController({ runService, runControlService }) {
  return {
    async create(req, res) {
      const owner = req.user.id;
      const { batchId, jobs } = await runService.create(req.validated, owner);
      auditLog(req, 'run.create', { batchId, count: jobs.length });
      const view = toBatchView(await runService.progress(batchId, owner));
      res.location(view.links.self);
      return sendSuccess(res, view, { status: 202 });
    },

    async batch(req, res) {
      return sendSuccess(res, toBatchView(await runService.progress(req.params.id, req.user.id)));
    },

    async retryBatch(req, res) {
      const result = await runControlService.retryBatch(req.params.id, req.user.id);
      auditLog(req, 'batch.retry', { batchId: req.params.id, retried: result.retried });
      return sendSuccess(res, { ...result, batch: toBatchView(await runService.progress(req.params.id, req.user.id)) });
    },

    async cancelBatch(req, res) {
      const result = await runControlService.cancelBatch(req.params.id, req.user.id);
      auditLog(req, 'batch.cancel', { batchId: req.params.id, cancelled: result.cancelled });
      return sendSuccess(res, { ...result, batch: toBatchView(await runService.progress(req.params.id, req.user.id)) });
    },

    async retryJob(req, res) {
      const result = await runControlService.retryJob(req.params.id, req.user.id);
      auditLog(req, 'run.retry', { id: req.params.id });
      return sendSuccess(res, result);
    },
  };
}
