const db = require('../config/database');

const addressController = {
  // Buscar os endereços do usuário
  async getAddresses(req, res) {
    const usuario_id = req.user.id;
    try {
      const { rows } = await db.query(
        'SELECT id, titulo, cep, bairro, rua, numero, complemento, principal FROM enderecos WHERE usuario_id = $1 ORDER BY principal DESC, id DESC',
        [usuario_id]
      );
      return res.status(200).json(rows);
    } catch (error) {
      console.error('Erro ao buscar endereços:', error);
      return res.status(500).json({ error: 'Erro ao buscar endereços salvos.' });
    }
  },

  // Criar novo endereço
  async addAddress(req, res) {
    const usuario_id = req.user.id;
    const { titulo, cep, bairro, rua, numero, complemento, principal } = req.body;

    try {
      let isPrincipal = Boolean(principal);

      // Se este endereço está sendo marcado como principal, tira o principal dos outros
      if (isPrincipal) {
        await db.query('UPDATE enderecos SET principal = FALSE WHERE usuario_id = $1', [usuario_id]);
      } else {
        // Se for o primeiro endereço do usuário, forçamos como principal
        const { rows: existing } = await db.query('SELECT id FROM enderecos WHERE usuario_id = $1', [usuario_id]);
        if (existing.length === 0) {
          isPrincipal = true;
          req.body.principal = true;
        }
      }

      const { rows: newAddress } = await db.query(
        `INSERT INTO enderecos (usuario_id, titulo, cep, bairro, rua, numero, complemento, principal)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [usuario_id, titulo, cep, bairro, rua, numero, complemento || null, isPrincipal]
      );

      return res.status(201).json({
        message: 'Endereço cadastrado com sucesso!',
        address: newAddress[0],
      });
    } catch (error) {
      console.error('Erro ao cadastrar endereço:', error);
      return res.status(500).json({ error: 'Erro ao cadastrar o endereço.' });
    }
  },

  async updateAddress(req, res) {
    const usuario_id = req.user.id;
    const { id } = req.params;
    const { titulo, cep, bairro, rua, numero, complemento, principal } = req.body;
    try {
      // Verifica se pertence ao usuário
      const { rows } = await db.query('SELECT id FROM enderecos WHERE id = $1 AND usuario_id = $2', [id, usuario_id]);
      if (rows.length === 0) return res.status(404).json({ error: 'Endereço não encontrado.' });

      if (principal) {
        await db.query('UPDATE enderecos SET principal = FALSE WHERE usuario_id = $1', [usuario_id]);
      }

      const { rows: updated } = await db.query(
        `UPDATE enderecos
         SET titulo = $1, cep = $2, bairro = $3, rua = $4, numero = $5, complemento = $6, principal = $7
         WHERE id = $8
         RETURNING *`,
        [titulo, cep, bairro, rua, numero, complemento || null, Boolean(principal), id]
      );

      return res.status(200).json({ message: 'Endereço atualizado!', address: updated[0] });
    } catch (error) {
      console.error('Erro ao atualizar endereço:', error);
      return res.status(500).json({ error: 'Erro ao atualizar o endereço.' });
    }
  },

  async deleteAddress(req, res) {
    const usuario_id = req.user.id;
    const { id } = req.params;
    try {
      const { rows } = await db.query('SELECT id FROM enderecos WHERE id = $1 AND usuario_id = $2', [id, usuario_id]);
      if (rows.length === 0) return res.status(404).json({ error: 'Endereço não encontrado.' });

      await db.query('DELETE FROM enderecos WHERE id = $1', [id]);
      return res.status(200).json({ message: 'Endereço removido com sucesso.' });
    } catch (error) {
      console.error('Erro ao remover endereço:', error);
      return res.status(500).json({ error: 'Erro ao remover o endereço.' });
    }
  },
};

module.exports = addressController;
