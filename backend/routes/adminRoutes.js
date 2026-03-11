const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, authorize } = require('../middleware/auth');

router.get('/users', authenticateToken, authorize('admin'), adminController.getAllUsers);
router.get('/pending-bus-owners', authenticateToken, authorize('admin'), adminController.getPendingBusOwners);
router.put('/approve-bus-owner/:busOwnerId', authenticateToken, authorize('admin'), adminController.approveBusOwner);
router.put('/reject-bus-owner/:busOwnerId', authenticateToken, authorize('admin'), adminController.rejectBusOwner);
router.get('/pending-buses', authenticateToken, authorize('admin'), adminController.getPendingBuses);
router.put('/approve-bus/:busId', authenticateToken, authorize('admin'), adminController.approveBus);
router.put('/reject-bus/:busId', authenticateToken, authorize('admin'), adminController.rejectBus);
router.get('/buses', authenticateToken, authorize('admin'), adminController.getAllBuses);
router.get('/routes', authenticateToken, authorize('admin'), adminController.getAllRoutes);
router.post('/routes', authenticateToken, authorize('admin'), adminController.addRoute);
router.delete('/routes/:routeId', authenticateToken, authorize('admin'), adminController.deleteRoute);
router.get('/bookings', authenticateToken, authorize('admin'), adminController.getAllBookings);
router.get('/feedback', authenticateToken, authorize('admin'), adminController.getAllFeedback);
router.put('/feedback/:feedbackId/warning', authenticateToken, authorize('admin'), adminController.sendOwnerWarning);
router.get('/report', authenticateToken, authorize('admin'), adminController.generateReport);
router.get('/messages', authenticateToken, authorize('admin'), adminController.getAllContactMessages);
router.put('/messages/:messageId/reply', authenticateToken, authorize('admin'), adminController.replyToContactMessage);
router.get('/messages/unread-count', authenticateToken, authorize('admin'), adminController.getUnreadMessageCount);
router.delete('/messages/:messageId', authenticateToken, authorize('admin'), adminController.deleteContactMessage);

module.exports = router;
