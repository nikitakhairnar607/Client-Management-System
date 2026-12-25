const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/ticketController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getTickets);
router.get('/:id', ctrl.getTicketById);
router.post('/', ctrl.createTicket);
router.put('/:id', ctrl.updateTicket);
router.post('/:id/comments', ctrl.addComment);
router.delete('/:id', ctrl.deleteTicket);

module.exports = router;
