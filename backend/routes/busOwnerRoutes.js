const express = require('express');
const router = express.Router();
const busOwnerController = require('../controllers/busOwnerController');
const { authenticateToken, authorize } = require('../middleware/auth');
const { uploadBusImages, uploadCompanyLogo } = require('../middleware/fileUpload');

router.post('/register', authenticateToken, authorize('bus_owner'), uploadCompanyLogo, busOwnerController.registerAsBusOwner);
router.put('/logo', authenticateToken, authorize('bus_owner'), uploadCompanyLogo, busOwnerController.uploadLogo);
router.post('/bus', authenticateToken, authorize('bus_owner'), uploadBusImages, busOwnerController.addBus);
router.delete('/bus/:busId', authenticateToken, authorize('bus_owner'), busOwnerController.deleteBus);
router.get('/buses', authenticateToken, authorize('bus_owner'), busOwnerController.getMyBuses);
router.get('/schedulable-buses', authenticateToken, authorize('bus_owner'), busOwnerController.getSchedulableBuses);
router.get('/routes', authenticateToken, authorize('bus_owner'), busOwnerController.getRoutes);
router.post('/schedule', authenticateToken, authorize('bus_owner'), busOwnerController.addSchedule);
router.get('/schedules', authenticateToken, authorize('bus_owner'), busOwnerController.getMySchedules);
router.get('/bookings', authenticateToken, authorize('bus_owner'), busOwnerController.getMyBookings);
router.get('/warnings', authenticateToken, authorize('bus_owner'), busOwnerController.getMyWarnings);
router.post('/messages', authenticateToken, authorize('bus_owner'), busOwnerController.sendMessageToAdmin);
router.get('/messages', authenticateToken, authorize('bus_owner'), busOwnerController.getMyContactMessages);
router.delete('/messages/:messageId', authenticateToken, authorize('bus_owner'), busOwnerController.deleteContactMessage);

module.exports = router;
