const pool = require('../config/database');

const generateETicket = async (req, res) => {
  try {
    const { booking_id } = req.params;
    
    const conn = await pool.getConnection();
    
    const [bookings] = await conn.query(
      `SELECT b.*, s.id as schedule_id, s.departure_date, s.departure_time, s.arrival_time, bus.id as bus_id, bus.bus_name
       FROM bookings b
       JOIN schedules s ON b.schedule_id = s.id
       JOIN buses bus ON s.bus_id = bus.id
       WHERE b.id = ? AND b.user_id = ?`,
      [booking_id, req.user.id]
    );
    
    if (bookings.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    const booking = bookings[0];
    
    const [passengers] = await conn.query(
      `SELECT p.*, se.seat_number FROM passengers p
       JOIN seats se ON p.seat_id = se.id
       WHERE p.booking_id = ?`,
      [booking_id]
    );
    
    const [route] = await conn.query(
      'SELECT source_city, destination_city FROM routes WHERE id = (SELECT route_id FROM schedules WHERE id = ?)',
      [booking.schedule_id]
    );
    
    const tickets = [];
    for (const passenger of passengers) {
      const ticketNumber = `WWTICKET${Date.now()}${Math.random()}`.substr(0, 20);
      
      // Check if ticket already exists
      const [existing] = await conn.query(
        'SELECT id FROM etickets WHERE booking_id = ? AND passenger_id = ?',
        [booking_id, passenger.id]
      );
      
      if (existing.length === 0) {
        const [ticketResult] = await conn.query(
          `INSERT INTO etickets (ticket_number, booking_id, passenger_id, bus_id, schedule_id, source_city, destination_city, seat_number, departure_date, departure_time, arrival_time)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [ticketNumber, booking_id, passenger.id, booking.bus_id, booking.schedule_id, 
           route[0].source_city, route[0].destination_city, passenger.seat_number,
           booking.departure_date, booking.departure_time, booking.arrival_time]
        );
      }
      
      tickets.push({
        ticketNumber,
        passengerName: passenger.passenger_name,
        seatNumber: passenger.seat_number,
        source: route[0].source_city,
        destination: route[0].destination_city,
        departureDate: booking.departure_date,
        departureTime: booking.departure_time,
        busName: booking.bus_name,
        bookingStatus: booking.booking_status
      });
    }
    
    conn.release();
    
    res.json({
      message: 'E-tickets generated successfully',
      tickets: tickets
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate e-ticket', error: error.message });
  }
};

// Get e-ticket
const getETicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    const conn = await pool.getConnection();
    
    const [tickets] = await conn.query(
      `SELECT et.*, p.passenger_name, p.passenger_email, p.passenger_phone, b.booking_reference
       FROM etickets et
       JOIN passengers p ON et.passenger_id = p.id
       JOIN bookings b ON et.booking_id = b.id
       WHERE et.id = ?`,
      [ticketId]
    );
    
    conn.release();
    
    if (tickets.length === 0) {
      return res.status(404).json({ message: 'Ticket not found' });
    }
    
    res.json({ ticket: tickets[0] });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch ticket', error: error.message });
  }
};

module.exports = {
  generateETicket,
  getETicket
};
