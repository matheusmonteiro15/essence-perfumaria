const addressController = require('../../src/controllers/addressController');
const db = require('../../src/config/database');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
}));

describe('addressController.getAddresses', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { user: { id: 1 } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve listar endereços salvos com sucesso (200)', async () => {
    const mockEnderecos = [{ id: 1, titulo: 'Casa', cep: '12345-678', principal: true }];
    db.query.mockResolvedValueOnce({ rows: mockEnderecos });

    await addressController.getAddresses(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(mockEnderecos);
  });

  test('Deve retornar 500 se houver erro no banco', async () => {
    db.query.mockRejectedValueOnce(new Error('DB Error'));
    await addressController.getAddresses(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('addressController.addAddress', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      user: { id: 1 },
      body: { titulo: 'Trabalho', cep: '87654-321', principal: false },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve marcar como principal se for o primeiro endereço cadastrado', async () => {
    // 1. SELECT existing -> vazio
    db.query.mockResolvedValueOnce({ rows: [] });
    // 2. INSERT ... RETURNING *
    db.query.mockResolvedValueOnce({ rows: [{ id: 10, titulo: 'Trabalho', principal: true }] });

    await addressController.addAddress(req, res);

    expect(req.body.principal).toBe(true);
    expect(db.query).toHaveBeenLastCalledWith(
      expect.stringContaining('RETURNING *'),
      expect.arrayContaining([true])
    );
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('Deve remover principal dos outros se cadastrar um endereço principal novo', async () => {
    req.body.principal = true;

    // 1. UPDATE outros principal = FALSE
    db.query.mockResolvedValueOnce({ rowCount: 2, rows: [] });
    // 2. INSERT ... RETURNING *
    db.query.mockResolvedValueOnce({ rows: [{ id: 11, titulo: 'Trabalho', principal: true }] });

    await addressController.addAddress(req, res);

    expect(db.query).toHaveBeenCalledWith('UPDATE enderecos SET principal = FALSE WHERE usuario_id = $1', [1]);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test('Deve retornar 500 se houver erro no banco ao adicionar', async () => {
    db.query.mockRejectedValueOnce(new Error('DB error'));
    await addressController.addAddress(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('addressController.updateAddress', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      user: { id: 1 },
      params: { id: 10 },
      body: { titulo: 'Casa Atualizado', principal: true },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar 404 se o endereço não pertencer ao usuário', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    await addressController.updateAddress(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Endereço não encontrado.' });
  });

  test('Deve atualizar endereço e retornar 200', async () => {
    // 1. SELECT validation -> pertence
    db.query.mockResolvedValueOnce({ rows: [{ id: 10 }] });
    // 2. UPDATE outros (como é principal)
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });
    // 3. UPDATE endereço RETURNING *
    db.query.mockResolvedValueOnce({ rows: [{ id: 10, titulo: 'Casa Atualizado' }] });

    await addressController.updateAddress(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ message: 'Endereço atualizado!' }));
  });

  test('Deve retornar 500 se houver erro no banco ao atualizar', async () => {
    db.query.mockRejectedValueOnce(new Error('DB error'));
    await addressController.updateAddress(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe('addressController.deleteAddress', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {
      user: { id: 1 },
      params: { id: 10 },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar 404 se tentar deletar endereço não pertencente ao usuário', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    await addressController.deleteAddress(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('Deve deletar endereço e retornar 200', async () => {
    // 1. SELECT validation -> pertence
    db.query.mockResolvedValueOnce({ rows: [{ id: 10 }] });
    // 2. DELETE
    db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });

    await addressController.deleteAddress(req, res);

    expect(db.query).toHaveBeenCalledWith('DELETE FROM enderecos WHERE id = $1', [10]);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: 'Endereço removido com sucesso.' });
  });

  test('Deve retornar 500 se houver erro no banco ao deletar', async () => {
    db.query.mockRejectedValueOnce(new Error('DB error'));
    await addressController.deleteAddress(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
