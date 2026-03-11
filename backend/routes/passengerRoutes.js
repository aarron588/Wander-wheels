const express = require('express');
const router = express.Router();
const passengerController = require('../controllers/passengerController');
const { authenticateToken, authorize } = require('../middleware/auth');

router.get('/search', passengerController.searchBuses);
router.get('/seats/:scheduleId', passengerController.getSeatLayout);
router.post('/booking', authenticateToken, authorize('passenger'), passengerController.createBooking);
router.put('/booking/:bookingId/cancel', authenticateToken, authorize('passenger'), passengerController.cancelBooking);
router.post('/payment', authenticateToken, authorize('passenger'), passengerController.processPayment);
router.post('/feedback', authenticateToken, authorize('passenger'), passengerController.submitFeedback);
router.get('/bookings', authenticateToken, authorize('passenger'), passengerController.getMyBookings);

module.exports = router;
