/** User account. Passwords are stored only as scrypt hashes; the hash never leaves the service layer. */
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';

export const ROLES = Object.freeze({ ADMIN: 'admin', USER: 'user' });
export const EMAIL_PATTERN = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;

const userSchema = new mongoose.Schema(
  {
    publicId: { type: String, default: randomUUID, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, match: EMAIL_PATTERN },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

export const User = mongoose.model('User', userSchema);
