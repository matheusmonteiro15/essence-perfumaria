process.env.STRIPE_SECRET_KEY = 'sk_test_mock';
const orderController = require('../../src/controllers/orderController');
const db = require('../../src/config/database');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
  connect: jest.fn(),
}));

jest.mock('stripe', () => {
  return jest.fn(() => ({
    paymentIntents: {
      create: jest.fn().mockResolvedValue({
        client_secret: 'pi_mock_secret_123',
      }),
    },
  }));
});

describe('orderController.getMyOrders', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { user: { id: 5 } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar o histórico de pedidos do usuário com itens', async () => {
    db.query
      .mockResolvedValueOnce({
        rows: [{ id: 10, numero_pedido: 'PED-001', valor_total: 850, forma_pagamento: 'PIX', status: 'PAGO', data: '2026-06-09' }],
      })
      .mockResolvedValueOnce({
        rows: [{ quantidade: 1, preco_unitario: 850, produto_nome: 'Sauvage', volume_ml: 100, imagem: '/products/sauvage.jpg' }],
      });

    await orderController.getMyOrders(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    const data = res.json.mock.calls[0][0];
    expect(data).toHaveLength(1);
    expect(data[0].itens).toHaveLength(1);
    expect(data[0].itens[0].produto_nome).toBe('Sauvage');
  });

  test('Deve retornar array vazio se o usuário não tiver pedidos', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    await orderController.getMyOrders(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([]);
  });

  test('Deve retornar 500 se houver erro no banco', async () => {
    db.query.mockRejectedValueOnce(new Error('DB Error'));

    await orderController.getMyOrders(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro ao buscar histórico de pedidos.' });
  });
});

describe('orderController.getAllOrders (Admin)', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {};
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar todos os pedidos do sistema', async () => {
    const mockVendas = [
      { id: 1, numero_pedido: 'PED-001', valor_total: 850, status: 'PAGO', cliente_nome: 'João' },
      { id: 2, numero_pedido: 'PED-002', valor_total: 1200, status: 'ENVIADO', cliente_nome: 'Maria' },
    ];
    db.query.mockResolvedValueOnce({ rows: mockVendas });

    await orderController.getAllOrders(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockVendas);
  });

  test('Deve retornar 500 se houver erro no banco', async () => {
    db.query.mockRejectedValueOnce(new Error('DB Error'));

    await orderController.getAllOrders(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro ao buscar pedidos.' });
  });
});

describe('orderController.getOrderLogs', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { query: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar logs sem filtro de venda_id', async () => {
    const mockLogs = [{ id: 1, status_anterior: 'PAGO', status_novo: 'ENVIADO', numero_pedido: 'PED-001' }];
    db.query.mockResolvedValueOnce({ rows: mockLogs });

    await orderController.getOrderLogs(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockLogs);
  });

  test('Deve filtrar logs por venda_id quando informado', async () => {
    req.query.venda_id = 5;
    db.query.mockResolvedValueOnce({
      rows: [{ id: 1, venda_id: 5, status_anterior: 'PAGO', status_novo: 'PROCESSANDO' }],
    });

    await orderController.getOrderLogs(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(db.query).toHaveBeenCalledWith(expect.stringContaining('WHERE l.venda_id = $1'), [5]);
  });

  test('Deve retornar 500 se houver erro no banco', async () => {
    db.query.mockRejectedValueOnce(new Error('DB Error'));

    await orderController.getOrderLogs(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro ao buscar histórico de alterações.' });
  });
});

describe('orderController.updateOrderStatus', () => {
  let req, res;
  beforeEach(() => {
    jest.clearAllMocks();
    req = { params: { id: 10 }, body: { status: 'ENVIADO' }, user: { id: 1, tipo_perfil: 'ADMIN' } };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  });

  test('Deve retornar 400 se o status for inválido', async () => {
    req.body.status = 'STATUS_FALSO';
    await orderController.updateOrderStatus(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('Deve retornar 404 se o pedido não existir', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    await orderController.updateOrderStatus(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('Deve atualizar o status e salvar log', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 10, status: 'PAGO' }] });
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] }); // Update
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] }); // Log
    await orderController.updateOrderStatus(req, res);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('Deve retornar 500 se houver erro no banco ao atualizar status', async () => {
    db.query.mockRejectedValueOnce(new Error('DB Error'));
    await orderController.updateOrderStatus(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('orderController.createPaymentIntent', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { user: { id: 5 } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar 400 se o carrinho não existir', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    await orderController.createPaymentIntent(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Carrinho não encontrado.' });
  });

  test('Deve retornar 400 se o carrinho estiver vazio', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    db.query.mockResolvedValueOnce({ rows: [] });

    await orderController.createPaymentIntent(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'O carrinho está vazio.' });
  });

  test('Deve criar o payment intent com sucesso e retornar 200', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    db.query.mockResolvedValueOnce({ rows: [{ variacao_id: 1, quantidade: 2, preco: 100, nome: 'Perfume' }] });

    await orderController.createPaymentIntent(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      clientSecret: 'pi_mock_secret_123',
      amount: 20000,
    });
  });

  test('Deve retornar 500 em caso de exceção', async () => {
    db.query.mockRejectedValueOnce(new Error('DB error'));

    await orderController.createPaymentIntent(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('orderController.checkout', () => {
  let req, res, mockClient;

  beforeEach(() => {
    jest.clearAllMocks();
    mockClient = {
      query: jest.fn(),
      release: jest.fn(),
    };
    db.connect.mockResolvedValue(mockClient);

    req = {
      user: { id: 5 },
      body: {
        endereco_id: 1,
        forma_pagamento: 'PIX',
        stripe_payment_id: 'pix_simulado',
        cupom_codigo: null,
      },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar erro se o carrinho não for encontrado', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // Carrinho não encontrado
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    await orderController.checkout(req, res);

    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockClient.release).toHaveBeenCalled();
  });

  test('Deve retornar erro se o carrinho estiver vazio', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 42 }] }) // Carrinho existe
      .mockResolvedValueOnce({ rows: [] }) // Sem itens
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    await orderController.checkout(req, res);

    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('Deve retornar erro se estoque for insuficiente', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 42 }] }) // Carrinho
      .mockResolvedValueOnce({ rows: [{ variacao_id: 1, quantidade: 5, preco: 850, estoque_qtd: 2 }] }) // Estoque insuficiente
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    await orderController.checkout(req, res);

    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Produto sem estoque suficiente.' });
  });

  test('Deve processar checkout com sucesso (PIX, sem cupom)', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 42 }] }) // Carrinho
      .mockResolvedValueOnce({ rows: [{ variacao_id: 1, quantidade: 1, preco: 850, estoque_qtd: 10 }] }) // Itens
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // UPDATE estoque
      .mockResolvedValueOnce({ rows: [{ id: 100 }] }) // INSERT venda RETURNING id
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // INSERT itens_venda
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // DELETE itens_carrinho
      .mockResolvedValueOnce({ rows: [] }); // COMMIT

    await orderController.checkout(req, res);

    expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
    expect(res.status).toHaveBeenCalledWith(201);
    const data = res.json.mock.calls[0][0];
    expect(data.message).toBe('Pedido realizado com sucesso!');
    expect(data.numero_pedido).toMatch(/^PED-/);
    expect(data.valor_total).toBe(850);
  });

  test('Deve aplicar cupom percentual corretamente no checkout', async () => {
    req.body.cupom_codigo = 'DESC10';
    mockClient.query
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 42 }] }) // Carrinho
      .mockResolvedValueOnce({ rows: [{ variacao_id: 1, quantidade: 1, preco: 1000, estoque_qtd: 10 }] }) // Itens
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // UPDATE estoque
      .mockResolvedValueOnce({ rows: [{ id: 1, desconto_percentual: 10, desconto_valor: null, validade: '2027-12-31', ativo: true }] }) // Cupom DESC10
      .mockResolvedValueOnce({ rows: [{ id: 101 }] }) // INSERT venda RETURNING id
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // INSERT itens_venda
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // DELETE itens_carrinho
      .mockResolvedValueOnce({ rows: [] }); // COMMIT

    await orderController.checkout(req, res);

    expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
    expect(res.status).toHaveBeenCalledWith(201);
    const data = res.json.mock.calls[0][0];
    expect(data.valor_total).toBe(900);
  });

  test('Deve buscar endereço padrão quando endereco_id não é informado', async () => {
    req.body.endereco_id = null;
    mockClient.query
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 42 }] }) // Carrinho
      .mockResolvedValueOnce({ rows: [{ variacao_id: 1, quantidade: 1, preco: 500, estoque_qtd: 10 }] }) // Itens
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // UPDATE estoque
      .mockResolvedValueOnce({ rows: [{ id: 99 }] }) // SELECT endereço padrão
      .mockResolvedValueOnce({ rows: [{ id: 102 }] }) // INSERT venda RETURNING id
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // INSERT itens_venda
      .mockResolvedValueOnce({ rowCount: 1, rows: [] }) // DELETE itens_carrinho
      .mockResolvedValueOnce({ rows: [] }); // COMMIT

    await orderController.checkout(req, res);

    expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('Deve fazer rollback e retornar 400 se ocorrer exceção não mapeada', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockRejectedValueOnce(new Error('Unexpected DB Error'))
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    await orderController.checkout(req, res);
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unexpected DB Error' });
  });
});
