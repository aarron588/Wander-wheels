const pool = require('../config/database');

// Admin: Get all users
const getAllUsers = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [users] = await conn.query(
      'SELECT id, name, email, phone, role, is_verified, is_active, created_at FROM users'
    );
    conn.release();
    
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users', error: error.message });
  }
};

// Admin: Get pending bus owner approvals
const getPendingBusOwners = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [owners] = await conn.query(
      `SELECT bo.*, u.name, u.email, u.phone, u.address,
              COALESCE(NULLIF(bo.contact_person, ''), u.name) AS review_contact_person,
              COALESCE(NULLIF(bo.company_contact, ''), u.phone) AS review_company_contact,
              COALESCE(NULLIF(bo.office_address, ''), u.address) AS review_office_address
       FROM bus_owners bo 
       JOIN users u ON bo.user_id = u.id 
      WHERE COALESCE(bo.approval_status, 'pending') = 'pending'`
    );
    conn.release();
    
    res.json({ owners });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch pending owners', error: error.message });
  }
};

// Admin: Approve bus owner
const approveBusOwner = async (req, res) => {
  try {
    const { busOwnerId } = req.params;
    
    const conn = await pool.getConnection();
    await conn.query("UPDATE bus_owners SET is_approved = TRUE, approval_status = 'approved' WHERE id = ?", [busOwnerId]);
    conn.release();
    
    res.json({ message: 'Bus owner approved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to approve bus owner', error: error.message });
  }
};

// Admin: Get pending bus approvals
const getPendingBuses = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [buses] = await conn.query(
      `SELECT b.*, 
              bo.company_name, bo.registration_number AS owner_registration_number,
              bo.license_number, bo.gst_number, bo.company_contact, bo.company_logo,
              bo.office_address, bo.contact_person, bo.business_registration_details,
              u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone
       FROM buses b
       JOIN bus_owners bo ON b.bus_owner_id = bo.id
       JOIN users u ON bo.user_id = u.id
      WHERE COALESCE(b.approval_status, 'pending') = 'pending'
       ORDER BY b.created_at DESC`
    );
    conn.release();

    res.json({ buses });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch pending buses', error: error.message });
  }
};

// Admin: Approve bus
const approveBus = async (req, res) => {
  try {
    const { busId } = req.params;

    const conn = await pool.getConnection();
    const [result] = await conn.query("UPDATE buses SET is_active = TRUE, approval_status = 'approved' WHERE id = ?", [busId]);
    conn.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    res.json({ message: 'Bus approved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to approve bus', error: error.message });
  }
};

// Admin: Reject bus owner
const rejectBusOwner = async (req, res) => {
  try {
    const { busOwnerId } = req.params;

    const conn = await pool.getConnection();

    const [result] = await conn.query(
      "UPDATE bus_owners SET is_approved = FALSE, approval_status = 'rejected' WHERE id = ?",
      [busOwnerId]
    );

    if (result.affectedRows === 0) {
      conn.release();
      return res.status(404).json({ message: 'Bus owner not found' });
    }
    await conn.query(
      "UPDATE buses SET is_active = FALSE, approval_status = 'rejected' WHERE bus_owner_id = ? AND COALESCE(approval_status, 'pending') = 'pending'",
      [busOwnerId]
    );

    conn.release();

    res.json({ message: 'Bus owner approval rejected' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reject bus owner', error: error.message });
  }
};

// Admin: Reject bus
const rejectBus = async (req, res) => {
  try {
    const { busId } = req.params;

    const conn = await pool.getConnection();

    const [result] = await conn.query(
      "UPDATE buses SET is_active = FALSE, approval_status = 'rejected' WHERE id = ? AND COALESCE(approval_status, 'pending') = 'pending'",
      [busId]
    );

    conn.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pending bus not found' });
    }

    res.json({ message: 'Bus approval rejected' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reject bus', error: error.message });
  }
};


// Admin: Get all buses
const getAllBuses = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [buses] = await conn.query(
      `SELECT b.*, bo.company_name, r.source_city, r.destination_city 
       FROM buses b 
       LEFT JOIN bus_owners bo ON b.bus_owner_id = bo.id
       LEFT JOIN routes r ON b.current_route_id = r.id`
    );
    conn.release();
    
    res.json({ buses });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch buses', error: error.message });
  }
};

// Admin: Get all routes
const getAllRoutes = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [routes] = await conn.query('SELECT * FROM routes');
    conn.release();
    
    res.json({ routes });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch routes', error: error.message });
  }
};

// Admin: Add a new route
const addRoute = async (req, res) => {
  try {
    const { source_city, destination_city, distance_km, estimated_duration_hours, base_fare } = req.body;
    
    const conn = await pool.getConnection();
    const [result] = await conn.query(
      'INSERT INTO routes (source_city, destination_city, distance_km, estimated_duration_hours, base_fare) VALUES (?, ?, ?, ?, ?)',
      [source_city, destination_city, distance_km, estimated_duration_hours, base_fare]
    );
    conn.release();
    
    res.status(201).json({ 
      message: 'Route added successfully',
      routeId: result.insertId
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add route', error: error.message });
  }
};

// Admin: Delete route only (keep buses), and clean route-dependent schedules/bookings data
const deleteRoute = async (req, res) => {
  let conn;
  try {
    const { routeId } = req.params;
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [routeRows] = await conn.query('SELECT id FROM routes WHERE id = ?', [routeId]);
    if (routeRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Route not found' });
    }

    const [schedulesForRoute] = await conn.query('SELECT id FROM schedules WHERE route_id = ?', [routeId]);
    const scheduleIds = schedulesForRoute.map((s) => s.id);

    if (scheduleIds.length > 0) {
      const placeholders = scheduleIds.map(() => '?').join(',');

      // Delete ticket records before passengers because etickets.passenger_id references passengers.id.
      await conn.query(`DELETE FROM etickets WHERE schedule_id IN (${placeholders})`, scheduleIds);

      await conn.query(
        `DELETE p FROM passengers p
         JOIN bookings bk ON p.booking_id = bk.id
         WHERE bk.schedule_id IN (${placeholders})`,
        scheduleIds
      );

      await conn.query(`DELETE FROM bookings WHERE schedule_id IN (${placeholders})`, scheduleIds);
      await conn.query(`DELETE FROM bus_tracking WHERE schedule_id IN (${placeholders})`, scheduleIds);
      await conn.query(`DELETE FROM seats WHERE schedule_id IN (${placeholders})`, scheduleIds);
      await conn.query(`DELETE FROM schedules WHERE id IN (${placeholders})`, scheduleIds);
    }

    await conn.query('DELETE FROM routes WHERE id = ?', [routeId]);
    await conn.commit();

    res.json({
      message: 'Route deleted successfully',
      success: true,
      deletedSchedules: scheduleIds.length
    });
  } catch (error) {
    if (conn) {
      await conn.rollback();
    }
    res.status(500).json({ message: 'Failed to delete route', error: error.message });
  } finally {
    if (conn) {
      conn.release();
    }
  }
};

// Admin: Get all bookings
const getAllBookings = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [bookings] = await conn.query(
      `SELECT b.*, u.name, u.email, s.departure_date, s.departure_time, r.source_city, r.destination_city
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN schedules s ON b.schedule_id = s.id
       JOIN routes r ON s.route_id = r.id
       ORDER BY b.created_at DESC`
    );
    conn.release();
    
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: error.message });
  }
};

// Admin: Get all passenger feedback
const getAllFeedback = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [feedback] = await conn.query(
      `SELECT f.id, f.rating, f.comment, f.status, f.warning_message, f.warning_sent_at, f.created_at,
              u.name AS passenger_name, u.email, b.bus_name, bo.company_name, bo.id AS bus_owner_id, b.id AS bus_id
       FROM feedback f
       JOIN users u ON f.user_id = u.id
       JOIN buses b ON f.bus_id = b.id
       LEFT JOIN bus_owners bo ON f.bus_owner_id = bo.id
       ORDER BY f.created_at DESC`
    );
    conn.release();

    res.json({ feedback });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch feedback', error: error.message });
  }
};

// Admin: Send warning to bus owner based on feedback
const sendOwnerWarning = async (req, res) => {
  try {
    const { feedbackId } = req.params;
    const { message } = req.body;

    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Warning message is required' });
    }

    const conn = await pool.getConnection();
    const [rows] = await conn.query(
      'SELECT id, bus_owner_id, bus_id, status FROM feedback WHERE id = ?',
      [feedbackId]
    );

    if (rows.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Feedback not found' });
    }

    const feedback = rows[0];

    await conn.query(
      `INSERT INTO owner_warnings (bus_owner_id, bus_id, feedback_id, admin_id, message)
       VALUES (?, ?, ?, ?, ?)`,
      [feedback.bus_owner_id, feedback.bus_id, feedback.id, req.user.id, String(message).trim()]
    );

    await conn.query(
      `UPDATE feedback
       SET status = 'warning_sent', warning_message = ?, warning_sent_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [String(message).trim(), feedback.id]
    );

    conn.release();
    res.json({ message: 'Warning sent to bus owner successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send warning', error: error.message });
  }
};

// Admin: Generate system reports
const generateReport = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    
    const [totalUsers] = await conn.query('SELECT COUNT(*) as count FROM users WHERE role = "passenger"');
    const [totalBusOwners] = await conn.query('SELECT COUNT(*) as count FROM bus_owners');
    const [totalBuses] = await conn.query('SELECT COUNT(*) as count FROM buses');
    const [totalBookings] = await conn.query('SELECT COUNT(*) as count FROM bookings');
    const [totalRevenue] = await conn.query('SELECT SUM(total_amount) as total FROM bookings WHERE payment_status = "completed"');
    const [completedBookings] = await conn.query('SELECT COUNT(*) as count FROM bookings WHERE booking_status = "completed"');
    
    conn.release();
    
    res.json({
      report: {
        totalPassengers: totalUsers[0].count,
        totalBusOwners: totalBusOwners[0].count,
        totalBuses: totalBuses[0].count,
        totalBookings: totalBookings[0].count,
        totalRevenue: totalRevenue[0].total || 0,
        completedBookings: completedBookings[0].count
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate report', error: error.message });
  }
};

// Admin: Get all contact messages from bus owners
const getAllContactMessages = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    // Mark unread messages as read by admin
    await conn.query('UPDATE admin_messages SET is_read_by_admin = TRUE WHERE is_read_by_admin = FALSE AND is_deleted_by_admin = FALSE');
    const [messages] = await conn.query(
      `SELECT am.id, am.subject, am.message, am.admin_reply, am.replied_at,
              am.created_at, bo.company_name, u.name AS owner_name, u.email AS owner_email
       FROM admin_messages am
       JOIN bus_owners bo ON am.bus_owner_id = bo.id
       JOIN users u ON bo.user_id = u.id
       WHERE am.is_deleted_by_admin = FALSE
       ORDER BY am.created_at DESC`
    );
    conn.release();
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch messages', error: error.message });
  }
};

// Admin: Reply to a bus owner message
const replyToContactMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { reply } = req.body;
    if (!reply || !reply.trim()) {
      return res.status(400).json({ message: 'Reply text is required' });
    }
    const conn = await pool.getConnection();
    const [rows] = await conn.query('SELECT id FROM admin_messages WHERE id = ?', [messageId]);
    if (rows.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Message not found' });
    }
    await conn.query(
      'UPDATE admin_messages SET admin_reply = ?, replied_at = NOW(), is_read_by_owner = FALSE WHERE id = ?',
      [reply.trim(), messageId]
    );
    conn.release();
    res.json({ message: 'Reply sent successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send reply', error: error.message });
  }
};

// Admin: Delete a contact message (only if reply has been given)
const deleteContactMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const conn = await pool.getConnection();
    const [rows] = await conn.query('SELECT id, admin_reply FROM admin_messages WHERE id = ? AND is_deleted_by_admin = FALSE', [messageId]);
    if (rows.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Message not found' });
    }
    if (!rows[0].admin_reply) {
      conn.release();
      return res.status(400).json({ message: 'Cannot delete a message before replying to it' });
    }
    await conn.query('UPDATE admin_messages SET is_deleted_by_admin = TRUE WHERE id = ?', [messageId]);
    conn.release();
    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete message', error: error.message });
  }
};

// Admin: Count unread messages
const getUnreadMessageCount = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [rows] = await conn.query('SELECT COUNT(*) AS count FROM admin_messages WHERE is_read_by_admin = FALSE AND is_deleted_by_admin = FALSE');
    conn.release();
    res.json({ count: rows[0].count });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch count', error: error.message });
  }
};

module.exports = {
  getAllUsers,
  getPendingBusOwners,
  approveBusOwner,
  rejectBusOwner,
  getPendingBuses,
  approveBus,
  rejectBus,
  getAllBuses,
  getAllRoutes,
  addRoute,
  deleteRoute,
  getAllBookings,
  getAllFeedback,
  sendOwnerWarning,
  generateReport,
  getAllContactMessages,
  replyToContactMessage,
  getUnreadMessageCount,
  deleteContactMessage
};
