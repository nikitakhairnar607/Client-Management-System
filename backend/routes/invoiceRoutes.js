const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/invoiceController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getInvoices);
router.get('/:id', ctrl.getInvoiceById);
router.get('/:id/pdf', ctrl.downloadInvoicePdf);
router.post('/', ctrl.createInvoice);
router.patch('/:id/status', ctrl.updateInvoiceStatus);
router.delete('/:id', ctrl.deleteInvoice);
router.post('/:id/payments', ctrl.recordPayment);

module.exports = router;
