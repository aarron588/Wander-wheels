const pool = require('../config/database');

// Bus Owner: Register as bus owner
const registerAsBusOwner = async (req, res) => {
  try {
    const { 
      company_name, 
      registration_number, 
      license_number, 
      contact_person, 
      office_address,
      // New fields
      gst_number,
      company_contact,
      pan_number,
      bank_account,
      ifsc_code
    } = req.body;
    
    // Validate required fields
    if (!company_name || !registration_number || !license_number || !office_address || !gst_number || !company_contact) {
      return res.status(400).json({ 
        message: 'Please provide all required business details: Company Name, Registration Number, License Number, Office Address, GST Number, and Contact Number' 
      });
    }
    
    const conn = await pool.getConnection();
    
    // Build business registration details JSON
    const businessDetails = {
      pan_number: pan_number || null,
      bank_account: bank_account || null,
      ifsc_code: ifsc_code || null,
      registration_date: new Date().toISOString()
    };
    
    // Handle company logo if uploaded
    let logoUrl = null;
    if (req.file) {
      logoUrl = `/api/uploads/company_logos/${req.file.filename}`;
    }
    
    const [result] = await conn.query(
      `INSERT INTO bus_owners (
        user_id, company_name, registration_number, license_number, contact_person, 
        office_address, gst_number, company_contact, company_logo, business_registration_details
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id, company_name, registration_number, license_number, contact_person, 
        office_address, gst_number, company_contact, logoUrl, JSON.stringify(businessDetails)
      ]
    );
    
    conn.release();
    
    res.status(201).json({
      message: 'Bus owner registration submitted for approval with complete business details',
      busOwnerId: result.insertId,
      details: {
        company_name,
        gst_number,
        company_contact,
        logo: logoUrl ? 'Uploaded' : 'Not provided'
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to register as bus owner', error: error.message });
  }
};

// Bus Owner: Add new bus
const addBus = async (req, res) => {
  try {
    const { 
      bus_name, 
      registration_number, 
      bus_type, 
      total_seats, 
      manufacturer, 
      model_year,
      // Amenities
      has_wifi,
      has_charging_port,
      has_blanket,
      has_water_bottle,
      // Safety details
      number_plate,
      rto_approval,
      fitness_expiry_date,
      fitness_certificate_number,
      fitness_details_json
    } = req.body;
    
    if (!bus_name || !bus_type || !total_seats || !number_plate) {
      return res.status(400).json({
        message: 'Bus name, bus type, total seats and number plate are required.'
      });
    }
    const effectiveRegistrationNumber = registration_number || number_plate;

    const conn = await pool.getConnection();

    const normalizedManufacturer = manufacturer && manufacturer !== 'null' ? manufacturer : null;
    const normalizedModelYear = model_year && model_year !== 'null' ? parseInt(model_year, 10) : null;
    const normalizedRtoApproval = rto_approval && rto_approval !== 'null' ? rto_approval : null;
    const normalizedFitnessDate = fitness_expiry_date && fitness_expiry_date !== 'null' ? fitness_expiry_date : null;
    
    // Get bus owner id
    const [busOwners] = await conn.query('SELECT id FROM bus_owners WHERE user_id = ?', [req.user.id]);
    
    if (busOwners.length === 0) {
      conn.release();
      return res.status(400).json({ message: 'Not registered as a bus owner' });
    }
    
    const busOwnerId = busOwners[0].id;
    
    // Build amenities JSON
    const amenities = {
      wifi: has_wifi === 'true' || has_wifi === true,
      charging_port: has_charging_port === 'true' || has_charging_port === true,
      blanket: has_blanket === 'true' || has_blanket === true,
      water_bottle: has_water_bottle === 'true' || has_water_bottle === true
    };
    
    // Build fitness details JSON
    let fitnessDetails = null;
    if (fitness_certificate_number || fitness_expiry_date) {
      fitnessDetails = {
        certificate_number: fitness_certificate_number,
        expiry_date: fitness_expiry_date,
        additional_details: fitness_details_json || null
      };
    }
    
    // Handle uploaded images
    let busImages = [];
    if (req.files && req.files.length > 0) {
      busImages = req.files.map(file => ({
        filename: file.filename,
        url: `/api/uploads/bus_images/${file.filename}`,
        uploaded_at: new Date().toISOString()
      }));
    }
    
    const [result] = await conn.query(
      `INSERT INTO buses (
        bus_owner_id, bus_name, registration_number, bus_type, total_seats, 
        manufacturer, model_year, amenities, number_plate, rto_approval, 
        fitness_expiry_date, fitness_details, bus_images, is_active, approval_status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending')`,
      [
        busOwnerId, bus_name, effectiveRegistrationNumber, bus_type, total_seats, 
        normalizedManufacturer, normalizedModelYear, JSON.stringify(amenities), number_plate, 
        normalizedRtoApproval, normalizedFitnessDate, JSON.stringify(fitnessDetails), 
        JSON.stringify(busImages)
      ]
    );
    
    // Update total_buses count
    await conn.query('UPDATE bus_owners SET total_buses = total_buses + 1 WHERE id = ?', [busOwnerId]);
    
    conn.release();
    
    res.status(201).json({
      message: 'Bus added with complete details and submitted for admin approval',
      busId: result.insertId,
      details: {
        amenities,
        safety: {
          number_plate,
          rto_approval,
          fitness_expiry_date,
          certificate_number: fitness_certificate_number
        },
        images: busImages
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add bus', error: error.message });
  }
};

// Bus Owner: Get my buses
const getMyBuses = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    
    const [busOwners] = await conn.query('SELECT id FROM bus_owners WHERE user_id = ?', [req.user.id]);
    
    if (busOwners.length === 0) {
      conn.release();
      return res.status(400).json({ message: 'Not registered as a bus owner' });
    }
    
    const [buses] = await conn.query(
      'SELECT * FROM buses WHERE bus_owner_id = ? ORDER BY created_at DESC',
      [busOwners[0].id]
    );
    
    conn.release();
    
    res.json({ buses });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch buses', error: error.message });
  }
};

// Bus Owner: Get active routes
const getRoutes = async (req, res) => {
  try {
    const conn = await pool.getConnection();

    const [routes] = await conn.query(
      'SELECT id, source_city, destination_city FROM routes WHERE is_active = TRUE ORDER BY source_city, destination_city'
    );

    conn.release();

    res.json({ routes });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch routes', error: error.message });
  }
};

// Bus Owner: Get buses that can be scheduled now (no unfinished schedule)
const getSchedulableBuses = async (req, res) => {
  try {
    const conn = await pool.getConnection();

    const [buses] = await conn.query(
      `SELECT b.*
       FROM buses b
       JOIN bus_owners bo ON b.bus_owner_id = bo.id
       WHERE bo.user_id = ?
         AND b.is_active = TRUE
         AND NOT EXISTS (
           SELECT 1
           FROM schedules s
           WHERE s.bus_id = b.id
             AND s.is_cancelled = FALSE
             AND (
               CASE
                 WHEN s.arrival_time >= s.departure_time THEN TIMESTAMP(s.departure_date, s.arrival_time)
                 ELSE DATE_ADD(TIMESTAMP(s.departure_date, s.arrival_time), INTERVAL 1 DAY)
               END
             ) > NOW()
         )
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    conn.release();
    res.json({ buses });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch schedulable buses', error: error.message });
  }
};

// Bus Owner: Add schedule
const addSchedule = async (req, res) => {
  try {
    const { bus_id, route_id, departure_date, departure_time, arrival_time, price } = req.body;
    
    const conn = await pool.getConnection();
    
    // Verify bus belongs to this owner
    const [buses] = await conn.query(
      `SELECT b.* FROM buses b
       JOIN bus_owners bo ON b.bus_owner_id = bo.id
       WHERE b.id = ? AND bo.user_id = ? AND b.is_active = TRUE`,
      [bus_id, req.user.id]
    );
    
    if (buses.length === 0) {
      conn.release();
      return res.status(403).json({ message: 'Unauthorized or bus is pending admin approval' });
    }

    // Prevent scheduling the same bus again until its current schedule is completed.
    const [activeSchedules] = await conn.query(
      `SELECT id
       FROM schedules
       WHERE bus_id = ?
         AND is_cancelled = FALSE
         AND (
           CASE
             WHEN arrival_time >= departure_time THEN TIMESTAMP(departure_date, arrival_time)
             ELSE DATE_ADD(TIMESTAMP(departure_date, arrival_time), INTERVAL 1 DAY)
           END
         ) > NOW()
       LIMIT 1`,
      [bus_id]
    );

    if (activeSchedules.length > 0) {
      conn.release();
      return res.status(400).json({ message: 'This bus already has an active schedule. You can add a new schedule after it is completed.' });
    }
    
    const [scheduleResult] = await conn.query(
      `INSERT INTO schedules (bus_id, route_id, departure_date, departure_time, arrival_time, available_seats, price)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [bus_id, route_id, departure_date, departure_time, arrival_time, buses[0].total_seats, price]
    );
    
    const scheduleId = scheduleResult.insertId;
    
    // Create seats
    const totalSeats = buses[0].total_seats;
    for (let i = 1; i <= totalSeats; i++) {
      await conn.query(
        'INSERT INTO seats (schedule_id, seat_number) VALUES (?, ?)',
        [scheduleId, `${Math.ceil(i / 4)}-${(i % 4) || 4}`]
      );
    }
    
    conn.release();
    
    res.status(201).json({
      message: 'Schedule added successfully',
      scheduleId: scheduleId
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add schedule', error: error.message });
  }
};

// Bus Owner: Get my schedules
const getMySchedules = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    
    const [schedules] = await conn.query(
      `SELECT s.*, b.bus_name, b.registration_number, r.source_city, r.destination_city
       FROM schedules s
       JOIN buses b ON s.bus_id = b.id
       JOIN routes r ON s.route_id = r.id
       JOIN bus_owners bo ON b.bus_owner_id = bo.id
       WHERE bo.user_id = ?
       ORDER BY s.departure_date DESC`,
      [req.user.id]
    );
    
    conn.release();
    
    res.json({ schedules });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch schedules', error: error.message });
  }
};

// Bus Owner: Get bookings for my buses
const getMyBookings = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    
    const [bookings] = await conn.query(
      `SELECT b.*, u.name, u.email, s.departure_date, s.departure_time, r.source_city, r.destination_city, bus.bus_name
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN schedules s ON b.schedule_id = s.id
       JOIN routes r ON s.route_id = r.id
       JOIN buses bus ON s.bus_id = bus.id
       JOIN bus_owners bo ON bus.bus_owner_id = bo.id
       WHERE bo.user_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    
    conn.release();
    
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: error.message });
  }
};

// Bus Owner: Get admin warnings tied to this owner
const getMyWarnings = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [warnings] = await conn.query(
      `SELECT ow.id, ow.message, ow.created_at, b.bus_name
       FROM owner_warnings ow
       JOIN buses b ON ow.bus_id = b.id
       JOIN bus_owners bo ON ow.bus_owner_id = bo.id
       WHERE bo.user_id = ?
       ORDER BY ow.created_at DESC`,
      [req.user.id]
    );

    conn.release();
    res.json({ warnings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch warnings', error: error.message });
  }
};

// Bus Owner: Delete my bus and related schedule data
const deleteBus = async (req, res) => {
  try {
    const { busId } = req.params;
    const conn = await pool.getConnection();

    const [buses] = await conn.query(
      `SELECT b.id, b.bus_owner_id
       FROM buses b
       JOIN bus_owners bo ON b.bus_owner_id = bo.id
       WHERE b.id = ? AND bo.user_id = ?`,
      [busId, req.user.id]
    );

    if (buses.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Bus not found or unauthorized' });
    }

    const busOwnerId = buses[0].bus_owner_id;

    const [schedules] = await conn.query('SELECT id FROM schedules WHERE bus_id = ?', [busId]);

    for (const schedule of schedules) {
      await conn.query('DELETE FROM etickets WHERE booking_id IN (SELECT id FROM bookings WHERE schedule_id = ?)', [schedule.id]);
      await conn.query('DELETE FROM passengers WHERE booking_id IN (SELECT id FROM bookings WHERE schedule_id = ?)', [schedule.id]);
      await conn.query('DELETE FROM bookings WHERE schedule_id = ?', [schedule.id]);
      await conn.query('DELETE FROM bus_tracking WHERE schedule_id = ?', [schedule.id]);
      await conn.query('DELETE FROM seats WHERE schedule_id = ?', [schedule.id]);
    }

    await conn.query('DELETE FROM schedules WHERE bus_id = ?', [busId]);
    const [result] = await conn.query('DELETE FROM buses WHERE id = ?', [busId]);

    if (result.affectedRows > 0) {
      await conn.query(
        'UPDATE bus_owners SET total_buses = CASE WHEN total_buses > 0 THEN total_buses - 1 ELSE 0 END WHERE id = ?',
        [busOwnerId]
      );
    }

    conn.release();
    res.json({ message: 'Bus deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete bus', error: error.message });
  }
};

// Bus Owner: Upload / update company logo
const uploadLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No logo file provided' });
    }
    const logoUrl = `/api/uploads/company_logos/${req.file.filename}`;
    const conn = await pool.getConnection();
    await conn.query(
      'UPDATE bus_owners SET company_logo = ? WHERE user_id = ?',
      [logoUrl, req.user.id]
    );
    conn.release();
    res.json({ message: 'Logo uploaded successfully', logo: logoUrl });
  } catch (error) {
    res.status(500).json({ message: 'Failed to upload logo', error: error.message });
  }
};

// Bus Owner: Send message to admin
const sendMessageToAdmin = async (req, res) => {
  try {
    const { subject, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ message: 'Subject and message are required' });
    }
    if (subject.length > 200) {
      return res.status(400).json({ message: 'Subject must be 200 characters or fewer' });
    }
    const conn = await pool.getConnection();
    const [owners] = await conn.query('SELECT id FROM bus_owners WHERE user_id = ?', [req.user.id]);
    if (owners.length === 0) {
      conn.release();
      return res.status(400).json({ message: 'Bus owner profile not found' });
    }
    await conn.query(
      'INSERT INTO admin_messages (bus_owner_id, subject, message) VALUES (?, ?, ?)',
      [owners[0].id, subject.trim(), message.trim()]
    );
    conn.release();
    res.json({ message: 'Message sent to admin successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send message', error: error.message });
  }
};

// Bus Owner: Delete own message
const deleteContactMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const conn = await pool.getConnection();
    const [owners] = await conn.query('SELECT id FROM bus_owners WHERE user_id = ?', [req.user.id]);
    if (owners.length === 0) {
      conn.release();
      return res.status(400).json({ message: 'Bus owner profile not found' });
    }
    const [result] = await conn.query(
      'DELETE FROM admin_messages WHERE id = ? AND bus_owner_id = ?',
      [messageId, owners[0].id]
    );
    conn.release();
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Message not found or not yours' });
    }
    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete message', error: error.message });
  }
};

// Bus Owner: Get own messages
const getMyContactMessages = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [owners] = await conn.query('SELECT id FROM bus_owners WHERE user_id = ?', [req.user.id]);
    if (owners.length === 0) {
      conn.release();
      return res.json({ messages: [] });
    }
    // Mark owner-unread admin replies as read
    await conn.query(
      'UPDATE admin_messages SET is_read_by_owner = TRUE WHERE bus_owner_id = ? AND admin_reply IS NOT NULL AND is_read_by_owner = FALSE AND is_deleted_by_owner = FALSE',
      [owners[0].id]
    );
    const [messages] = await conn.query(
      'SELECT id, subject, message, admin_reply, replied_at, created_at FROM admin_messages WHERE bus_owner_id = ? AND is_deleted_by_owner = FALSE ORDER BY created_at DESC',
      [owners[0].id]
    );
    conn.release();
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch messages', error: error.message });
  }
};

module.exports = {
  registerAsBusOwner,
  uploadLogo,
  addBus,
  deleteBus,
  getMyBuses,
  getSchedulableBuses,
  getRoutes,
  addSchedule,
  getMySchedules,
  getMyBookings,
  getMyWarnings,
  sendMessageToAdmin,
  getMyContactMessages,
  deleteContactMessage
};
