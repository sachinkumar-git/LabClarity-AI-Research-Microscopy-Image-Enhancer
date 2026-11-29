/** HTTP hardening: secure headers, CORS allowlist, body size limits. */
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';

export function securityMiddleware({ corsOrigins, corpPolicy = 'same-site', auth }) {
  return [
    helmet({
      // same-site by default: other sites cannot embed images; a same-site API subdomain still works.
      crossOriginResourcePolicy: { policy: corpPolicy },
      strictTransportSecurity: auth?.cookieSecure ? { maxAge: 31_536_000 } : false,
    }),
    cors({
      origin: corsOrigins,
      credentials: true, // session cookie for a cross-origin VITE_API_BASE_URL deployment
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-Requested-With'],
      maxAge: 600,
    }),
    express.json({ limit: '100kb' }),
    express.urlencoded({ extended: false, limit: '100kb' }),
  ];
}
