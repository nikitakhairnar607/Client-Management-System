const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/dealController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getDeals);
router.get('/:id', ctrl.getDealById);
router.post('/', ctrl.createDeal);
router.put('/:id', ctrl.updateDeal);
router.patch('/:id/stage', ctrl.updateDealStage);
router.delete('/:id', ctrl.deleteDeal);

module.exports = router;
