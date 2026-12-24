const couponController = require('../../src/controllers/couponController');
const db = require('../../src/config/database');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
}));

describe('couponController.validate', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      body: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar 400 se o código do cupom não for fornecido', async () => {
    req.body.codigo = '';
    await couponController.validate(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Informe o código do cupom.' });
  });

  test('Deve retornar 404 se o cupom não existir no banco de dados', async () => {
    req.body.codigo = 'CUPOMINEXISTENTE';
    db.query.mockResolvedValueOnce({ rows: [] });

    await couponController.validate(req, res);

    expect(db.query).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Cupom não encontrado.' });
  });

  test('Deve retornar 400 se o cupom estiver inativo', async () => {
    req.body.codigo = 'INATIVO10';
    db.query.mockResolvedValueOnce({
      rows: [{ id: 1, codigo: 'INATIVO10', desconto_percentual: 10, desconto_valor: null, validade: '2030-12-31', ativo: false }],
    });

    await couponController.validate(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Este cupom está desativado.' });
  });

  test('Deve retornar 400 se o cupom estiver expirado', async () => {
    req.body.codigo = 'EXPIRADO10';
    db.query.mockResolvedValueOnce({
      rows: [{ id: 2, codigo: 'EXPIRADO10', desconto_percentual: 10, desconto_valor: null, validade: '2020-01-01', ativo: true }],
    });

    await couponController.validate(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Este cupom está expirado.' });
  });

  test('Deve retornar 200 e informações do cupom caso seja válido', async () => {
    req.body.codigo = 'VALIDO10';
    const validadeFutura = new Date();
    validadeFutura.setDate(validadeFutura.getDate() + 10);

    db.query.mockResolvedValueOnce({
      rows: [
        { id: 3, codigo: 'VALIDO10', desconto_percentual: 10, desconto_valor: null, validade: validadeFutura.toISOString(), ativo: true },
      ],
    });

    await couponController.validate(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 3,
        codigo: 'VALIDO10',
        desconto_percentual: 10,
        message: 'Cupom válido!',
      })
    );
  });

  test('Deve retornar 500 se houver erro no banco', async () => {
    req.body.codigo = 'ERRO';
    db.query.mockRejectedValueOnce(new Error('DB Error'));
    await couponController.validate(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro ao validar cupom.' });
  });
});
