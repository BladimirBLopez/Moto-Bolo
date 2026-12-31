import 'server-only';
import { neon } from '@neondatabase/serverless';

let cachedUrl;
let cachedSql;

/** Return the shared Neon HTTP client for this serverless isolate. */
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL no está configurada.');
  if (!cachedSql || cachedUrl !== url) {
    cachedSql = neon(url);
    cachedUrl = url;
  }
  return cachedSql;
}
