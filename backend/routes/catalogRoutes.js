const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/catalogController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/products', ctrl.getProducts);
router.post('/products', ctrl.createProduct);
router.put('/products/:id', ctrl.updateProduct);
router.delete('/products/:id', ctrl.deleteProduct);

router.get('/services', ctrl.getServices);
router.post('/services', ctrl.createService);
router.put('/services/:id', ctrl.updateService);
router.delete('/services/:id', ctrl.deleteService);

module.exports = router;
