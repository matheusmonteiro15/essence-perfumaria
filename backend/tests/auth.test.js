require('dotenv').config();
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_mock';
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/database');
const bcrypt = require('bcryptjs');

// Mock (Dublê) do Banco de Dados PostgreSQL para os Testes Unitários
jest.mock('../src/config/database', () => ({
  query: jest.fn(),
}));

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('API Módulo de Autenticação AV3', () => {
  const payload_valido = {
    nome: 'Tester Silva',
    email: 'tester@essence.com',
    cpf: '00000000000',
    senha: 'password#123',
    data_nascimento: '1990-01-01',
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  // TESTE 1 (Validação de Email)
  it('Deve rejeitar registro de usuário com e-mail em formato inválido', async () => {
    const payload_invalido = { ...payload_valido, email: 'tester_sem_arroba.com' };

    const response = await request(app).post('/api/auth/register').send(payload_invalido);

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('e-mail em formato válido');
  });

  // TESTE 2 (Validação de Senha Longa)
  it('Deve rejeitar registro de usuário com senha menor que 8 caracteres', async () => {
    const payload_invalido = { ...payload_valido, senha: '123' };

    const response = await request(app).post('/api/auth/register').send(payload_invalido);

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('mínimo 8 caracteres');
  });

  // TESTE 3 (Cadastro Bem-Sucedido - Fluxo de Sucesso)
  it('Deve criar o usuário perfeitamente quando os dados estão válidos', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    db.query.mockResolvedValueOnce({ rows: [{ id: 99 }] });

    const response = await request(app).post('/api/auth/register').send(payload_valido);

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('Usuário cadastrado com sucesso!');
    expect(response.body.userId).toBe(99);
  });

  // TESTE 4 (Regra de Negócio: Impede e-mails já existentes)
  it('Deve bloquear tentativa de registrar usuário que já existe no banco', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 99 }] });

    const response = await request(app).post('/api/auth/register').send(payload_valido);

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('E-mail ou CPF já cadastrado.');
  });

  // TESTE 5 (Login e Emissão de JWT)
  it('Deve realizar o login e retornar um TOKEN válido', async () => {
    const hashMocada = await bcrypt.hash(payload_valido.senha, 10);

    db.query.mockResolvedValueOnce({
      rows: [
        {
          id: 99,
          nome: payload_valido.nome,
          email: payload_valido.email,
          tipo_perfil: 'CLIENTE',
          senha_hash: hashMocada,
        },
      ],
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: payload_valido.email, senha: payload_valido.senha });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('token');
    expect(response.body.user.email).toBe(payload_valido.email);
  });
});
