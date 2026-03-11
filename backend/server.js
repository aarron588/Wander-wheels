require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const errorHandler = require('./middleware/errorHandler');
const initDatabase = require('./config/initDatabase');
const addBusSecurityFields = require('./config/addBusSecurityFields');

// Import routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const busOwnerRoutes = require('./routes/busOwnerRoutes');
const passengerRoutes = require('./routes/passengerRoutes');
const trackingRoutes = require('./routes/trackingRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const uploadsRoutes = require('./routes/uploadsRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/bus-owner', busOwnerRoutes);
app.use('/api/passenger', passengerRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/uploads', uploadsRoutes);

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

initDatabase()
  .then(() => {
    console.log('Database initialized. Running migrations...');
    return addBusSecurityFields();
  })
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Wander Wheels Backend Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Initialization failed:', error);
    process.exit(1);
  });
