import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../.env') });

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be set to a secret of at least 32 characters.');
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}

const port = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.');
}

const mongoUri = process.env.MONGODB_URI?.trim();
if (nodeEnv === 'production' && !mongoUri) {
  throw new Error('MONGODB_URI must be configured in production.');
}

const clientOrigins = (process.env.CLIENT_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
if (nodeEnv === 'production' && !process.env.CLIENT_ORIGINS?.trim()) {
  throw new Error('CLIENT_ORIGINS must be configured in production.');
}

const trustProxy = Number(process.env.TRUST_PROXY ?? 0);
if (!Number.isInteger(trustProxy) || trustProxy < 0 || trustProxy > 10) {
  throw new Error('TRUST_PROXY must be an integer between 0 and 10.');
}

export const env = {
  nodeEnv,
  port,
  mongoUri: mongoUri ?? 'mongodb://127.0.0.1:27017/infinix_store',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientOrigins,
  trustProxy,
  currency: (process.env.CURRENCY ?? 'USD').toUpperCase(),
  adminName: process.env.ADMIN_NAME?.trim(),
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD,
};
