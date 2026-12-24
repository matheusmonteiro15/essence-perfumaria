const app = require('./app');
const db = require('./config/database');

const PORT = Number(process.env.PORT || 3001);
const HOST = '0.0.0.0';

const server = app.listen(PORT, HOST, () => {
  console.log(`ESSENCE API executando em http://${HOST}:${PORT}`);
});

// Encerramento gracioso (importante para Google Cloud Run e containers Docker)
function gracefulShutdown(signal) {
  console.log(`${signal} recebido. Encerrando servidor HTTP e pool PostgreSQL...`);
  server.close(async () => {
    try {
      await db.end();
      console.log('Pool PostgreSQL encerrado com sucesso.');
      process.exit(0);
    } catch (error) {
      console.error('Erro ao encerrar pool PostgreSQL:', error);
      process.exit(1);
    }
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
