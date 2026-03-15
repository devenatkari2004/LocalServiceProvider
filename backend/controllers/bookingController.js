const pool = require('../config/db');

exports.bookService = async (req, res) => {
  const userId = req.user.id;
  const { service_id, booking_date, booking_time, address } = req.body;

  if (!service_id || !booking_date || !booking_time || !address) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const [services] = await pool.query(
      `SELECT s.id, sp.is_approved
       FROM services s
       JOIN service_providers sp ON s.provider_id = sp.id
       WHERE s.id = ? AND s.is_active = 1`,
      [service_id]
    );
    if (!services.length || !services[0].is_approved) {
      return res.status(400).json({ message: 'Service not available' });
    }

    const [result] = await pool.query(
      'INSERT INTO bookings (user_id, service_id, booking_date, booking_time, address) VALUES (?, ?, ?, ?, ?)',
      [userId, service_id, booking_date, booking_time, address]
    );

    res.status(201).json({ message: 'Booking created', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getUserBookings = async (req, res) => {
  const userId = req.user.id;

  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.booking_date, b.booking_time, b.address, b.status,
              s.name AS service_name, s.category, s.price,
              sp.company_name, sp.service_type
       FROM bookings b
       JOIN services s ON b.service_id = s.id
       JOIN service_providers sp ON s.provider_id = sp.id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.cancelBooking = async (req, res) => {
  const userId = req.user.id;
  const bookingId = req.params.id;

  try {
    const [rows] = await pool.query(
      'SELECT id, status FROM bookings WHERE id = ? AND user_id = ?',
      [bookingId, userId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    const booking = rows[0];
    if (booking.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending bookings can be cancelled' });
    }

    await pool.query(
      'UPDATE bookings SET status = "Cancelled" WHERE id = ?',
      [bookingId]
    );
    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getProviderBookings = async (req, res) => {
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
      `SELECT b.id, b.booking_date, b.booking_time, b.address, b.status,
              s.name AS service_name, u.name AS customer_name, u.phone AS customer_phone
       FROM bookings b
       JOIN services s ON b.service_id = s.id
       JOIN users u ON b.user_id = u.id
       WHERE s.provider_id = ?
       ORDER BY b.created_at DESC`,
      [providerId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateBookingStatus = async (req, res) => {
  const userId = req.user.id;
  const bookingId = req.params.id;
  const { status } = req.body;

  if (!['Pending', 'Completed', 'Cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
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

    const [rows] = await pool.query(
      `SELECT b.id
       FROM bookings b
       JOIN services s ON b.service_id = s.id
       WHERE b.id = ? AND s.provider_id = ?`,
      [bookingId, providerId]
    );
    if (!rows.length) {
      return res.status(404).json({ message: 'Booking not found for this provider' });
    }

    await pool.query(
      'UPDATE bookings SET status = ? WHERE id = ?',
      [status, bookingId]
    );
    res.json({ message: 'Booking status updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

