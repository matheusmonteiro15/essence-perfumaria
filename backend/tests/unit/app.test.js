process.env.STRIPE_SECRET_KEY = 'sk_test_mock';
const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/database');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
}));

describe('App Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    test('Deve retornar status 200 e json de saude', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'essence-api' });
    });
  });

  describe('GET /test-db', () => {
    test('Deve retornar tabelas se conectado com sucesso', async () => {
      const mockTables = [{ tablename: 'produtos' }];
      db.query.mockResolvedValueOnce({ rows: mockTables });

      const res = await request(app).get('/test-db');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('Banco Conectado! ✅');
      expect(res.body.tabelas_no_banco).toEqual(mockTables);
    });

    test('Deve retornar 500 se o banco falhar', async () => {
      db.query.mockRejectedValueOnce(new Error('DB falhou'));

      const res = await request(app).get('/test-db');

      expect(res.status).toBe(500);
      expect(res.body.error).toBe('Ocorreu um erro ao conectar no PostgreSQL.');
    });
  });

  describe('POST /api/products/seed (Segurança)', () => {
    const originalEnv = process.env.NODE_ENV;

    afterEach(() => {
      process.env.NODE_ENV = originalEnv;
    });

    test('Deve bloquear endpoint de seed em produção com status 403', async () => {
      process.env.NODE_ENV = 'production';
      const res = await request(app).post('/api/products/seed');

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Endpoint de seed desabilitado em produção.');
    });

    test('Deve exigir autenticação fora de produção (401 sem token)', async () => {
      process.env.NODE_ENV = 'test';
      const res = await request(app).post('/api/products/seed');

      expect(res.status).toBe(401);
    });
  });
});
