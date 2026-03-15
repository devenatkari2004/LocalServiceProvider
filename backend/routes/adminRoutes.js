const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

// All admin routes require admin role
router.use(authMiddleware('admin'));

router.get('/summary', adminController.getSummary);

router.get('/users', adminController.getUsers);
router.delete('/users/:id', adminController.deleteUser);

router.get('/providers', adminController.getProviders);
router.patch('/providers/:id/approve', adminController.approveProvider);

router.get('/services', adminController.getServices);
router.put('/services/:id', adminController.updateService);
router.delete('/services/:id', adminController.deleteService);

router.get('/bookings', adminController.getBookings);

module.exports = router;

