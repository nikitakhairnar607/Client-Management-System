const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/clientController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getClients);
router.get('/check-duplicate', ctrl.checkDuplicate);
router.post('/bulk-delete', ctrl.bulkDeleteClients);
router.get('/:id', ctrl.getClientById);
router.get('/:id/pdf', ctrl.downloadClientPdf);
router.post('/', ctrl.createClient);
router.put('/:id', ctrl.updateClient);
router.delete('/:id', ctrl.deleteClient);
router.post('/:id/notes', ctrl.addClientNote);

module.exports = router;
