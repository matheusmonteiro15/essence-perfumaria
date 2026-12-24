const { Pool } = require('pg');
require('dotenv').config();

function buildSslConfig() {
  if (process.env.DB_SSL === 'false') return false;
  if (process.env.DB_SSL === 'true') return { rejectUnauthorized: false };

  if (process.env.DATABASE_URL) {
    const isLocal =
      process.env.DATABASE_URL.includes('localhost') ||
      process.env.DATABASE_URL.includes('127.0.0.1');
    return isLocal ? false : { rejectUnauthorized: false };
  }

  const host = process.env.DB_HOST || '127.0.0.1';
  if (process.env.DB_SOCKET_PATH || host === '127.0.0.1' || host === 'localhost') {
    return false;
  }

  return { rejectUnauthorized: false };
}

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: buildSslConfig(),
      max: 10,
      idleTimeoutMillis: 30000,
    }
  : {
      host: process.env.DB_SOCKET_PATH || process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'essence_db',
      ssl: buildSslConfig(),
      max: 10,
      idleTimeoutMillis: 30000,
    };

// Pool de conexões PostgreSQL (compatível com Local Desktop, Cloud SQL socket e DATABASE_URL)
const pool = new Pool(poolConfig);

module.exports = pool;
