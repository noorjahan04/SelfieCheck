import { fileURLToPath } from 'node:url';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. Run "npm run setup" first.`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: required('JWT_SECRET'),
  linkTtlMinutes: Number(process.env.LINK_TTL_MINUTES ?? 30),
  publicAppUrl: process.env.PUBLIC_APP_URL ?? 'http://localhost:5173',
  dataDir: process.env.DATA_DIR ?? fileURLToPath(new URL('../data', import.meta.url)),
  sessionHours: 8,
  maxUploadBytes: 8 * 1024 * 1024,
  isProduction: process.env.NODE_ENV === 'production',
};
