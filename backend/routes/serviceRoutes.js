const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', serviceController.getServices);
router.post('/', authMiddleware('provider'), serviceController.addService);
router.get('/mine', authMiddleware('provider'), serviceController.getProviderServices);

module.exports = router;

