import fs from 'node:fs';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function resolvePort(rawPort?: string): number | undefined {
  if (!rawPort) return undefined;
  const parsed = Number.parseInt(rawPort, 10);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : undefined;
}

function resolveSslConfig(host?: string): false | { rejectUnauthorized: true; ca?: string } {
  // Never enable TLS on Unix domain sockets (e.g., AI Studio Cloud SQL /app/cloudsql/...)
  if (!host || host.startsWith('/')) {
    return false;
  }
  if (process.env.SQL_SSL !== 'true') {
    return false;
  }
  const rawCa = process.env.SQL_SSL_CA?.trim();
  if (rawCa) {
    return {
      rejectUnauthorized: true,
      ca: rawCa.replace(/\\n/g, '\n'),
    };
  }
  const bundledCaPath = path.resolve(process.cwd(), 'certs/supabase-ca.crt');
  if (fs.existsSync(bundledCaPath)) {
    return {
      rejectUnauthorized: true,
      ca: fs.readFileSync(bundledCaPath, 'utf8'),
    };
  }
  return { rejectUnauthorized: true };
}

export const createPool = () => {
  if (!global._postgresPool) {
    const host = process.env.SQL_HOST;
    const port = resolvePort(process.env.SQL_PORT);
    const ssl = resolveSslConfig(host);

    global._postgresPool = new Pool({
      host,
      ...(port ? { port } : {}),
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      ...(ssl ? { ssl } : {}),
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
