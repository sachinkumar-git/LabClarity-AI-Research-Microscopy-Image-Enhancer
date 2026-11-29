/**
 * Centralised, validated environment configuration.
 * Fails fast at startup instead of failing later at runtime.
 */
import path from 'node:path';

const toInt = (name, fallback) => {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number.parseInt(raw, 10);
  if (Number.isNaN(value) || value < 0) throw new Error(`Env ${name} must be a non-negative integer`);
  return value;
};

const toList = (raw) => (raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : []);
const toBool = (raw, fallback) => (raw === undefined || raw === '' ? fallback : ['1', 'true', 'yes'].includes(raw.toLowerCase()));

/** Injects MONGODB_USERNAME / MONGODB_PASSWORD into the URI with proper percent-encoding. */
export function withMongoCredentials(uri, username, password) {
  if (!uri || !username) return uri;
  const url = new URL(uri);
  url.username = encodeURIComponent(username);
  url.password = encodeURIComponent(password ?? '');
  return url.toString();
}

function buildConfig() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const isLocal = nodeEnv === 'development' || nodeEnv === 'test';

  const config = {
    nodeEnv,
    isProduction,
    isLocal,
    isTest: nodeEnv === 'test',
    host: process.env.HOST || '127.0.0.1',
    port: toInt('PORT', 5000),
    logLevel: process.env.LOG_LEVEL || (nodeEnv === 'test' ? 'silent' : 'info'),
    trustProxy: toInt('TRUST_PROXY', 0),
    mongoUri: withMongoCredentials(process.env.MONGODB_URI || '', process.env.MONGODB_USERNAME, process.env.MONGODB_PASSWORD),
    corsOrigins: toList(process.env.CORS_ORIGINS || 'http://localhost:5173'),
    allowedHosts: toList(process.env.ALLOWED_HOSTS).map((h) => h.toLowerCase()),
    corpPolicy: process.env.CORP_POLICY || 'same-site',
    ai: {
      baseUrl: (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, ''),
      token: process.env.AI_SERVICE_TOKEN || '',
      timeoutMs: toInt('AI_TIMEOUT_MS', 300_000),
    },
    auth: {
      sessionTtlHours: Math.max(1, toInt('SESSION_TTL_HOURS', 12)),
      cookieSecure: toBool(process.env.COOKIE_SECURE, isProduction),
      registrationMode: (process.env.REGISTRATION_MODE || (isProduction ? 'closed' : 'open')).toLowerCase(),
      maxFailedLogins: Math.max(1, toInt('MAX_FAILED_LOGINS', 10)),
      lockoutMinutes: Math.max(1, toInt('LOCKOUT_MINUTES', 15)),
    },
    upload: {
      maxFileSizeMb: toInt('MAX_UPLOAD_MB', 25),
      maxBatchFiles: Math.max(1, toInt('MAX_BATCH_FILES', 10)),
      maxConcurrent: Math.max(1, toInt('MAX_CONCURRENT_UPLOADS', 2)),
    },
    storageDir: path.resolve(process.env.STORAGE_DIR || './storage'),
    rateLimit: {
      windowMs: toInt('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
      max: toInt('RATE_LIMIT_MAX', 300),
      readMax: toInt('RATE_LIMIT_READ_MAX', 3000),
      uploadMax: toInt('UPLOAD_RATE_LIMIT_MAX', 20),
      expensiveMax: toInt('EXPENSIVE_RATE_LIMIT_MAX', 30),
      authMax: toInt('AUTH_RATE_LIMIT_MAX', 20),
    },
    jobs: {
      concurrency: Math.max(1, toInt('JOB_CONCURRENCY', 1)),
      retentionHours: toInt('JOB_RETENTION_HOURS', 24),
      maxQueued: Math.max(1, toInt('MAX_QUEUED_JOBS', 200)),
      maxActivePerUser: Math.max(1, toInt('MAX_ACTIVE_JOBS_PER_USER', 60)),
    },
    reports: { maxConcurrent: Math.max(1, toInt('MAX_CONCURRENT_REPORTS', 2)) },
  };

  validate(config);
  return Object.freeze(config);
}

function validate(config) {
  const errors = [];
  if (!config.mongoUri && !config.isTest) errors.push('MONGODB_URI is required');
  if (config.ai.token.length < 32 && !config.isLocal) {
    errors.push('AI_SERVICE_TOKEN must be at least 32 characters outside development/test');
  }
  if (config.upload.maxFileSizeMb < 1) errors.push('MAX_UPLOAD_MB must be >= 1');
  if (!['open', 'closed'].includes(config.auth.registrationMode)) errors.push('REGISTRATION_MODE must be open or closed');
  if (config.isProduction) {
    if (!config.allowedHosts.length) errors.push('ALLOWED_HOSTS is required in production (Host header allowlist)');
    if (!config.auth.cookieSecure) errors.push('COOKIE_SECURE cannot be disabled in production (serve over HTTPS)');
    if (config.mongoUri && !hasMongoCredentials(config.mongoUri)) {
      errors.push('MONGODB_URI must authenticate in production (credentials or MONGODB_USERNAME/MONGODB_PASSWORD)');
    }
  }
  if (errors.length) throw new Error(`Invalid configuration:\n - ${errors.join('\n - ')}`);
}

function hasMongoCredentials(uri) {
  try {
    return Boolean(new URL(uri).username);
  } catch {
    return false;
  }
}

export const config = buildConfig();
