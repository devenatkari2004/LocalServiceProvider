const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey';
const JWT_EXPIRES_IN = '7d';

exports.register = async (req, res) => {
  const { name, email, phone, password, role, service_type, company_name, base_price } = req.body;

  if (!name || !email || !phone || !password) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const userRole = role || 'customer';

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, phone, hash, userRole]
    );

    let provider = null;
    if (userRole === 'provider') {
      if (!service_type) {
        return res.status(400).json({ message: 'Service type is required for providers' });
      }
      const [provResult] = await pool.query(
        'INSERT INTO service_providers (user_id, service_type, company_name, base_price, is_approved) VALUES (?, ?, ?, ?, 0)',
        [result.insertId, service_type, company_name || null, base_price || 0]
      );
      provider = { id: provResult.insertId, service_type };
    }

    res.status(201).json({
      message: 'Registration successful',
      user: { id: result.insertId, name, email, role: userRole },
      provider
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = rows[0];

    if (role && user.role !== role) {
      return res.status(401).json({ message: 'Invalid role for this account' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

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
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

