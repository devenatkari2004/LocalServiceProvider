const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/', authMiddleware('customer'), bookingController.bookService);
router.get('/', authMiddleware('customer'), bookingController.getUserBookings);
router.patch('/:id/cancel', authMiddleware('customer'), bookingController.cancelBooking);

router.get('/provider', authMiddleware('provider'), bookingController.getProviderBookings);
router.patch('/:id/status', authMiddleware('provider'), bookingController.updateBookingStatus);

module.exports = router;

