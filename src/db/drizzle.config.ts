import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const sqlHost = process.env.SQL_HOST;
const sqlDbName = process.env.SQL_DB_NAME;
const user = process.env.SQL_ADMIN_USER;
const password = process.env.SQL_ADMIN_PASSWORD;

if (!sqlHost) {
  throw new Error('SQL_HOST must be set in environment variables.');
}
if (!sqlDbName) {
  throw new Error('SQL_DB_NAME must be set in environment variables.');
}
if (!user) {
  throw new Error('SQL_ADMIN_USER must be set in environment variables.');
}
if (!password) {
  throw new Error('SQL_ADMIN_PASSWORD must be set in environment variables.');
}

const parsedPort = process.env.SQL_PORT ? Number.parseInt(process.env.SQL_PORT, 10) : undefined;
const port =
  parsedPort && Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535
    ? parsedPort
    : undefined;
const useSsl = !sqlHost.startsWith('/') && process.env.SQL_SSL === 'true';
const rawCa = process.env.SQL_SSL_CA?.trim();
const bundledCaPath = path.resolve(process.cwd(), 'certs/supabase-ca.crt');
const resolvedCa = rawCa
  ? rawCa.replace(/\\n/g, '\n')
  : fs.existsSync(bundledCaPath)
    ? fs.readFileSync(bundledCaPath, 'utf8')
    : undefined;
const ssl: false | { rejectUnauthorized: true; ca?: string } = useSsl
  ? resolvedCa
    ? { rejectUnauthorized: true, ca: resolvedCa }
    : { rejectUnauthorized: true }
  : false;

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: {
    host: sqlHost,
    ...(port ? { port } : {}),
    user,
    password,
    database: sqlDbName,
    ssl,
  },
  verbose: true,
});
