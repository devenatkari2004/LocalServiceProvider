const pool = require('../config/db');

exports.getServices = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.name, s.category, s.description, s.price, sp.service_type,
              sp.company_name, sp.rating
       FROM services s
       JOIN service_providers sp ON s.provider_id = sp.id
       WHERE s.is_active = 1 AND sp.is_approved = 1`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addService = async (req, res) => {
  const { name, category, description, price } = req.body;
  const userId = req.user.id;

  if (!name || !category || !price) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const [providers] = await pool.query(
      'SELECT id FROM service_providers WHERE user_id = ?',
      [userId]
    );
    if (!providers.length) {
      return res.status(400).json({ message: 'Provider profile not found' });
    }

    const providerId = providers[0].id;

    const [result] = await pool.query(
      'INSERT INTO services (provider_id, name, category, description, price) VALUES (?, ?, ?, ?, ?)',
      [providerId, name, category, description || null, price]
    );

    res.status(201).json({ message: 'Service added', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getProviderServices = async (req, res) => {
  const userId = req.user.id;
  try {
    const [providers] = await pool.query(
      'SELECT id FROM service_providers WHERE user_id = ?',
      [userId]
    );
    if (!providers.length) {
      return res.status(400).json({ message: 'Provider profile not found' });
    }
    const providerId = providers[0].id;

    const [rows] = await pool.query(
      'SELECT * FROM services WHERE provider_id = ?',
      [providerId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

