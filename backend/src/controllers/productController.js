const db = require('../config/database');

const productController = {
  // 1. Injetor Automático ("Seed") para evitar erro de Foreign Key (Categorias, Marcas e Famílias)
  async seedDependencies(req, res) {
    try {
      console.log('🌱 Iniciando injeção de dependências...');

      await db.query(`INSERT INTO categorias (id, nome) VALUES (1, 'Alta Perfumaria'), (2, 'Nicho') ON CONFLICT DO NOTHING`);
      await db.query(`INSERT INTO marcas (id, nome) VALUES (1, 'Chanel'), (2, 'Tom Ford') ON CONFLICT DO NOTHING`);
      await db.query(`INSERT INTO familias_olfativas (id, nome) VALUES (1, 'Amadeirado Escuro'), (2, 'Floral Branco') ON CONFLICT DO NOTHING`);

      await db.query(`SELECT setval(pg_get_serial_sequence('categorias', 'id'), COALESCE((SELECT MAX(id) FROM categorias), 1), true)`);
      await db.query(`SELECT setval(pg_get_serial_sequence('marcas', 'id'), COALESCE((SELECT MAX(id) FROM marcas), 1), true)`);
      await db.query(`SELECT setval(pg_get_serial_sequence('familias_olfativas', 'id'), COALESCE((SELECT MAX(id) FROM familias_olfativas), 1), true)`);

      return res.status(200).json({
        message: 'Dependências Base injetadas! Categorias, Marcas e Famílias prontas para uso.',
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao injetar dependências.' });
    }
  },

  async getMenuFilters(req, res) {
    try {
      const { rows: categorias } = await db.query('SELECT nome FROM categorias ORDER BY nome ASC');
      const { rows: marcas } = await db.query('SELECT nome FROM marcas ORDER BY nome ASC');
      const { rows: familias } = await db.query('SELECT nome FROM familias_olfativas ORDER BY nome ASC');

      return res.status(200).json({
        categorias: categorias.map((c) => c.nome),
        marcas: marcas.map((m) => m.nome),
        familias: familias.map((f) => f.nome),
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar filtros do menu' });
    }
  },

  // 2. US17: Criar Perfume (Uso de TRANSAÇÃO SQL para consistência)
  async createProduct(req, res) {
    const {
      nome,
      marca_id,
      categoria_id,
      familia_olfativa_id,
      preco,
      estoque_qtd,
      descricao,
      ingredientes,
      ocasiao_ideal,
      // Dados da "Tabela Filha" (Notas Olfativas)
      topo,
      coracao,
      base,
    } = req.body;

    const client = await db.connect();

    try {
      // Inicia a transação (Se der erro em Produtos ou em Notas, o BD dá Rollback em tudo)
      await client.query('BEGIN');

      // 1. Salvar o Produto (sem preço e estoque base)
      const { rows: productResult } = await client.query(
        `INSERT INTO produtos
         (nome, marca_id, categoria_id, familia_olfativa_id, descricao, ingredientes, ocasiao_ideal)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [nome, marca_id, categoria_id, familia_olfativa_id, descricao, ingredientes, ocasiao_ideal]
      );

      const produto_id = productResult[0].id;

      // 1.5 Salvar a variação inicial
      await client.query(
        'INSERT INTO produto_variacoes (produto_id, volume_ml, preco, estoque_qtd) VALUES ($1, $2, $3, $4)',
        [produto_id, 100, preco, estoque_qtd] // Assume 100ml como default para produtos criados via admin simples
      );

      // 2. Salvar as Notas Olfativas vinculadas ao ID gerado
      if (topo || coracao || base) {
        await client.query(
          'INSERT INTO notas_olfativas (produto_id, topo, coracao, base) VALUES ($1, $2, $3, $4)',
          [produto_id, topo, coracao, base]
        );
      }

      await client.query('COMMIT'); // Efetiva a transação

      return res.status(201).json({
        message: 'Perfume cadastrado com sucesso!',
        produto_id,
      });
    } catch (error) {
      await client.query('ROLLBACK'); // Desfaz alterações se der erro
      console.error('Erro SQL no Módulo Produtos: ', error);
      return res.status(500).json({
        error: 'Erro ao cadastrar o Perfume. Verifique se o marca_id/categoria_id existem.',
      });
    } finally {
      client.release(); // Devolve a conexão pro Pool liberar memória!
    }
  },

  // 3. US06: Listar Produtos (Buscando o JOIN Relacional Completo)
  async getProducts(req, res) {
    try {
      const incluirInativos = req.query.all === 'true';
      const { rows } = await db.query(`
        SELECT
          p.id,
          p.nome,
          p.ativo,
          (SELECT MIN(preco) FROM produto_variacoes WHERE produto_id = p.id) AS preco,
          (SELECT SUM(estoque_qtd)::int FROM produto_variacoes WHERE produto_id = p.id) AS estoque_qtd,
          (SELECT id FROM produto_variacoes WHERE produto_id = p.id ORDER BY preco ASC LIMIT 1) AS variacao_id,
          (SELECT volume_ml FROM produto_variacoes WHERE produto_id = p.id ORDER BY preco ASC LIMIT 1) AS volume_ml,
          (SELECT estoque_qtd FROM produto_variacoes WHERE produto_id = p.id ORDER BY preco ASC LIMIT 1) AS variacao_estoque,
          (
            SELECT COALESCE(
              json_agg(
                json_build_object(
                  'id', sub.id,
                  'volume_ml', sub.volume_ml,
                  'preco', sub.preco,
                  'estoque_qtd', sub.estoque_qtd
                )
              ),
              '[]'::json
            )
            FROM (
              SELECT id, volume_ml, preco, estoque_qtd
              FROM produto_variacoes
              WHERE produto_id = p.id AND ativo = TRUE
              ORDER BY preco ASC
            ) AS sub
          ) AS variacoes,
          p.descricao,
          p.ocasiao_ideal,
          m.nome AS marca,
          c.nome AS categoria,
          f.nome AS familia_olfativa,
          n.topo,
          n.coracao,
          n.base,
          (SELECT url FROM imagens_produto ip WHERE ip.produto_id = p.id AND ip.principal = TRUE LIMIT 1) AS imagem
        FROM produtos p
        LEFT JOIN marcas m ON p.marca_id = m.id
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN familias_olfativas f ON p.familia_olfativa_id = f.id
        LEFT JOIN notas_olfativas n ON p.id = n.produto_id
        ${incluirInativos ? '' : 'WHERE p.ativo = TRUE'}
        ORDER BY p.id DESC
      `);

      return res.status(200).json(rows);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao consultar o catálogo de perfumes.' });
    }
  },

  // 4. Buscar Produto Específico pelo ID
  async getProductById(req, res) {
    const { id } = req.params;
    try {
      const incluirInativos = req.query.all === 'true';
      const { rows } = await db.query(
        `
        SELECT
          p.id, p.nome, p.descricao, p.ingredientes, p.ocasiao_ideal, p.ativo,
          m.nome AS marca, c.nome AS categoria, f.nome AS familia_olfativa,
          n.topo, n.coracao, n.base,
          (SELECT url FROM imagens_produto ip WHERE ip.produto_id = p.id AND ip.principal = TRUE LIMIT 1) AS imagem
        FROM produtos p
        LEFT JOIN marcas m ON p.marca_id = m.id
        LEFT JOIN categorias c ON p.categoria_id = c.id
        LEFT JOIN familias_olfativas f ON p.familia_olfativa_id = f.id
        LEFT JOIN notas_olfativas n ON p.id = n.produto_id
        WHERE p.id = $1 ${incluirInativos ? '' : 'AND p.ativo = TRUE'}
      `,
        [id]
      );

      if (rows.length === 0) return res.status(404).json({ error: 'Perfume não encontrado.' });

      const { rows: variacoes } = await db.query(
        'SELECT id, volume_ml, preco, estoque_qtd FROM produto_variacoes WHERE produto_id = $1 AND ativo = TRUE ORDER BY volume_ml ASC',
        [id]
      );

      const product = rows[0];
      product.variacoes = variacoes;

      return res.status(200).json(product);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao consultar perfume.' });
    }
  },

  // 5. US18: Editar Produto (atualizar info, preço, estoque, ativar/desativar)
  async updateProduct(req, res) {
    const { id } = req.params;
    const { nome, descricao, ingredientes, ocasiao_ideal, ativo, variacoes } = req.body;

    const client = await db.connect();
    try {
      await client.query('BEGIN');

      // 1. Atualizar dados do produto
      const campos = [];
      const valores = [];

      if (nome !== undefined) {
        valores.push(nome);
        campos.push(`nome = $${valores.length}`);
      }
      if (descricao !== undefined) {
        valores.push(descricao);
        campos.push(`descricao = $${valores.length}`);
      }
      if (ingredientes !== undefined) {
        valores.push(ingredientes);
        campos.push(`ingredientes = $${valores.length}`);
      }
      if (ocasiao_ideal !== undefined) {
        valores.push(ocasiao_ideal);
        campos.push(`ocasiao_ideal = $${valores.length}`);
      }
      if (ativo !== undefined) {
        valores.push(Boolean(ativo));
        campos.push(`ativo = $${valores.length}`);
      }

      if (campos.length > 0) {
        valores.push(id);
        await client.query(
          `UPDATE produtos SET ${campos.join(', ')} WHERE id = $${valores.length}`,
          valores
        );
      }

      // 2. Atualizar variações (preço e estoque) com query 100% parametrizada
      if (variacoes && Array.isArray(variacoes)) {
        for (const v of variacoes) {
          if (v.id && (v.preco !== undefined || v.estoque_qtd !== undefined)) {
            const vCampos = [];
            const vValores = [];
            if (v.preco !== undefined) {
              vValores.push(v.preco);
              vCampos.push(`preco = $${vValores.length}`);
            }
            if (v.estoque_qtd !== undefined) {
              vValores.push(v.estoque_qtd);
              vCampos.push(`estoque_qtd = $${vValores.length}`);
            }
            vValores.push(v.id);
            const idIdx = vValores.length;
            vValores.push(id);
            const produtoIdIdx = vValores.length;
            await client.query(
              `UPDATE produto_variacoes SET ${vCampos.join(', ')} WHERE id = $${idIdx} AND produto_id = $${produtoIdIdx}`,
              vValores
            );
          }
        }
      }

      await client.query('COMMIT');
      return res.status(200).json({ message: 'Produto atualizado com sucesso!' });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Erro ao atualizar produto:', error);
      return res.status(500).json({ error: 'Erro ao atualizar produto.' });
    } finally {
      client.release();
    }
  },
};

module.exports = productController;
