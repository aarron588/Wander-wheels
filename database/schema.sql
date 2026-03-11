-- Wander Wheels Bus Booking System Database Schema
-- Create Database
CREATE DATABASE IF NOT EXISTS wander_wheels;
USE wander_wheels;

-- Users Table (Admin, Bus Owners, Passengers)
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  role ENUM('admin', 'bus_owner', 'passenger') NOT NULL DEFAULT 'passenger',
  avatar_url VARCHAR(255),
  address VARCHAR(255),
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role)
);

-- Bus Owners/Operators Table
CREATE TABLE IF NOT EXISTS bus_owners (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL UNIQUE,
  company_name VARCHAR(100) NOT NULL,
  registration_number VARCHAR(50) UNIQUE NOT NULL,
  license_number VARCHAR(50) UNIQUE NOT NULL,
  gst_number VARCHAR(20),
  company_contact VARCHAR(20),
  company_logo VARCHAR(255),
  business_registration_details JSON,
  total_buses INT DEFAULT 0,
  is_approved BOOLEAN DEFAULT FALSE,
  pan_number VARCHAR(50),
  bank_account VARCHAR(50),
  ifsc_code VARCHAR(20),
  contact_person VARCHAR(100),
  office_address VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_approved (is_approved)
);

-- Routes Table
CREATE TABLE IF NOT EXISTS routes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  source_city VARCHAR(50) NOT NULL,
  destination_city VARCHAR(50) NOT NULL,
  distance_km DECIMAL(10, 2),
  estimated_duration_hours INT,
  base_fare DECIMAL(10, 2),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_source_dest (source_city, destination_city),
  UNIQUE KEY unique_route (source_city, destination_city)
);

-- Buses Table
CREATE TABLE IF NOT EXISTS buses (
  id INT PRIMARY KEY AUTO_INCREMENT,
  bus_owner_id INT NOT NULL,
  bus_name VARCHAR(100) NOT NULL,
  registration_number VARCHAR(50) UNIQUE NOT NULL,
  bus_type ENUM('AC', 'Non-AC', 'Sleeper') NOT NULL,
  total_seats INT NOT NULL,
  current_route_id INT,
  manufacturer VARCHAR(50),
  model_year INT,
  seating_capacity INT,
  amenities JSON,
  number_plate VARCHAR(50),
  rto_approval VARCHAR(100),
  fitness_expiry_date DATE,
  fitness_details JSON,
  bus_images JSON,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (bus_owner_id) REFERENCES bus_owners(id) ON DELETE CASCADE,
  FOREIGN KEY (current_route_id) REFERENCES routes(id) ON DELETE SET NULL,
  INDEX idx_owner (bus_owner_id),
  INDEX idx_registration (registration_number)
);

-- Schedules Table
CREATE TABLE IF NOT EXISTS schedules (
  id INT PRIMARY KEY AUTO_INCREMENT,
  bus_id INT NOT NULL,
  route_id INT NOT NULL,
  departure_date DATE NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  available_seats INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  is_cancelled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
  FOREIGN KEY (route_id) REFERENCES routes(id),
  INDEX idx_date (departure_date),
  INDEX idx_bus (bus_id),
  INDEX idx_route (route_id)
);

-- Seats Table
CREATE TABLE IF NOT EXISTS seats (
  id INT PRIMARY KEY AUTO_INCREMENT,
  schedule_id INT NOT NULL,
  seat_number VARCHAR(10) NOT NULL,
  is_booked BOOLEAN DEFAULT FALSE,
  booked_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE,
  FOREIGN KEY (booked_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY unique_seat (schedule_id, seat_number),
  INDEX idx_schedule (schedule_id),
  INDEX idx_booked (is_booked)
);

-- Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  booking_reference VARCHAR(50) UNIQUE NOT NULL,
  user_id INT NOT NULL,
  schedule_id INT NOT NULL,
  total_seats INT NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
  booking_status ENUM('confirmed', 'cancelled', 'completed') DEFAULT 'confirmed',
  payment_method VARCHAR(50),
  transaction_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (schedule_id) REFERENCES schedules(id),
  INDEX idx_user (user_id),
  INDEX idx_reference (booking_reference),
  INDEX idx_payment_status (payment_status)
);

-- Passengers Table
CREATE TABLE IF NOT EXISTS passengers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  booking_id INT NOT NULL,
  seat_id INT NOT NULL,
  passenger_name VARCHAR(100) NOT NULL,
  passenger_email VARCHAR(100),
  passenger_phone VARCHAR(20),
  age INT,
  gender ENUM('Male', 'Female', 'Other'),
  id_type VARCHAR(50),
  id_number VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (seat_id) REFERENCES seats(id),
  INDEX idx_booking (booking_id)
);

-- E-Tickets Table
CREATE TABLE IF NOT EXISTS etickets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  ticket_number VARCHAR(50) UNIQUE NOT NULL,
  booking_id INT NOT NULL,
  passenger_id INT NOT NULL,
  bus_id INT NOT NULL,
  schedule_id INT NOT NULL,
  source_city VARCHAR(50),
  destination_city VARCHAR(50),
  seat_number VARCHAR(10),
  boarding_point VARCHAR(100),
  dropping_point VARCHAR(100),
  departure_date DATE,
  departure_time TIME,
  arrival_time TIME,
  status ENUM('active', 'used', 'cancelled') DEFAULT 'active',
  qr_code TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id),
  FOREIGN KEY (passenger_id) REFERENCES passengers(id),
  FOREIGN KEY (bus_id) REFERENCES buses(id),
  FOREIGN KEY (schedule_id) REFERENCES schedules(id),
  INDEX idx_ticket_number (ticket_number),
  INDEX idx_status (status)
);

-- Bus Tracking Table
CREATE TABLE IF NOT EXISTS bus_tracking (
  id INT PRIMARY KEY AUTO_INCREMENT,
  schedule_id INT NOT NULL,
  bus_id INT NOT NULL,
  current_latitude DECIMAL(10, 8),
  current_longitude DECIMAL(11, 8),
  current_location VARCHAR(255),
  speed_kmh DECIMAL(5, 2),
  heading INT,
  eta_minutes INT,
  is_delayed BOOLEAN DEFAULT FALSE,
  delay_minutes INT DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE,
  FOREIGN KEY (bus_id) REFERENCES buses(id),
  INDEX idx_schedule (schedule_id),
  INDEX idx_bus (bus_id)
);

-- Ratings & Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  bus_id INT NOT NULL,
  rating DECIMAL(3, 2),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (bus_id) REFERENCES buses(id),
  INDEX idx_bus (bus_id),
  INDEX idx_rating (rating)
);

-- Support Tickets Table
CREATE TABLE IF NOT EXISTS support_tickets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  subject VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  status ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_status (status),
  INDEX idx_user (user_id)
);

-- System Logs Table
CREATE TABLE IF NOT EXISTS system_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  action VARCHAR(100),
  user_id INT,
  entity_type VARCHAR(50),
  entity_id INT,
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
