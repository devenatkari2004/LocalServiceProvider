const pool = require('../config/db');

exports.getSummary = async (req, res) => {
  try {
    const [[usersCount]] = await pool.query('SELECT COUNT(*) AS total_users FROM users WHERE role = "customer"');
    const [[providersCount]] = await pool.query('SELECT COUNT(*) AS total_providers FROM users WHERE role = "provider"');
    const [[servicesCount]] = await pool.query('SELECT COUNT(*) AS total_services FROM services');
    const [[bookingsCount]] = await pool.query('SELECT COUNT(*) AS total_bookings FROM bookings');

    res.json({
      total_users: usersCount.total_users,
      total_providers: providersCount.total_providers,
      total_services: servicesCount.total_services,
      total_bookings: bookingsCount.total_bookings
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteUser = async (req, res) => {
  const id = req.params.id;
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getProviders = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT sp.id, sp.service_type, sp.company_name, sp.description,
              sp.experience_years, sp.base_price, sp.rating, sp.is_approved,
              u.name, u.email, u.phone
       FROM service_providers sp
       JOIN users u ON sp.user_id = u.id
       ORDER BY sp.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.approveProvider = async (req, res) => {
  const id = req.params.id;
  const { is_approved } = req.body;
  try {
    await pool.query(
      'UPDATE service_providers SET is_approved = ? WHERE id = ?',
      [is_approved ? 1 : 0, id]
    );
    res.json({ message: 'Provider approval updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getServices = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.*, sp.company_name, sp.service_type
       FROM services s
       JOIN service_providers sp ON s.provider_id = sp.id
       ORDER BY s.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateService = async (req, res) => {
  const id = req.params.id;
  const { name, category, price, is_active } = req.body;
  try {
    await pool.query(
      'UPDATE services SET name = ?, category = ?, price = ?, is_active = ? WHERE id = ?',
      [name, category, price, is_active ? 1 : 0, id]
    );
    res.json({ message: 'Service updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteService = async (req, res) => {
  const id = req.params.id;
  try {
    await pool.query('DELETE FROM services WHERE id = ?', [id]);
    res.json({ message: 'Service deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getBookings = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.booking_date, b.booking_time, b.address, b.status,
              u.name AS customer_name, u.email AS customer_email,
              s.name AS service_name, s.category,
              sp.company_name
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN services s ON b.service_id = s.id
       JOIN service_providers sp ON s.provider_id = sp.id
       ORDER BY b.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

