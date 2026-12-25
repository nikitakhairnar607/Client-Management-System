const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/searchController');
const { protect } = require('../middleware/auth');

router.get('/', protect, ctrl.globalSearch);

module.exports = router;
