/**
 * Liveness / readiness probes for orchestration and monitoring. Public, so they reveal only a
 * status word: versions, devices and dependency details stay behind authentication (/models).
 */
import { isDatabaseConnected } from '../config/database.js';
import { sendSuccess } from '../views/responseView.js';

export function createHealthController({ aiClient }) {
  return {
    /** Process is up. Never touches dependencies. */
    live(req, res) {
      return sendSuccess(res, { status: 'ok' });
    },

    /** DB is required (503 when down); the AI service being down means "degraded". */
    async ready(req, res) {
      const database = isDatabaseConnected();
      let aiService = false;
      try {
        await aiClient.health();
        aiService = true;
      } catch {
        aiService = false;
      }
      const status = !database ? 'unavailable' : aiService ? 'ok' : 'degraded';
      return sendSuccess(res, { status }, { status: database ? 200 : 503 });
    },
  };
}
