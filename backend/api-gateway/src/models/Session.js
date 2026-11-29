/**
 * Server-side session. Only a SHA-256 of the random cookie token is stored, so a database
 * leak does not yield usable sessions. MongoDB's TTL index removes expired sessions.
 */
import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true, match: /^[0-9a-f]{64}$/ },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    ip: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 256 },
  },
  { timestamps: true, versionKey: false },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model('Session', sessionSchema);
