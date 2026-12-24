const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middlewares/authMiddleware');
const adminMiddleware = require('../middlewares/adminMiddleware');

// Bloqueia rota auxiliar de seed em produção
function blockSeedInProduction(_req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Endpoint de seed desabilitado em produção.' });
  }
  return next();
}

// Módulo Auxiliar (US Extra) — restrito a admin e desabilitado em produção
router.post('/seed', blockSeedInProduction, authMiddleware, adminMiddleware, productController.seedDependencies);
router.get('/menu-filters', productController.getMenuFilters);

// [CLIENTE / US06] Lista todos os produtos com suas notas olfativas, categorias e marcas
router.get('/', productController.getProducts);

// [ADMIN / US17] Adiciona um novo perfume ao catálogo — requer autenticação + perfil admin
router.post('/', authMiddleware, adminMiddleware, productController.createProduct);

// [ADMIN / US18] Editar produto existente — requer autenticação + perfil admin
router.put('/:id', authMiddleware, adminMiddleware, productController.updateProduct);

// [CLIENTE] Rota Dinâmica Única
router.get('/:id', productController.getProductById);

module.exports = router;
