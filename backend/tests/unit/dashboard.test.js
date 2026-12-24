const dashboardController = require('../../src/controllers/dashboardController');
const db = require('../../src/config/database');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
}));

describe('dashboardController.getMetrics', () => {
  let req, res;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {};
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  test('Deve retornar todas as métricas do dashboard com status 200', async () => {
    // Mock de todas as 14 queries paralelas do Promise.all
    db.query
      // KPIs
      .mockResolvedValueOnce({ rows: [{ faturamento: 150000 }] })
      .mockResolvedValueOnce({ rows: [{ total: 42 }] })
      .mockResolvedValueOnce({ rows: [{ ticket_medio: 3571 }] })
      .mockResolvedValueOnce({ rows: [{ total: 120 }] })
      .mockResolvedValueOnce({ rows: [{ total: 40 }] })
      .mockResolvedValueOnce({ rows: [{ total: 500 }] })
      // Gráficos
      .mockResolvedValueOnce({ rows: [{ mes: '2026-05', quantidade: 10, faturamento: 50000 }] })
      .mockResolvedValueOnce({ rows: [{ status: 'PAGO', quantidade: 20 }, { status: 'ENVIADO', quantidade: 15 }] })
      .mockResolvedValueOnce({ rows: [{ categoria: 'Nicho', total_vendido: 30 }] })
      // Tabelas
      .mockResolvedValueOnce({ rows: [{ nome: 'Sauvage', marca: 'Dior', total_vendido: 15, receita: 11250 }] })
      .mockResolvedValueOnce({ rows: [{ nome: 'Aventus', marca: 'Creed', total_favoritos: 8 }] })
      .mockResolvedValueOnce({
        rows: [{ numero_pedido: 'PED-001', cliente: 'João', valor_total: 850, status: 'PAGO', data: '2026-06-09', forma_pagamento: 'PIX' }],
      })
      .mockResolvedValueOnce({ rows: [{ nome: 'Oud Wood', marca: 'Tom Ford', volume_ml: 100, estoque_qtd: 2, preco: 2490 }] })
      .mockResolvedValueOnce({
        rows: [{ status_anterior: 'PAGO', status_novo: 'ENVIADO', admin_nome: 'Admin', data_alteracao: '2026-06-09', numero_pedido: 'PED-001' }],
      });

    await dashboardController.getMetrics(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    const responseData = res.json.mock.calls[0][0];

    expect(responseData.kpis.faturamento).toBe(150000);
    expect(responseData.kpis.totalPedidos).toBe(42);
    expect(responseData.kpis.ticketMedio).toBe(3571);
    expect(responseData.kpis.totalClientes).toBe(120);
    expect(responseData.kpis.totalProdutos).toBe(40);
    expect(responseData.kpis.totalEstoque).toBe(500);

    expect(responseData.vendasPorMes).toHaveLength(1);
    expect(responseData.statusPedidos).toHaveLength(2);
    expect(responseData.topCategorias).toHaveLength(1);
    expect(responseData.topVendidos).toHaveLength(1);
    expect(responseData.topFavoritados).toHaveLength(1);
    expect(responseData.pedidosRecentes).toHaveLength(1);
    expect(responseData.estoqueBaixo).toHaveLength(1);
    expect(responseData.ultimosLogs).toHaveLength(1);
  });

  test('Deve retornar 500 se houver erro no banco de dados', async () => {
    db.query.mockRejectedValueOnce(new Error('DB Connection Lost'));

    await dashboardController.getMetrics(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro ao carregar métricas.' });
  });

  test('Deve converter corretamente valores numéricos com Number()', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ faturamento: '99999.50' }] })
      .mockResolvedValueOnce({ rows: [{ total: '5' }] })
      .mockResolvedValueOnce({ rows: [{ ticket_medio: '19999.90' }] })
      .mockResolvedValueOnce({ rows: [{ total: '3' }] })
      .mockResolvedValueOnce({ rows: [{ total: '10' }] })
      .mockResolvedValueOnce({ rows: [{ total: '250' }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });

    await dashboardController.getMetrics(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    const data = res.json.mock.calls[0][0];
    expect(data.kpis.faturamento).toBe(99999.5);
    expect(data.kpis.totalPedidos).toBe(5);
    expect(data.kpis.totalEstoque).toBe(250);
    expect(typeof data.kpis.ticketMedio).toBe('number');
  });
});
