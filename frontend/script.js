const API_BASE = '/api';

function getAuth() {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  return { token, user: user ? JSON.parse(user) : null };
}

function setAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function authHeaders() {
  const { token } = getAuth();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Navbar auth area for services page
(function initNavAuthArea() {
  const navAuth = document.getElementById('navAuthArea');
  if (!navAuth) return;
  const { user } = getAuth();

  if (!user) {
    navAuth.innerHTML = `
      <a href="login.html" class="btn btn-outline-primary btn-sm">Login</a>
      <a href="register.html" class="btn btn-primary btn-sm">Register</a>
    `;
    return;
  }

  navAuth.innerHTML = `
    <span class="me-2 small text-muted">Hi, ${user.name}</span>
    <a href="dashboard.html" class="btn btn-outline-secondary btn-sm me-2">Dashboard</a>
    <button class="btn btn-outline-danger btn-sm" id="navLogoutBtn">Logout</button>
  `;
  const btn = document.getElementById('navLogoutBtn');
  btn?.addEventListener('click', () => {
    clearAuth();
    window.location.href = 'index.html';
  });
})();

// Login form
(function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const role = document.getElementById('loginRole').value;
    const errBox = document.getElementById('loginError');
    errBox.classList.add('d-none');

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Login failed');
      }
      setAuth(data.token, data.user);

      if (data.user.role === 'admin') {
        window.location.href = 'admin.html';
      } else if (data.user.role === 'provider') {
        window.location.href = 'dashboard.html';
      } else {
        window.location.href = 'services.html';
      }
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('d-none');
    }
  });
})();

// Register form
(function initRegister() {
  const form = document.getElementById('registerForm');
  const roleSelect = document.getElementById('regRole');
  const providerFields = document.getElementById('providerFields');
  if (!form) return;

  roleSelect.addEventListener('change', () => {
    if (roleSelect.value === 'provider') {
      providerFields.classList.remove('d-none');
    } else {
      providerFields.classList.add('d-none');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value;
    const role = roleSelect.value;
    const service_type = document.getElementById('regServiceType').value;
    const company_name = document.getElementById('regCompany').value.trim();
    const base_price = document.getElementById('regBasePrice').value;
    const errBox = document.getElementById('registerError');
    const okBox = document.getElementById('registerSuccess');
    errBox.classList.add('d-none');
    okBox.classList.add('d-none');

    if (password.length < 6) {
      errBox.textContent = 'Password must be at least 6 characters.';
      errBox.classList.remove('d-none');
      return;
    }

    if (role === 'provider' && !service_type) {
      errBox.textContent = 'Service type is required for providers.';
      errBox.classList.remove('d-none');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          role,
          service_type,
          company_name,
          base_price
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Registration failed');
      }
      okBox.textContent = 'Registration successful. You can now login.';
      okBox.classList.remove('d-none');
      form.reset();
      providerFields.classList.add('d-none');
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('d-none');
    }
  });
})();

// Services page
(function initServices() {
  const listEl = document.getElementById('servicesList');
  if (!listEl) return;

  const emptyEl = document.getElementById('servicesEmpty');
  const filterEl = document.getElementById('serviceCategoryFilter');
  let servicesCache = [];

  async function loadServices() {
    listEl.innerHTML = '<div class="text-center py-4 w-100">Loading...</div>';
    try {
      const res = await fetch(`${API_BASE}/services`);
      const data = await res.json();
      servicesCache = data;
      render();
    } catch {
      listEl.innerHTML =
        '<div class="text-danger text-center py-4 w-100">Failed to load services.</div>';
    }
  }

  function render() {
    const filter = filterEl.value;
    const items = servicesCache.filter(
      (s) => !filter || s.category === filter || s.service_type === filter
    );

    listEl.innerHTML = '';
    if (!items.length) {
      emptyEl.classList.remove('d-none');
      return;
    }
    emptyEl.classList.add('d-none');

    items.forEach((s) => {
      const col = document.createElement('div');
      col.className = 'col-12 col-md-6 col-lg-4';
      col.innerHTML = `
        <div class="card service-card h-100">
          <div class="card-body d-flex flex-column">
            <h5 class="card-title mb-1">${s.name}</h5>
            <div class="small text-muted mb-1">${s.category} • ${
        s.service_type || ''
      }</div>
            <div class="small mb-2">${s.company_name || 'Independent provider'}</div>
            <p class="card-text flex-grow-1 small text-muted">${
              s.description || ''
            }</p>
            <div class="d-flex justify-content-between align-items-center mt-2">
              <div>
                <div class="fw-semibold text-primary">₹${Number(
                  s.price
                ).toFixed(0)}</div>
                <div class="small text-muted">
                  <span class="rating-star">★</span>
                  ${(s.rating || 4.5).toFixed(1)}
                </div>
              </div>
              <button class="btn btn-primary btn-sm" data-service-id="${
                s.id
              }">Book</button>
            </div>
          </div>
        </div>`;
      listEl.appendChild(col);
    });

    listEl.querySelectorAll('button[data-service-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-service-id');
        localStorage.setItem(
          'selectedService',
          JSON.stringify(servicesCache.find((x) => x.id === Number(id)))
        );
        window.location.href = 'booking.html';
      });
    });
  }

  filterEl.addEventListener('change', render);
  loadServices();
})();

// Booking page
(function initBooking() {
  const form = document.getElementById('bookingForm');
  if (!form) return;

  const { user } = getAuth();
  if (!user || user.role !== 'customer') {
    window.location.href = 'login.html';
    return;
  }

  const svcInfoEl = document.getElementById('selectedServiceDetails');
  const svc = localStorage.getItem('selectedService');
  if (svc) {
    const s = JSON.parse(svc);
    svcInfoEl.textContent = `${s.name} • ${
      s.category
    } • ₹${Number(s.price).toFixed(0)} from ${s.company_name || 'Provider'}`;
  } else {
    svcInfoEl.textContent = 'No service selected. Go back to services.';
  }

  const today = new Date().toISOString().split('T')[0];
  document.getElementById('bookingDate').min = today;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('bookingError');
    const okBox = document.getElementById('bookingSuccess');
    errBox.classList.add('d-none');
    okBox.classList.add('d-none');

    if (!svc) {
      errBox.textContent = 'No service selected.';
      errBox.classList.remove('d-none');
      return;
    }
    const s = JSON.parse(svc);

    try {
      const res = await fetch(`${API_BASE}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders()
        },
        body: JSON.stringify({
          service_id: s.id,
          booking_date: document.getElementById('bookingDate').value,
          booking_time: document.getElementById('bookingTime').value,
          address: document.getElementById('bookingAddress').value
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to create booking');
      }
      okBox.textContent = 'Booking confirmed!';
      okBox.classList.remove('d-none');
      form.reset();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('d-none');
    }
  });
})();

// Dashboard (customer & provider)
(function initDashboard() {
  const title = document.getElementById('dashboardTitle');
  if (!title) return;

  const { user } = getAuth();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }

  const logoutBtn = document.getElementById('logoutBtn');
  logoutBtn?.addEventListener('click', () => {
    clearAuth();
    window.location.href = 'index.html';
  });

  if (user.role === 'customer') {
    title.textContent = 'My Bookings';
    document.getElementById('customerDashboard').classList.remove('d-none');
    loadCustomerBookings();
  } else if (user.role === 'provider') {
    title.textContent = 'Provider Dashboard';
    document.getElementById('providerDashboard').classList.remove('d-none');
    initProviderDashboard();
  } else if (user.role === 'admin') {
    document.getElementById('adminRedirect').classList.remove('d-none');
  }
})();

async function loadCustomerBookings() {
  const body = document.getElementById('customerBookingsBody');
  if (!body) return;
  const empty = document.getElementById('customerBookingsEmpty');
  body.innerHTML = '<tr><td colspan="6">Loading...</td></tr>';

  try {
    const res = await fetch(`${API_BASE}/bookings`, {
      headers: { ...authHeaders() }
    });
    const data = await res.json();
    if (!res.ok) throw new Error();

    body.innerHTML = '';
    if (!data.length) {
      empty.classList.remove('d-none');
      return;
    }
    empty.classList.add('d-none');

    data.forEach((b) => {
      const tr = document.createElement('tr');
      const badgeClass =
        b.status === 'Completed'
          ? 'badge-status-completed'
          : b.status === 'Cancelled'
          ? 'badge-status-cancelled'
          : 'badge-status-pending';
      tr.innerHTML = `
        <td>${b.service_name}</td>
        <td>${b.company_name || b.service_type}</td>
        <td>${b.booking_date} ${b.booking_time}</td>
        <td>${b.address}</td>
        <td><span class="badge ${badgeClass}">${b.status}</span></td>
        <td class="text-end">
          ${
            b.status === 'Pending'
              ? `<button class="btn btn-outline-danger btn-sm" data-cancel="${b.id}">Cancel</button>`
              : ''
          }
        </td>`;
      body.appendChild(tr);
    });

    body.querySelectorAll('button[data-cancel]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-cancel');
        if (!confirm('Cancel this booking?')) return;
        await fetch(`${API_BASE}/bookings/${id}/cancel`, {
          method: 'PATCH',
          headers: { ...authHeaders() }
        });
        loadCustomerBookings();
      });
    });
  } catch {
    body.innerHTML =
      '<tr><td colspan="6" class="text-danger">Failed to load bookings.</td></tr>';
  }
}

async function initProviderDashboard() {
  const svcBody = document.getElementById('providerServicesBody');
  const svcEmpty = document.getElementById('providerServicesEmpty');
  const bookBody = document.getElementById('providerBookingsBody');
  const bookEmpty = document.getElementById('providerBookingsEmpty');
  const addForm = document.getElementById('addServiceForm');

  async function loadServices() {
    svcBody.innerHTML = '<tr><td colspan="3">Loading...</td></tr>';
    try {
      const res = await fetch(`${API_BASE}/services/mine`, {
        headers: { ...authHeaders() }
      });
      const data = await res.json();
      svcBody.innerHTML = '';
      if (!data.length) {
        svcEmpty.classList.remove('d-none');
        return;
      }
      svcEmpty.classList.add('d-none');
      data.forEach((s) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${s.name}</td><td>${s.category}</td><td>₹${Number(
          s.price
        ).toFixed(0)}</td>`;
        svcBody.appendChild(tr);
      });
    } catch {
      svcBody.innerHTML =
        '<tr><td colspan="3" class="text-danger">Failed to load services.</td></tr>';
    }
  }

  async function loadProviderBookings() {
    bookBody.innerHTML = '<tr><td colspan="5">Loading...</td></tr>';
    try {
      const res = await fetch(`${API_BASE}/bookings/provider`, {
        headers: { ...authHeaders() }
      });
      const data = await res.json();
      bookBody.innerHTML = '';
      if (!data.length) {
        bookEmpty.classList.remove('d-none');
        return;
      }
      bookEmpty.classList.add('d-none');

      data.forEach((b) => {
        const badgeClass =
          b.status === 'Completed'
            ? 'badge-status-completed'
            : b.status === 'Cancelled'
            ? 'badge-status-cancelled'
            : 'badge-status-pending';
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${b.customer_name} <div class="small text-muted">${
          b.customer_phone
        }</div></td>
          <td>${b.service_name}</td>
          <td>${b.booking_date} ${b.booking_time}</td>
          <td><span class="badge ${badgeClass}">${b.status}</span></td>
          <td class="text-end">
            <div class="btn-group btn-group-sm">
              <button class="btn btn-outline-success" data-status="Completed" data-id="${
                b.id
              }">Complete</button>
              <button class="btn btn-outline-danger" data-status="Cancelled" data-id="${
                b.id
              }">Cancel</button>
            </div>
          </td>`;
        bookBody.appendChild(tr);
      });

      bookBody.querySelectorAll('button[data-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const status = btn.getAttribute('data-status');
          await fetch(`${API_BASE}/bookings/${id}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              ...authHeaders()
            },
            body: JSON.stringify({ status })
          });
          loadProviderBookings();
        });
      });
    } catch {
      bookBody.innerHTML =
        '<tr><td colspan="5" class="text-danger">Failed to load bookings.</td></tr>';
    }
  }

  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await fetch(`${API_BASE}/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders()
        },
        body: JSON.stringify({
          name: document.getElementById('svcName').value,
          category: document.getElementById('svcCategory').value,
          price: document.getElementById('svcPrice').value,
          description: ''
        })
      });
      addForm.reset();
      loadServices();
    } catch {
      alert('Failed to add service');
    }
  });

  loadServices();
  loadProviderBookings();
}

// Admin panel
(function initAdmin() {
  const nav = document.getElementById('adminNav');
  const loginForm = document.getElementById('adminLoginForm');
  if (!nav || !loginForm) return;

  let adminToken = null;

  nav.querySelectorAll('button[data-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      nav.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-target');
      document
        .querySelectorAll('.admin-section')
        .forEach((s) => s.classList.add('d-none'));
      document.getElementById(target).classList.remove('d-none');
    });
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;
    const errBox = document.getElementById('adminLoginError');
    errBox.classList.add('d-none');
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: 'admin' })
      });
      const data = await res.json();
      if (!res.ok || data.user.role !== 'admin') {
        throw new Error(data.message || 'Invalid admin credentials');
      }
      adminToken = data.token;
      setAuth(data.token, data.user);
      loadAdminSummary();
      loadAdminUsers();
      loadAdminProviders();
      loadAdminServices();
      loadAdminBookings();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('d-none');
    }
  });

  function headers() {
    return adminToken ? { Authorization: `Bearer ${adminToken}` } : {};
  }

  async function loadAdminSummary() {
    const res = await fetch(`${API_BASE}/admin/summary`, { headers: headers() });
    const data = await res.json();
    document.getElementById('summaryUsers').textContent =
      data.total_users ?? 0;
    document.getElementById('summaryProviders').textContent =
      data.total_providers ?? 0;
    document.getElementById('summaryServices').textContent =
      data.total_services ?? 0;
    document.getElementById('summaryBookings').textContent =
      data.total_bookings ?? 0;
  }

  async function loadAdminUsers() {
    const body = document.getElementById('adminUsersBody');
    const res = await fetch(`${API_BASE}/admin/users`, { headers: headers() });
    const data = await res.json();
    body.innerHTML = '';
    data.forEach((u) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${u.id}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td>${u.phone}</td>
        <td>${u.role}</td>
        <td>${new Date(u.created_at).toLocaleDateString()}</td>
        <td class="text-end">
          <button class="btn btn-outline-danger btn-sm" data-delete-user="${
            u.id
          }">Delete</button>
        </td>`;
      body.appendChild(tr);
    });
    body.querySelectorAll('button[data-delete-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-user');
        if (!confirm('Delete this user?')) return;
        await fetch(`${API_BASE}/admin/users/${id}`, {
          method: 'DELETE',
          headers: headers()
        });
        loadAdminUsers();
      });
    });
  }

  async function loadAdminProviders() {
    const body = document.getElementById('adminProvidersBody');
    const res = await fetch(`${API_BASE}/admin/providers`, {
      headers: headers()
    });
    const data = await res.json();
    body.innerHTML = '';
    data.forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.id}</td>
        <td>${p.name}</td>
        <td>${p.email}</td>
        <td>${p.service_type}</td>
        <td>${p.company_name || '-'}</td>
        <td>₹${Number(p.base_price || 0).toFixed(0)}</td>
        <td>${p.is_approved ? 'Yes' : 'No'}</td>
        <td class="text-end">
          <button class="btn btn-outline-primary btn-sm" data-toggle-approve="${
            p.id
          }" data-approved="${p.is_approved}">
            ${p.is_approved ? 'Revoke' : 'Approve'}
          </button>
        </td>`;
      body.appendChild(tr);
    });
    body.querySelectorAll('button[data-toggle-approve]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-toggle-approve');
        const approved = btn.getAttribute('data-approved') === '1';
        await fetch(`${API_BASE}/admin/providers/${id}/approve`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...headers()
          },
          body: JSON.stringify({ is_approved: !approved })
        });
        loadAdminProviders();
      });
    });
  }

  async function loadAdminServices() {
    const body = document.getElementById('adminServicesBody');
    const res = await fetch(`${API_BASE}/admin/services`, {
      headers: headers()
    });
    const data = await res.json();
    body.innerHTML = '';
    data.forEach((s) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${s.id}</td>
        <td>${s.name}</td>
        <td>${s.category}</td>
        <td>${s.company_name}</td>
        <td>₹${Number(s.price).toFixed(0)}</td>
        <td>${s.is_active ? 'Yes' : 'No'}</td>
        <td class="text-end">
          <button class="btn btn-outline-danger btn-sm" data-delete-service="${
            s.id
          }">Delete</button>
        </td>`;
      body.appendChild(tr);
    });
    body.querySelectorAll('button[data-delete-service]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-delete-service');
        if (!confirm('Delete this service?')) return;
        await fetch(`${API_BASE}/admin/services/${id}`, {
          method: 'DELETE',
          headers: headers()
        });
        loadAdminServices();
      });
    });
  }

  async function loadAdminBookings() {
    const body = document.getElementById('adminBookingsBody');
    const res = await fetch(`${API_BASE}/admin/bookings`, {
      headers: headers()
    });
    const data = await res.json();
    body.innerHTML = '';
    data.forEach((b) => {
      const badgeClass =
        b.status === 'Completed'
          ? 'badge-status-completed'
          : b.status === 'Cancelled'
          ? 'badge-status-cancelled'
          : 'badge-status-pending';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${b.id}</td>
        <td>${b.customer_name} <div class="small text-muted">${
        b.customer_email
      }</div></td>
        <td>${b.service_name}</td>
        <td>${b.company_name}</td>
        <td>${b.booking_date} ${b.booking_time}</td>
        <td><span class="badge ${badgeClass}">${b.status}</span></td>`;
      body.appendChild(tr);
    });
  }
})();

