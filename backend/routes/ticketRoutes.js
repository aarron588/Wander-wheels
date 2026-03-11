const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController');
const { authenticateToken } = require('../middleware/auth');

router.post('/generate/:booking_id', authenticateToken, ticketController.generateETicket);
router.get('/:ticketId', authenticateToken, ticketController.getETicket);

module.exports = router;
