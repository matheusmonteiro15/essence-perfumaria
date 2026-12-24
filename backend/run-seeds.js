require('dotenv').config();
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

function buildSslConfig() {
    if (process.env.DB_SSL === 'false') return false;
    if (process.env.DB_SSL === 'true') return { rejectUnauthorized: false };
    if (process.env.DATABASE_URL) {
        const isLocal = process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1');
        return isLocal ? false : { rejectUnauthorized: false };
    }
    const host = process.env.DB_HOST || '127.0.0.1';
    if (process.env.DB_SOCKET_PATH || host === '127.0.0.1' || host === 'localhost') {
        return false;
    }
    return { rejectUnauthorized: false };
}

function buildClientConfig() {
    const ssl = buildSslConfig();
    const connStr = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
    if (connStr) {
        return { connectionString: connStr, ssl };
    }
    return {
        host: process.env.DB_SOCKET_PATH || process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'essence_db',
        ssl,
    };
}

async function runSeeds() {
    console.log('🚀 Iniciando a carga unificada de seeds (40 perfumes + 17 tabelas)...');

    const client = new Client(buildClientConfig());
    try {
        await client.connect();
        console.log('✅ Conectado ao PostgreSQL com sucesso!');

        const seedsPath = path.join(__dirname, '..', 'database', 'seeds.sql');
        const sqlScript = fs.readFileSync(seedsPath, 'utf8');

        console.log('📜 Aplicando database/seeds.sql...');
        await client.query(sqlScript);

        const { rows } = await client.query('SELECT COUNT(*)::int AS total FROM produtos');
        console.log(`👑 Banco populado com sucesso! Total de perfumes no catálogo: ${rows[0].total}.`);

        await client.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro ao rodar as seeds no PostgreSQL:\n', error);
        await client.end().catch(() => {});
        process.exit(1);
    }
}

runSeeds();
