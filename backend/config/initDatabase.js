const pool = require('./database');

async function initDatabase() {
  const conn = await pool.getConnection();
  try {
    await conn.query(
      `CREATE TABLE IF NOT EXISTS feedback (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        booking_id INT NOT NULL,
        bus_id INT NOT NULL,
        bus_owner_id INT NOT NULL,
        rating DECIMAL(3,2) NOT NULL,
        comment TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        warning_message TEXT NULL,
        warning_sent_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_feedback_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        CONSTRAINT fk_feedback_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
        CONSTRAINT fk_feedback_owner FOREIGN KEY (bus_owner_id) REFERENCES bus_owners(id) ON DELETE CASCADE
      )`
    );

    await conn.query(
      `CREATE TABLE IF NOT EXISTS owner_warnings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bus_owner_id INT NOT NULL,
        bus_id INT NOT NULL,
        feedback_id INT NOT NULL,
        admin_id INT NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_owner_warning_owner FOREIGN KEY (bus_owner_id) REFERENCES bus_owners(id) ON DELETE CASCADE,
        CONSTRAINT fk_owner_warning_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
        CONSTRAINT fk_owner_warning_feedback FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE,
        CONSTRAINT fk_owner_warning_admin FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
      )`
    );

    await conn.query(
      `CREATE TABLE IF NOT EXISTS admin_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bus_owner_id INT NOT NULL,
        subject VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        admin_reply TEXT NULL,
        replied_at TIMESTAMP NULL DEFAULT NULL,
        is_read_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
        is_read_by_owner BOOLEAN NOT NULL DEFAULT FALSE,
        is_deleted_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
        is_deleted_by_owner BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_admin_msg_owner FOREIGN KEY (bus_owner_id) REFERENCES bus_owners(id) ON DELETE CASCADE
      )`
    );

    // Backward-compatible migration for existing databases.
    await conn.query(
      `ALTER TABLE admin_messages
       ADD COLUMN IF NOT EXISTS is_deleted_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
       ADD COLUMN IF NOT EXISTS is_deleted_by_owner BOOLEAN NOT NULL DEFAULT FALSE`
    );
  } finally {
    conn.release();
  }
}

module.exports = initDatabase;
