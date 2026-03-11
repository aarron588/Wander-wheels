const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { hashPassword, verifyPassword } = require('../middleware/passwordUtils');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'your_jwt_secret_key_here',
    { expiresIn: '7d' }
  );
};

const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      companyName,
      registrationNumber,
      licenseNumber,
      panNumber,
      bankAccount,
      ifscCode,
      contactPerson,
      officeAddress,
      company_name,
      registration_number,
      license_number,
      pan_number,
      bank_account,
      ifsc_code,
      contact_person,
      office_address,
      gst_number,
      company_contact
    } = req.body;

    const companyNameValue = companyName || company_name;
    const registrationNumberValue = registrationNumber || registration_number;
    const licenseNumberValue = licenseNumber || license_number;
    const panNumberValue = panNumber || pan_number || null;
    const bankAccountValue = bankAccount || bank_account || null;
    const ifscCodeValue = ifscCode || ifsc_code || null;
    const contactPersonValue = contactPerson || contact_person || null;
    const officeAddressValue = officeAddress || office_address || null;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    // Validate bus owner fields if role is bus_owner
    if (role === 'bus_owner') {
      if (!companyNameValue || !registrationNumberValue || !licenseNumberValue || !officeAddressValue || !company_contact) {
        return res.status(400).json({
          message: 'Company name, registration number, license number, company contact and office address are required for bus owners'
        });
      }
    }

    const conn = await pool.getConnection();
    
    // Check if user exists
    const [existingUser] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      conn.release();
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const [result] = await conn.query(
      'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashedPassword, phone, role || 'passenger']
    );

    const userId = result.insertId;
    const newUser = {
      id: userId,
      name,
      email,
      role: role || 'passenger'
    };

    // If bus owner, insert into bus_owner table
    if (role === 'bus_owner') {
      try {
        const businessRegistrationDetails = {
          pan_number: panNumberValue,
          bank_account: bankAccountValue,
          ifsc_code: ifscCodeValue,
          submitted_at: new Date().toISOString()
        };

        await conn.query(
          `INSERT INTO bus_owners (
             user_id, company_name, registration_number, license_number,
             gst_number, company_contact,
             pan_number, bank_account, ifsc_code, contact_person, office_address,
             business_registration_details, total_buses, is_approved, approval_status
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userId,
            companyNameValue,
            registrationNumberValue,
            licenseNumberValue,
            gst_number || null,
            company_contact || null,
            panNumberValue,
            bankAccountValue,
            ifscCodeValue,
            contactPersonValue,
            officeAddressValue,
            JSON.stringify(businessRegistrationDetails),
            0,
            false,
            'pending'
          ]
        );
        console.log(`✓ Bus owner record created for user ${userId}`);
      } catch (dbError) {
        console.error('✗ Error inserting bus owner:', dbError.message);
        // Avoid orphaned user records if bus_owner row insert fails.
        try {
          await conn.query('DELETE FROM users WHERE id = ?', [userId]);
        } catch (cleanupError) {
          console.error('✗ Error cleaning up user after failed bus_owner insert:', cleanupError.message);
        }

        const isDuplicate = dbError && dbError.code === 'ER_DUP_ENTRY';
        const duplicateRegistration = isDuplicate && /registration_number/i.test(dbError.message || '');
        const duplicateLicense = isDuplicate && /license_number/i.test(dbError.message || '');

        conn.release();
        if (duplicateRegistration) {
          return res.status(400).json({ message: 'Business registration number already exists. Please use a different number.' });
        }
        if (duplicateLicense) {
          return res.status(400).json({ message: 'License number already exists. Please use a different number.' });
        }

        return res.status(500).json({ message: 'Failed to create bus owner profile', error: dbError.message });
      }

      conn.release();
      // Bus owners must wait for admin approval before they can log in — do not issue a token
      return res.status(201).json({
        message: 'Registration submitted! Your account is pending admin approval. You will be able to log in once approved.',
        pendingApproval: true
      });
    }

    const token = generateToken(newUser);

    conn.release();

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: newUser
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const conn = await pool.getConnection();
    
    const [users] = await conn.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (users.length === 0) {
      conn.release();
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = users[0];
    const passwordMatch = await verifyPassword(password, user.password);

    if (!passwordMatch) {
      conn.release();
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // For bus owners, check admin approval before allowing login
    if (user.role === 'bus_owner') {
      const [ownerRows] = await conn.query('SELECT is_approved, approval_status FROM bus_owners WHERE user_id = ?', [user.id]);
      if (ownerRows.length === 0) {
        conn.release();
        return res.status(403).json({ message: 'Your account is pending admin approval. Please wait for approval before logging in.' });
      }
      const owner = ownerRows[0];
      const approvalStatus = owner.approval_status || (owner.is_approved ? 'approved' : 'pending');
      if (approvalStatus === 'rejected') {
        conn.release();
        return res.status(403).json({ message: 'Your account approval was rejected by admin.' });
      }
      if (approvalStatus !== 'approved') {
        conn.release();
        return res.status(403).json({ message: 'Your account is pending admin approval. Please wait for approval before logging in.' });
      }
    }

    const token = generateToken(user);

    conn.release();

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const conn = await pool.getConnection();
    
    const [users] = await conn.query('SELECT id, name, email, phone, role, avatar_url, address FROM users WHERE id = ?', [req.user.id]);
    
    if (users.length === 0) {
      conn.release();
      return res.status(404).json({ message: 'User not found' });
    }

    const user = users[0];
    let ownerProfile = null;

    if (user.role === 'bus_owner') {
      const [owners] = await conn.query(
        `SELECT company_name, registration_number, license_number, contact_person,
                office_address, company_contact, pan_number, bank_account, ifsc_code,
                approval_status, total_buses, created_at
         FROM bus_owners
         WHERE user_id = ?
         LIMIT 1`,
        [req.user.id]
      );

      if (owners.length > 0) {
        ownerProfile = owners[0];
      }
    }

    conn.release();

    res.json({
      user,
      ownerProfile
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get profile', error: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, phone, address, avatar_url } = req.body;
    
    const conn = await pool.getConnection();
    
    await conn.query(
      'UPDATE users SET name = ?, phone = ?, address = ?, avatar_url = ? WHERE id = ?',
      [name, phone, address, avatar_url, req.user.id]
    );

    conn.release();

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update profile', error: error.message });
  }
};

module.exports = { register, login, getProfile, updateProfile };
