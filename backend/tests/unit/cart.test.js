const cartController = require('../../src/controllers/cartController');
const db = require('../../src/config/database');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
}));

describe('cartController.addItem', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      user: { id: 5 },
      body: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar 404 se a variação de produto não for encontrada ou estiver inativa', async () => {
    req.body = { variacao_id: 1, quantidade: 1 };
    db.query.mockResolvedValueOnce({ rows: [] });

    await cartController.addItem(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Variação de produto não encontrada ou inativa.' });
  });

  test('Deve retornar 400 se a quantidade solicitada exceder o estoque disponível', async () => {
    req.body = { variacao_id: 1, quantidade: 10 };
    db.query.mockResolvedValueOnce({ rows: [{ id: 1, estoque_qtd: 5, nome: 'Perfume A', volume_ml: 100 }] });

    await cartController.addItem(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Quantidade excede o estoque. Só temos 5 unidades do Perfume A (100ml).',
    });
  });

  test('Deve criar um carrinho caso o usuário não possua um e inserir o item', async () => {
    req.body = { variacao_id: 1, quantidade: 2 };

    // 1. SELECT variacao
    db.query.mockResolvedValueOnce({ rows: [{ id: 1, estoque_qtd: 10, nome: 'Perfume A', volume_ml: 100 }] });
    // 2. SELECT carrinho (vazio)
    db.query.mockResolvedValueOnce({ rows: [] });
    // 3. INSERT carrinho RETURNING id
    db.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    // 4. SELECT itens_carrinho (vazio)
    db.query.mockResolvedValueOnce({ rows: [] });
    // 5. INSERT itens_carrinho
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });

    await cartController.addItem(req, res);

    expect(db.query).toHaveBeenCalledWith('INSERT INTO carrinho (usuario_id) VALUES ($1) RETURNING id', [5]);
    expect(db.query).toHaveBeenCalledWith(
      'INSERT INTO itens_carrinho (carrinho_id, variacao_id, quantidade) VALUES ($1, $2, $3)',
      [42, 1, 2]
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: 'Item adicionado ao carrinho com sucesso!' });
  });

  test('Deve somar a quantidade caso o item já esteja na sacola', async () => {
    req.body = { variacao_id: 1, quantidade: 2 };

    // 1. SELECT variacao
    db.query.mockResolvedValueOnce({ rows: [{ id: 1, estoque_qtd: 10, nome: 'Perfume A', volume_ml: 100 }] });
    // 2. SELECT carrinho (existe, id = 42)
    db.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    // 3. SELECT itens_carrinho (já existe, quantidade = 3)
    db.query.mockResolvedValueOnce({ rows: [{ quantidade: 3 }] });
    // 4. UPDATE itens_carrinho (quantidade atualizada para 5)
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });

    await cartController.addItem(req, res);

    expect(db.query).toHaveBeenCalledWith(
      'UPDATE itens_carrinho SET quantidade = $1 WHERE carrinho_id = $2 AND variacao_id = $3',
      [5, 42, 1]
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: 'Item adicionado ao carrinho com sucesso!' });
  });

  test('Deve retornar 400 se a soma da quantidade atual com a solicitada exceder o estoque', async () => {
    req.body = { variacao_id: 1, quantidade: 4 };

    // 1. SELECT variacao (estoque = 5)
    db.query.mockResolvedValueOnce({ rows: [{ id: 1, estoque_qtd: 5, nome: 'Perfume A', volume_ml: 100 }] });
    // 2. SELECT carrinho (existe, id = 42)
    db.query.mockResolvedValueOnce({ rows: [{ id: 42 }] });
    // 3. SELECT itens_carrinho (já existe, quantidade = 3)
    db.query.mockResolvedValueOnce({ rows: [{ quantidade: 3 }] });

    await cartController.addItem(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Adicionar mais deste item excede o limite do estoque.' });
  });

  test('Deve retornar 500 se houver erro no banco', async () => {
    req.body = { variacao_id: 1, quantidade: 4 };
    db.query.mockRejectedValueOnce(new Error('DB Error'));

    await cartController.addItem(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro interno ao gerenciar sacola.' });
  });
});

describe('cartController.updateItemQuantity', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      params: { variacao_id: 1 },
      body: {},
      user: { id: 5 },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar 400 se a quantidade atualizada for <= 0', async () => {
    req.body.quantidade = 0;
    await cartController.updateItemQuantity(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'A quantidade deve ser maior que zero.' });
  });

  test('Deve retornar 404 se a variação não for encontrada', async () => {
    req.body.quantidade = 5;
    db.query.mockResolvedValueOnce({ rows: [] });

    await cartController.updateItemQuantity(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Variação não encontrada.' });
  });

  test('Deve retornar 400 se a nova quantidade exceder o estoque da variacao', async () => {
    req.body.quantidade = 15;
    db.query.mockResolvedValueOnce({ rows: [{ estoque_qtd: 10 }] });

    await cartController.updateItemQuantity(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Quantidade desejada excede o estoque atual.' });
  });

  test('Deve atualizar a quantidade com sucesso', async () => {
    req.body.quantidade = 5;
    db.query.mockResolvedValueOnce({ rows: [{ estoque_qtd: 10 }] });
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });

    await cartController.updateItemQuantity(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: 'Quantidade atualizada no carrinho.' });
  });

  test('Deve retornar 500 se houver erro no banco ao atualizar quantidade', async () => {
    req.body.quantidade = 5;
    db.query.mockRejectedValueOnce(new Error('DB Error'));

    await cartController.updateItemQuantity(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro ao atualizar carrinho.' });
  });
});

describe('cartController.getCart', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { user: { id: 5 } };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  });

  test('Deve retornar 500 se houver erro no banco ao buscar carrinho', async () => {
    db.query.mockRejectedValueOnce(new Error('DB error'));
    await cartController.getCart(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('Deve retornar os itens e o total calculado', async () => {
    const mockItems = [
      { subtotal: '150.00', produto_nome: 'Perfume A' },
      { subtotal: '50.00', produto_nome: 'Perfume B' },
    ];
    db.query.mockResolvedValueOnce({ rows: mockItems });

    await cartController.getCart(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      itens: mockItems,
      total: 200,
    });
  });
});

describe('cartController.removeItem', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { user: { id: 5 }, params: { variacao_id: 10 } };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  });

  test('Deve retornar 500 se houver erro no banco ao remover item', async () => {
    db.query.mockRejectedValueOnce(new Error('DB error'));
    await cartController.removeItem(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  test('Deve remover item com sucesso', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });
    await cartController.removeItem(req, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: 'Item removido com sucesso.' });
  });
});
