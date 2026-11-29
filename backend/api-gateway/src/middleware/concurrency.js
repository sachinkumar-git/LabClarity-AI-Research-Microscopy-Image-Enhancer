/**
 * Caps how many expensive requests (memory-buffered uploads, PDF rendering) run at once.
 * Excess requests are refused immediately with 503 + Retry-After instead of piling up in memory.
 */
import { AppError } from '../utils/AppError.js';

export function createConcurrencyGate(max, message = 'Server is busy, please retry shortly') {
  let active = 0;
  const gate = function concurrencyGate(req, res, next) {
    if (active >= max) {
      res.set('Retry-After', '5');
      return next(new AppError(message, { status: 503, code: 'SERVER_BUSY' }));
    }
    active += 1;
    let released = false;
    const release = () => {
      if (!released) {
        released = true;
        active -= 1;
      }
    };
    res.on('finish', release);
    res.on('close', release);
    return next();
  };
  gate.active = () => active;
  return gate;
}
