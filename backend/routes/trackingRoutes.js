const express = require('express');
const router = express.Router();
const trackingController = require('../controllers/trackingController');
const { authenticateToken } = require('../middleware/auth');

router.get('/:scheduleId', trackingController.getBusTracking);
router.put('/update-location', authenticateToken, trackingController.updateBusLocation);
router.put('/delay', authenticateToken, trackingController.markBusDelayed);

module.exports = router;
