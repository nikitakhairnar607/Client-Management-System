const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getEmployees);
router.post('/', authorize('Admin', 'Manager'), ctrl.createEmployee);
router.put('/:id', authorize('Admin', 'Manager'), ctrl.updateEmployee);
router.patch('/:id/status', authorize('Admin', 'Manager'), ctrl.toggleEmployeeStatus);
router.delete('/:id', authorize('Admin'), ctrl.deleteEmployee);

module.exports = router;
