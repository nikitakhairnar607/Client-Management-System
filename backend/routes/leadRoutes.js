const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/leadController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getLeads);
router.get('/:id', ctrl.getLeadById);
router.post('/', ctrl.createLead);
router.put('/:id', ctrl.updateLead);
router.delete('/:id', ctrl.deleteLead);
router.post('/:id/convert', ctrl.convertLead);

module.exports = router;
