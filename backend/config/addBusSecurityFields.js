const pool = require('./database');

/**
 * Migration: Add security, safety, and business details to buses and bus_owners tables
 */
async function addBusSecurityFields() {
  const conn = await pool.getConnection();
  try {
    console.log('Adding security and safety fields to buses table...');
    
    // Check if columns exist before adding them
    const [columns] = await conn.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='buses' AND COLUMN_NAME IN ('number_plate', 'rto_approval', 'fitness_expiry_date', 'bus_images', 'fitness_details', 'approval_status')`
    );
    
    const existingColumns = columns.map(col => col.COLUMN_NAME);
    
    // Add number_plate column if not exists
    if (!existingColumns.includes('number_plate')) {
      await conn.query(`ALTER TABLE buses ADD COLUMN number_plate VARCHAR(50)`);
      console.log('✓ Added number_plate column');
    }
    
    // Add rto_approval column if not exists
    if (!existingColumns.includes('rto_approval')) {
      await conn.query(`ALTER TABLE buses ADD COLUMN rto_approval VARCHAR(100)`);
      console.log('✓ Added rto_approval column');
    }
    
    // Add fitness_expiry_date column if not exists
    if (!existingColumns.includes('fitness_expiry_date')) {
      await conn.query(`ALTER TABLE buses ADD COLUMN fitness_expiry_date DATE`);
      console.log('✓ Added fitness_expiry_date column');
    }
    
    // Add fitness_details column if not exists
    if (!existingColumns.includes('fitness_details')) {
      await conn.query(`ALTER TABLE buses ADD COLUMN fitness_details JSON`);
      console.log('✓ Added fitness_details column');
    }
    
    // Add bus_images column if not exists
    if (!existingColumns.includes('bus_images')) {
      await conn.query(`ALTER TABLE buses ADD COLUMN bus_images JSON`);
      console.log('✓ Added bus_images column');
    }

    // Add approval_status column if not exists
    if (!existingColumns.includes('approval_status')) {
      await conn.query(`ALTER TABLE buses ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'pending'`);
      await conn.query(`UPDATE buses SET approval_status = CASE WHEN is_active = TRUE THEN 'approved' ELSE 'pending' END`);
      console.log('✓ Added buses.approval_status column');
    }
    
    console.log('Adding business details to bus_owners table...');
    
    // Check if columns exist in bus_owners table
    const [ownerColumns] = await conn.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='bus_owners' AND COLUMN_NAME IN ('gst_number', 'company_logo', 'company_contact', 'business_registration_details', 'approval_status')`
    );
    
    const existingOwnerColumns = ownerColumns.map(col => col.COLUMN_NAME);
    
    // Add gst_number column if not exists
    if (!existingOwnerColumns.includes('gst_number')) {
      await conn.query(`ALTER TABLE bus_owners ADD COLUMN gst_number VARCHAR(20)`);
      console.log('✓ Added gst_number column');
    }
    
    // Add company_logo column if not exists
    if (!existingOwnerColumns.includes('company_logo')) {
      await conn.query(`ALTER TABLE bus_owners ADD COLUMN company_logo VARCHAR(255)`);
      console.log('✓ Added company_logo column');
    }
    
    // Add company_contact column if not exists
    if (!existingOwnerColumns.includes('company_contact')) {
      await conn.query(`ALTER TABLE bus_owners ADD COLUMN company_contact VARCHAR(20)`);
      console.log('✓ Added company_contact column');
    }
    
    // Add business_registration_details column if not exists
    if (!existingOwnerColumns.includes('business_registration_details')) {
      await conn.query(`ALTER TABLE bus_owners ADD COLUMN business_registration_details JSON`);
      console.log('✓ Added business_registration_details column');
    }

    // Add approval_status column if not exists
    if (!existingOwnerColumns.includes('approval_status')) {
      await conn.query(`ALTER TABLE bus_owners ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'pending'`);
      await conn.query(`UPDATE bus_owners SET approval_status = CASE WHEN is_approved = TRUE THEN 'approved' ELSE 'pending' END`);
      console.log('✓ Added bus_owners.approval_status column');
    }
    
    console.log('✓ Database migration completed successfully');
  } catch (error) {
    console.error('Error during migration:', error.message);
    throw error;
  } finally {
    conn.release();
  }
}

module.exports = addBusSecurityFields;
