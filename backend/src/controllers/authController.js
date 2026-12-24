const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

// ===== SEGURANÇA: Sanitização de Entradas (Sprint 07) =====
// Remove tags HTML e scripts maliciosos para prevenir ataques XSS
function sanitizeInput(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/<[^>]*>/g, '').trim();
}

function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET não configurado em produção.');
  }
  return 'fallback_secret_inseguro';
}

const authController = {
  // US01: Cadastro de nova conta
  async register(req, res) {
    // Sanitiza entradas antes de processar (proteção XSS)
    const nome = sanitizeInput(req.body.nome);
    const email = sanitizeInput(req.body.email);
    const cpf = sanitizeInput(req.body.cpf);
    const senha = req.body.senha; // Senha não é sanitizada pois será hasheada
    const data_nascimento = req.body.data_nascimento;

    // VALIDAÇÕES AV3: Formato do email e Segurança da Senha
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Por favor, forneça um e-mail em formato válido.' });
    }

    if (!senha || senha.length < 8) {
      return res.status(400).json({ error: 'Por motivos de segurança, a senha deve ter no mínimo 8 caracteres.' });
    }

    if (!cpf || cpf.length !== 11) {
      return res.status(400).json({ error: 'O CPF do cliente deve conter exatamente 11 dígitos numéricos.' });
    }

    try {
      // 1. Validação: Checar se e-mail ou CPF já existem
      const { rows: existingUser } = await db.query(
        'SELECT id FROM usuarios WHERE email = $1 OR cpf = $2',
        [email, cpf]
      );

      if (existingUser.length > 0) {
        return res.status(409).json({ error: 'E-mail ou CPF já cadastrado.' });
      }

      // 2. Hash da senha
      const salt = await bcrypt.genSalt(10);
      const senhaHash = await bcrypt.hash(senha, salt);

      // 3. Inserir no Banco de Dados
      const { rows: result } = await db.query(
        `INSERT INTO usuarios (nome, email, cpf, senha_hash, data_nascimento)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [nome, email, cpf, senhaHash, data_nascimento || null]
      );

      return res.status(201).json({
        message: 'Usuário cadastrado com sucesso!',
        userId: result[0].id,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro interno no servidor ao cadastrar.' });
    }
  },

  // US02: Login na plataforma
  async login(req, res) {
    // Sanitiza entradas antes de processar (proteção XSS)
    const email = sanitizeInput(req.body.email);
    const senha = req.body.senha;

    try {
      const { rows: users } = await db.query('SELECT * FROM usuarios WHERE email = $1', [email]);

      if (users.length === 0) {
        return res.status(401).json({ error: 'Credenciais inválidas.' });
      }

      const user = users[0];
      const isValidPassword = await bcrypt.compare(senha, user.senha_hash);

      if (!isValidPassword) {
        return res.status(401).json({ error: 'Credenciais inválidas.' });
      }

      // 3. Assinar o JWT Token
      const token = jwt.sign(
        { id: user.id, nome: user.nome, tipo_perfil: user.tipo_perfil },
        getJwtSecret(),
        { expiresIn: '24h' }
      );

      return res.status(200).json({
        message: 'Login bem-sucedido!',
        token,
        user: {
          id: user.id,
          nome: user.nome,
          email: user.email,
          tipo_perfil: user.tipo_perfil,
        },
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao fazer login.' });
    }
  },

  // Simulação de Esqueci minha Senha (apenas valida se o e-mail existe no banco)
  async forgotPassword(req, res) {
    const email = sanitizeInput(req.body.email);

    if (!email) {
      return res.status(400).json({ error: 'E-mail não fornecido.' });
    }

    try {
      // Fazemos a query mas não expomos se a conta existe ou não para evitar User Enumeration
      await db.query('SELECT id FROM usuarios WHERE email = $1', [email]);

      // Em um cenário real, enviaríamos um e-mail com token/link
      return res.status(200).json({ message: 'Se o e-mail estiver cadastrado, as instruções foram enviadas.' });
    } catch (error) {
      console.error('Erro na recuperação de senha:', error);
      return res.status(500).json({ error: 'Erro interno ao processar a recuperação de senha.' });
    }
  },

  // Busca dados do próprio perfil
  async getMe(req, res) {
    try {
      const { rows: users } = await db.query(
        'SELECT id, nome, email, cpf, data_nascimento, tipo_perfil, criado_em FROM usuarios WHERE id = $1',
        [req.user.id]
      );

      if (users.length === 0) {
        return res.status(404).json({ error: 'Usuário não encontrado.' });
      }

      return res.status(200).json(users[0]);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar dados do perfil.' });
    }
  },

  // Atualizar dados do perfil
  async updateMe(req, res) {
    const { nome, data_nascimento } = req.body;
    try {
      const { rows: updated } = await db.query(
        `UPDATE usuarios
         SET nome = $1, data_nascimento = $2
         WHERE id = $3
         RETURNING id, nome, email, cpf, data_nascimento, tipo_perfil`,
        [nome, data_nascimento || null, req.user.id]
      );
      return res.status(200).json(updated[0]);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao atualizar perfil.' });
    }
  },
};

module.exports = authController;
