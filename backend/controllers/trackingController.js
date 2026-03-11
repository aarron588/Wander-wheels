const pool = require('../config/database');

// Get bus tracking info
const getBusTracking = async (req, res) => {
  try {
    const { scheduleId } = req.params;
    
    const conn = await pool.getConnection();

    const [tracking] = await conn.query(
      `SELECT bt.*, s.id AS schedule_id, s.departure_date, s.departure_time, s.arrival_time, r.source_city, r.destination_city, bus.bus_name
       FROM schedules s
       JOIN routes r ON s.route_id = r.id
       JOIN buses bus ON s.bus_id = bus.id
       LEFT JOIN bus_tracking bt ON bt.schedule_id = s.id
       WHERE s.id = ?`,
      [scheduleId]
    );
    
    conn.release();
    
    if (tracking.length === 0) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const row = tracking[0];
    res.json({
      tracking: {
        ...row,
        current_location: row.current_location || 'Tracking not started yet',
        speed_kmh: row.speed_kmh || 0,
        eta_minutes: row.eta_minutes || null,
        current_latitude: row.current_latitude || null,
        current_longitude: row.current_longitude || null,
        is_delayed: row.is_delayed || 0,
        delay_minutes: row.delay_minutes || 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch tracking info', error: error.message });
  }
};

// Update bus location (for bus owner/driver)
const updateBusLocation = async (req, res) => {
  try {
    const { schedule_id, latitude, longitude, current_location, speed_kmh, heading, eta_minutes } = req.body;
    
    const conn = await pool.getConnection();
    
    const [existing] = await conn.query(
      'SELECT id FROM bus_tracking WHERE schedule_id = ?',
      [schedule_id]
    );
    
    if (existing.length > 0) {
      await conn.query(
        `UPDATE bus_tracking SET current_latitude = ?, current_longitude = ?, current_location = ?, speed_kmh = ?, heading = ?, eta_minutes = ?
         WHERE schedule_id = ?`,
        [latitude, longitude, current_location, speed_kmh, heading, eta_minutes, schedule_id]
      );
    } else {
      await conn.query(
        `INSERT INTO bus_tracking (schedule_id, bus_id, current_latitude, current_longitude, current_location, speed_kmh, heading, eta_minutes)
         SELECT s.id, s.bus_id, ?, ?, ?, ?, ?, ? FROM schedules s WHERE s.id = ?`,
        [latitude, longitude, current_location, speed_kmh, heading, eta_minutes, schedule_id]
      );
    }
    
    conn.release();
    
    res.json({ message: 'Bus location updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update location', error: error.message });
  }
};

// Mark bus as delayed
const markBusDelayed = async (req, res) => {
  try {
    const { schedule_id, delay_minutes } = req.body;
    
    const conn = await pool.getConnection();
    
    await conn.query(
      'UPDATE bus_tracking SET is_delayed = TRUE, delay_minutes = ? WHERE schedule_id = ?',
      [delay_minutes, schedule_id]
    );
    
    conn.release();
    
    res.json({ message: 'Bus delay updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update delay status', error: error.message });
  }
};

module.exports = {
  getBusTracking,
  updateBusLocation,
  markBusDelayed
};
