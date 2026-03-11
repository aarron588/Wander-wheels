const pool = require('../config/database');

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCurrentTimeString() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
}

function hasDeparturePassedToday(scheduleDate, departureTime) {
  if (scheduleDate !== getTodayDateString()) return false;
  const depStr = typeof departureTime === 'string' ? departureTime.slice(0, 8) : '';
  return depStr !== '' && depStr <= getCurrentTimeString();
}

function normalizeScheduleDate(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Passenger: Search buses
const searchBuses = async (req, res) => {
  try {
    const { source, destination, departure_date } = req.query;
    
    if (!source || !destination || !departure_date) {
      return res.status(400).json({ message: 'Source, destination, and date are required' });
    }
    
    const conn = await pool.getConnection();
    
    const [schedules] = await conn.query(
      `SELECT s.id AS schedule_id, s.*, b.id AS bus_id, b.*, r.source_city, r.destination_city, bo.company_name
       FROM schedules s
       JOIN buses b ON s.bus_id = b.id
       JOIN routes r ON s.route_id = r.id
       JOIN bus_owners bo ON b.bus_owner_id = bo.id
       WHERE r.source_city = ? AND r.destination_city = ? AND s.departure_date = ? AND s.is_cancelled = FALSE
       AND (s.departure_date > CURDATE() OR s.departure_time > CURTIME())
       ORDER BY s.departure_time`,
      [source, destination, departure_date]
    );
    
    conn.release();
    
    res.json({ buses: schedules });
  } catch (error) {
    res.status(500).json({ message: 'Failed to search buses', error: error.message });
  }
};

// Passenger: Get seat layout for a schedule
const getSeatLayout = async (req, res) => {
  try {
    const { scheduleId } = req.params;
    
    const conn = await pool.getConnection();

    let resolvedScheduleId = scheduleId;
    let [schedule] = await conn.query(
      `SELECT s.*, b.total_seats FROM schedules s
       JOIN buses b ON s.bus_id = b.id
       WHERE s.id = ?`,
      [scheduleId]
    );

    // Backward-compatible fallback: if client passed a bus id, resolve it to a schedule id.
    if (schedule.length === 0) {
      const [fallbackSchedule] = await conn.query(
        `SELECT s.*, b.total_seats FROM schedules s
         JOIN buses b ON s.bus_id = b.id
         WHERE s.bus_id = ? AND s.is_cancelled = FALSE
         ORDER BY s.departure_date ASC, s.departure_time ASC
         LIMIT 1`,
        [scheduleId]
      );

      if (fallbackSchedule.length === 0) {
        conn.release();
        return res.status(404).json({ message: 'Selected schedule not found. Please search and select a bus again.' });
      }

      schedule = fallbackSchedule;
      resolvedScheduleId = fallbackSchedule[0].id;
    }

    const [seats] = await conn.query(
      'SELECT id, seat_number, is_booked FROM seats WHERE schedule_id = ? ORDER BY seat_number',
      [resolvedScheduleId]
    );

    const scheduleDate = normalizeScheduleDate(schedule[0].departure_date);
    if (scheduleDate && scheduleDate < getTodayDateString()) {
      conn.release();
      return res.status(400).json({ message: 'Cannot book past-date schedules.' });
    }
    if (scheduleDate && hasDeparturePassedToday(scheduleDate, schedule[0].departure_time)) {
      conn.release();
      return res.status(400).json({ message: 'Booking closed: this bus has already departed.' });
    }
    
    conn.release();
    
    res.json({
      schedule: schedule[0],
      seats: seats,
      totalSeats: schedule[0].total_seats,
      bookedSeats: seats.filter(s => s.is_booked).length,
      availableSeats: schedule[0].total_seats - seats.filter(s => s.is_booked).length
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch seat layout', error: error.message });
  }
};

// Passenger: Create booking
const createBooking = async (req, res) => {
  try {
    const { schedule_id, selected_seats, passenger_details } = req.body;
    
    if (!schedule_id || !selected_seats || selected_seats.length === 0) {
      return res.status(400).json({ message: 'Schedule and selected seats are required' });
    }
    
    const conn = await pool.getConnection();
    
    // Get schedule details
    const [schedules] = await conn.query(
      'SELECT * FROM schedules WHERE id = ?',
      [schedule_id]
    );
    
    if (schedules.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Schedule not found' });
    }
    
    const schedule = schedules[0];
    const scheduleDate = normalizeScheduleDate(schedule.departure_date);
    if (scheduleDate && scheduleDate < getTodayDateString()) {
      conn.release();
      return res.status(400).json({ message: 'Cannot book past-date schedules.' });
    }
    if (scheduleDate && hasDeparturePassedToday(scheduleDate, schedule.departure_time)) {
      conn.release();
      return res.status(400).json({ message: 'Booking closed: this bus has already departed.' });
    }

    const totalAmount = schedule.price * selected_seats.length;
    const bookingReference = `WW${Date.now()}`;
    
    // Create booking
    const [bookingResult] = await conn.query(
      `INSERT INTO bookings (booking_reference, user_id, schedule_id, total_seats, total_amount, payment_status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [bookingReference, req.user.id, schedule_id, selected_seats.length, totalAmount]
    );
    
    const bookingId = bookingResult.insertId;
    
    // Book seats and create passenger records
    for (const seatId of selected_seats) {
      await conn.query('UPDATE seats SET is_booked = TRUE, booked_by = ? WHERE id = ?', [req.user.id, seatId]);
      
      const passengerDetail = passenger_details[selected_seats.indexOf(seatId)];
      
      await conn.query(
        `INSERT INTO passengers (booking_id, seat_id, passenger_name, passenger_email, passenger_phone, age, gender, id_type, id_number)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [bookingId, seatId, passengerDetail.name, passengerDetail.email, passengerDetail.phone, 
         passengerDetail.age, passengerDetail.gender, passengerDetail.id_type, passengerDetail.id_number]
      );
    }
    
    // Update available seats
    await conn.query(
      'UPDATE schedules SET available_seats = available_seats - ? WHERE id = ?',
      [selected_seats.length, schedule_id]
    );
    
    conn.release();
    
    res.status(201).json({
      message: 'Booking created successfully',
      bookingId: bookingId,
      bookingReference: bookingReference,
      totalAmount: totalAmount
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create booking', error: error.message });
  }
};

// Passenger: Process payment (Mock)
const processPayment = async (req, res) => {
  try {
    const { booking_id, payment_method, card_number, upi_id } = req.body;

    if (!booking_id || !payment_method) {
      return res.status(400).json({ message: 'Booking and payment method are required' });
    }

    if (payment_method === 'upi') {
      const normalizedUpi = String(upi_id || '').trim();
      const upiPattern = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
      if (!upiPattern.test(normalizedUpi)) {
        return res.status(400).json({ message: 'Invalid UPI ID format. Use format like name@bank.' });
      }
    } else {
      if (!String(card_number || '').trim()) {
        return res.status(400).json({ message: 'Card number is required for card payments.' });
      }
    }
    
    const conn = await pool.getConnection();
    
    // Mock payment processing - just mark as completed
    const transactionId = `TXN${Date.now()}`;
    
    await conn.query(
      'UPDATE bookings SET payment_status = ?, payment_method = ?, transaction_id = ? WHERE id = ? AND user_id = ?',
      ['completed', payment_method, transactionId, booking_id, req.user.id]
    );
    
    conn.release();
    
    res.json({
      message: 'Payment processed successfully',
      transactionId: transactionId
    });
  } catch (error) {
    res.status(500).json({ message: 'Payment processing failed', error: error.message });
  }
};

// Passenger: Submit feedback for a booked bus
const submitFeedback = async (req, res) => {
  try {
    const { booking_id, rating, comment } = req.body;

    if (!booking_id || !rating || !comment || !String(comment).trim()) {
      return res.status(400).json({ message: 'Booking, rating, and comment are required' });
    }

    const numericRating = parseFloat(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const conn = await pool.getConnection();
    const [bookings] = await conn.query(
      `SELECT b.id, b.booking_status, s.bus_id, s.departure_date, bo.id AS bus_owner_id
       FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       JOIN buses bus ON s.bus_id = bus.id
       JOIN bus_owners bo ON bus.bus_owner_id = bo.id
       WHERE b.id = ? AND b.user_id = ?`,
      [booking_id, req.user.id]
    );

    if (bookings.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = bookings[0];
    if (booking.booking_status === 'cancelled') {
      conn.release();
      return res.status(400).json({ message: 'Cancelled bookings cannot receive feedback' });
    }

    const rideDate = normalizeScheduleDate(booking.departure_date);
    if (!rideDate || rideDate > getTodayDateString()) {
      conn.release();
      return res.status(400).json({ message: 'Feedback can only be submitted on or after the ride date.' });
    }

    await conn.query(
      `INSERT INTO feedback (user_id, booking_id, bus_id, bus_owner_id, rating, comment)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, booking_id, booking.bus_id, booking.bus_owner_id, numericRating, String(comment).trim()]
    );
    conn.release();

    res.status(201).json({ message: 'Feedback submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit feedback', error: error.message });
  }
};

// Passenger: Cancel my booking
const cancelBooking = async (req, res) => {
  let conn;
  try {
    const { bookingId } = req.params;
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [bookings] = await conn.query(
      `SELECT id, schedule_id, booking_status
       FROM bookings
       WHERE id = ? AND user_id = ?
       FOR UPDATE`,
      [bookingId, req.user.id]
    );

    if (bookings.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ message: 'Booking not found' });
    }

    const booking = bookings[0];
    if (booking.booking_status === 'cancelled') {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    if (booking.booking_status === 'completed') {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'Completed trips cannot be cancelled' });
    }

    const [passengers] = await conn.query(
      'SELECT seat_id FROM passengers WHERE booking_id = ?',
      [bookingId]
    );

    const seatIds = passengers.map((p) => p.seat_id).filter(Boolean);

    if (seatIds.length > 0) {
      const placeholders = seatIds.map(() => '?').join(',');
      await conn.query(
        `UPDATE seats SET is_booked = FALSE, booked_by = NULL WHERE id IN (${placeholders})`,
        seatIds
      );
    }

    await conn.query(
      `UPDATE bookings
       SET booking_status = 'cancelled', payment_status = 'refunded'
       WHERE id = ? AND user_id = ?`,
      [bookingId, req.user.id]
    );

    const seatsToRelease = seatIds.length;
    if (seatsToRelease > 0) {
      await conn.query(
        'UPDATE schedules SET available_seats = available_seats + ? WHERE id = ?',
        [seatsToRelease, booking.schedule_id]
      );
    }

    await conn.commit();
    conn.release();

    res.json({ message: 'Booking cancelled successfully', releasedSeats: seatsToRelease });
  } catch (error) {
    if (conn) {
      try {
        await conn.rollback();
      } catch (_) {
        // Ignore rollback errors and return original error.
      }
      conn.release();
    }
    res.status(500).json({ message: 'Failed to cancel booking', error: error.message });
  }
};

// Passenger: Get my bookings
const getMyBookings = async (req, res) => {
  try {
    const conn = await pool.getConnection();

    // Auto-complete confirmed bookings once scheduled departure datetime has passed.
    await conn.query(
      `UPDATE bookings b
       JOIN schedules s ON b.schedule_id = s.id
       SET b.booking_status = 'completed'
       WHERE b.user_id = ?
         AND b.booking_status = 'confirmed'
         AND TIMESTAMP(s.departure_date, s.departure_time) <= NOW()`,
      [req.user.id]
    );
    
    const [bookings] = await conn.query(
      `SELECT b.*, s.departure_date, s.departure_time, s.arrival_time, r.source_city, r.destination_city, bus.bus_name
       FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       JOIN routes r ON s.route_id = r.id
       JOIN buses bus ON s.bus_id = bus.id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    
    conn.release();
    
    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: error.message });
  }
};

module.exports = {
  searchBuses,
  getSeatLayout,
  createBooking,
  processPayment,
  submitFeedback,
  cancelBooking,
  getMyBookings
};
