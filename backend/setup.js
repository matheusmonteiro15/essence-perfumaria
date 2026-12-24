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

function buildClientConfig(databaseOverride) {
    const ssl = buildSslConfig();
    const connStr = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
    if (connStr && !databaseOverride) {
        return { connectionString: connStr, ssl };
    }
    return {
        host: process.env.DB_SOCKET_PATH || process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: databaseOverride || process.env.DB_NAME || 'essence_db',
        ssl,
    };
}

async function ensureDatabaseExists(dbName) {
    if (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL) return; // Bancos gerenciados já vêm com o database provisionado

    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        throw new Error(`Nome de banco inválido: ${dbName}`);
    }

    const adminClient = new Client(buildClientConfig('postgres'));
    await adminClient.connect();
    try {
        const { rows } = await adminClient.query(
            'SELECT 1 FROM pg_database WHERE datname = $1',
            [dbName]
        );
        if (rows.length === 0) {
            console.log(`📦 Criando banco de dados "${dbName}"...`);
            await adminClient.query(`CREATE DATABASE "${dbName}"`);
            console.log(`✅ Banco "${dbName}" criado com sucesso!`);
        } else {
            console.log(`ℹ️  Banco "${dbName}" já existe.`);
        }
    } finally {
        await adminClient.end();
    }
}

async function setupDatabase() {
    console.log('🛠️  Iniciando a configuração do banco PostgreSQL...');
    const dbName = process.env.DB_NAME || 'essence_db';

    try {
        await ensureDatabaseExists(dbName);

        const client = new Client(buildClientConfig());
        await client.connect();
        console.log('✅ Conectado ao PostgreSQL com sucesso!');

        try {
            const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
            const sqlScript = fs.readFileSync(schemaPath, 'utf8');

            console.log('📜 Lendo e aplicando database/schema.sql...');
            await client.query(sqlScript);

            console.log('🚀 Banco e 17 tabelas configurados com sucesso no PostgreSQL!');
        } finally {
            await client.end();
        }
    } catch (error) {
        console.error('❌ Erro ao configurar o banco PostgreSQL:\n', error);
        process.exit(1);
    }
}

setupDatabase();
