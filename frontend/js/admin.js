// Admin Functions

let pendingBusesCache = [];
let selectedPendingBusId = null;
let pendingOwnersCache = [];
let selectedPendingOwnerId = null;

async function loadAdminDashboard() {
    if (!isAuthenticated() || getUserRole() !== 'admin') {
        window.location.href = '/pages/login.html';
        return;
    }

    loadOverview();
    loadUnreadMessageCount();
}

async function loadOverview() {
    const response = await apiCall('/admin/report', 'GET', null, true);
    
    if (response && response.report) {
        const report = response.report;
        document.getElementById('totalUsers').textContent = report.totalPassengers;
        document.getElementById('totalBuses').textContent = report.totalBuses;
        document.getElementById('totalBookings').textContent = report.totalBookings;
    }
}

function showSection(section, navItem = null) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(s => s.style.display = 'none');

    const sectionIdMap = {
        'pending-owners': 'pendingOwnersSection'
    };

    const sectionElementId = sectionIdMap[section] || `${section}Section`;
    const sectionElement = document.getElementById(sectionElementId);

    if (!sectionElement) {
        console.error('Section not found:', sectionElementId);
        return;
    }

    // Show selected section
    sectionElement.style.display = 'block';

    // Update active nav
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    if (navItem) {
        navItem.classList.add('active');
    }

    // Load data for section
    switch(section) {
        case 'buses':
            loadBuses();
            break;
        case 'routes':
            loadRoutes();
            break;
        case 'pending-owners':
            loadPendingOwners();
            break;
        case 'feedback':
            loadFeedback();
            break;
        case 'messages':
            loadAdminMessages();
            break;
        case 'reports':
            loadReports();
            break;
    }
}

async function loadUsers() {
    const response = await apiCall('/admin/users', 'GET', null, true);
    
    if (response && response.users) {
        const tbody = document.querySelector('#usersTable tbody');
        let html = '';

        response.users.forEach(user => {
            html += `
                <tr>
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.role}</td>
                    <td>${formatDateTimeDisplay(user.created_at)}</td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    }
}

async function loadBuses() {
    const response = await apiCall('/admin/buses', 'GET', null, true);
    
    if (response && response.buses) {
        const tbody = document.querySelector('#busesTable tbody');
        let html = '';

        response.buses.forEach(bus => {
            html += `
                <tr>
                    <td>${bus.id}</td>
                    <td>${bus.bus_name}</td>
                    <td>${bus.bus_type}</td>
                    <td>${bus.total_seats}</td>
                    <td>${bus.company_name}</td>
                    <td>${bus.is_active ? 'Active' : 'Inactive'}</td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    }
}

async function loadRoutes() {
    const response = await apiCall('/admin/routes', 'GET', null, true);
    
    if (response && response.routes) {
        const tbody = document.querySelector('#routesTable tbody');
        let html = '';

        response.routes.forEach(route => {
            html += `
                <tr>
                    <td>${route.id}</td>
                    <td>${route.source_city}</td>
                    <td>${route.destination_city}</td>
                    <td>${route.distance_km}</td>
                    <td>₹${route.base_fare}</td>
                    <td>
                        <button onclick="deleteRouteById(${route.id})" class="btn" style="background:#d63031;color:white;">Delete</button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    }
}

async function deleteRouteById(routeId) {
    const confirmed = confirm('Delete this route? Buses will be kept, but schedules/bookings on this route will be deleted.');
    if (!confirmed) {
        return;
    }

    const response = await apiCall(`/admin/routes/${routeId}`, 'DELETE', null, true);

    if (response && response.success) {
        const deletedSchedules = response.deletedSchedules || 0;
        alert(`${response.message}. Deleted schedules: ${deletedSchedules}. Buses were kept.`);
        loadRoutes();
        loadOverview();
    } else {
        alert(`Failed to delete route: ${response?.message || 'Unknown error'}`);
    }
}

function showAddRouteForm() {
    const routesSection = document.getElementById('routesSection');
    if (!routesSection) return;

    const existingForm = document.getElementById('addRouteFormContainer');
    if (existingForm) {
        existingForm.style.display = existingForm.style.display === 'none' ? 'block' : 'none';
        return;
    }

    const formHtml = `
        <div id="addRouteFormContainer" style="margin: 1rem 0; padding: 1rem; background: #f8f9fa; border-radius: 8px;">
            <h3 style="margin-bottom: 0.75rem;">Add Route Details</h3>
            <form id="addRouteForm">
                <div class="form-row" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem;">
                    <div class="form-group">
                        <label for="routeSource">Source City</label>
                        <input type="text" id="routeSource" required>
                    </div>
                    <div class="form-group">
                        <label for="routeDestination">Destination City</label>
                        <input type="text" id="routeDestination" required>
                    </div>
                    <div class="form-group">
                        <label for="routeDistance">Distance (km)</label>
                        <input type="number" id="routeDistance" min="1" step="0.01" required>
                    </div>
                    <div class="form-group">
                        <label for="routeDuration">Duration (hours)</label>
                        <input type="number" id="routeDuration" min="0.5" step="0.5" required>
                    </div>
                    <div class="form-group">
                        <label for="routeFare">Base Fare</label>
                        <input type="number" id="routeFare" min="1" step="0.01" required>
                    </div>
                </div>
                <div style="margin-top: 0.75rem; display: flex; gap: 0.5rem;">
                    <button type="submit" class="btn btn-primary">Save Route</button>
                    <button type="button" class="btn" onclick="hideAddRouteForm()">Cancel</button>
                </div>
            </form>
        </div>
    `;

    const table = document.getElementById('routesTable');
    table.insertAdjacentHTML('beforebegin', formHtml);
    document.getElementById('addRouteForm').addEventListener('submit', submitAddRouteForm);
}

function hideAddRouteForm() {
    const formContainer = document.getElementById('addRouteFormContainer');
    if (formContainer) {
        formContainer.style.display = 'none';
    }
}

async function submitAddRouteForm(event) {
    event.preventDefault();

    const payload = {
        source_city: document.getElementById('routeSource').value.trim(),
        destination_city: document.getElementById('routeDestination').value.trim(),
        distance_km: parseFloat(document.getElementById('routeDistance').value),
        estimated_duration_hours: parseFloat(document.getElementById('routeDuration').value),
        base_fare: parseFloat(document.getElementById('routeFare').value)
    };

    if (!payload.source_city || !payload.destination_city || !payload.distance_km || !payload.estimated_duration_hours || !payload.base_fare) {
        alert('Please fill all route fields with valid values.');
        return;
    }

    const response = await apiCall('/admin/routes', 'POST', payload, true);

    if (response && (response.routeId || response.message)) {
        alert('Route added successfully.');
        const form = document.getElementById('addRouteForm');
        if (form) form.reset();
        hideAddRouteForm();
        loadRoutes();
    } else {
        alert(response?.message || 'Failed to add route.');
    }
}

async function loadAllBookings() {
    const response = await apiCall('/admin/bookings', 'GET', null, true);
    
    if (response && response.bookings) {
        const tbody = document.querySelector('#bookingsTable tbody');
        let html = '';

        response.bookings.forEach(booking => {
            html += `
                <tr>
                    <td>${booking.id}</td>
                    <td>${booking.name}</td>
                    <td>${booking.source_city} → ${booking.destination_city}</td>
                    <td>₹${booking.total_amount}</td>
                    <td>${booking.booking_status}</td>
                    <td>${formatDateTimeDisplay(booking.created_at)}</td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    }
}

async function loadPendingOwners() {
    const response = await apiCall('/admin/pending-bus-owners', 'GET', null, true);
    
    if (response && response.owners) {
        pendingOwnersCache = response.owners;
        const tbody = document.querySelector('#pendingOwnersTable tbody');
        let html = '';

        response.owners.forEach(owner => {
            html += `
                <tr>
                    <td>${owner.id}</td>
                    <td>${owner.company_name}</td>
                    <td>${owner.review_contact_person || owner.contact_person || owner.name || '-'}</td>
                    <td>${owner.email || '-'}</td>
                    <td>${owner.review_company_contact || owner.company_contact || owner.phone || '-'}</td>
                    <td>
                        <button onclick="openPendingOwnerReview(${owner.id})" class="btn btn-primary">Review</button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    } else {
        pendingOwnersCache = [];
        const tbody = document.querySelector('#pendingOwnersTable tbody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6">No pending bus owners</td></tr>';
        }
    }

    await loadPendingBuses();
}

function openPendingOwnerReview(ownerId) {
    const owner = pendingOwnersCache.find((item) => item.id === ownerId);
    if (!owner) {
        alert('Owner details not found. Please refresh the list.');
        return;
    }

    selectedPendingOwnerId = ownerId;
    const businessDetails = parseJsonMaybe(owner.business_registration_details) || {};
    const ownerName = owner.name || owner.contact_person || '-';
    const ownerPhone = owner.phone || '-';
    const companyContact = owner.review_company_contact || owner.company_contact || ownerPhone || '-';
    const officeAddress = owner.review_office_address || owner.office_address || '-';
    const contactPerson = owner.review_contact_person || owner.contact_person || ownerName;

    const content = `
        <div class="stats-grid" style="grid-template-columns: repeat(2, minmax(220px, 1fr)); gap: 12px;">
            <div class="booking-card">
                <h4 style="margin-top:0;">Company Details</h4>
                <p><strong>Company Name:</strong> ${owner.company_name || '-'}</p>
                <p><strong>Business Registration No:</strong> ${owner.registration_number || '-'}</p>
                <p><strong>License Number:</strong> ${owner.license_number || '-'}</p>
                <p><strong>Office Address:</strong> ${officeAddress}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Contact Details</h4>
                <p><strong>Owner Name:</strong> ${ownerName}</p>
                <p><strong>Email:</strong> ${owner.email || '-'}</p>
                <p><strong>User Phone:</strong> ${ownerPhone}</p>
                <p><strong>Company Contact:</strong> ${companyContact}</p>
                <p><strong>Contact Person:</strong> ${contactPerson}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Business Registration Details</h4>
                <p><strong>PAN:</strong> ${owner.pan_number || businessDetails.pan_number || '-'}</p>
                <p><strong>Bank Account:</strong> ${owner.bank_account || businessDetails.bank_account || '-'}</p>
                <p><strong>IFSC:</strong> ${owner.ifsc_code || businessDetails.ifsc_code || '-'}</p>
                <p><strong>Submitted At:</strong> ${formatDateTimeDisplay(owner.created_at)}</p>
            </div>
        </div>
    `;

    const panel = document.getElementById('pendingOwnerReviewPanel');
    const contentEl = document.getElementById('pendingOwnerReviewContent');
    const approveBtn = document.getElementById('approveReviewedOwnerBtn');
    const rejectBtn = document.getElementById('rejectReviewedOwnerBtn');

    if (!panel || !contentEl || !approveBtn || !rejectBtn) {
        alert('Owner review panel not available.');
        return;
    }

    contentEl.innerHTML = content;
    approveBtn.onclick = () => approveOwner(selectedPendingOwnerId);
    rejectBtn.onclick = () => rejectOwner(selectedPendingOwnerId);
    panel.style.display = 'block';
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closePendingOwnerReview() {
    selectedPendingOwnerId = null;
    const panel = document.getElementById('pendingOwnerReviewPanel');
    const contentEl = document.getElementById('pendingOwnerReviewContent');
    if (panel) panel.style.display = 'none';
    if (contentEl) contentEl.innerHTML = '';
}

async function approveOwner(ownerId) {
    if (!ownerId) return;
    const response = await apiCall(`/admin/approve-bus-owner/${ownerId}`, 'PUT', {}, true);
    
    if (response && response.message) {
        alert('Bus owner approved!');
        closePendingOwnerReview();
        loadPendingOwners();
    }
}

async function rejectOwner(ownerId) {
    if (!ownerId) return;
    if (!confirm('Are you sure you want to reject this bus owner approval?')) {
        return;
    }

    const response = await apiCall(`/admin/reject-bus-owner/${ownerId}`, 'PUT', {}, true);
    
    if (response && response.message) {
        alert('Bus owner approval rejected!');
        closePendingOwnerReview();
        loadPendingOwners();
    } else {
        alert('Error rejecting bus owner');
    }
}

async function loadPendingBuses() {
    const response = await apiCall('/admin/pending-buses', 'GET', null, true);
    const tbody = document.querySelector('#pendingBusesTable tbody');

    if (!tbody) return;

    if (response && response.buses) {
        pendingBusesCache = response.buses;
        let html = '';

        response.buses.forEach(bus => {
            html += `
                <tr>
                    <td>${bus.id}</td>
                    <td>${bus.bus_name}</td>
                    <td>${bus.registration_number}</td>
                    <td>${bus.bus_type}</td>
                    <td>${bus.total_seats}</td>
                    <td>${bus.company_name}</td>
                    <td>${bus.owner_name}</td>
                    <td>
                        <button onclick="openPendingBusReview(${bus.id})" class="btn btn-primary">Review</button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html || '<tr><td colspan="8">No pending buses</td></tr>';
    } else {
        pendingBusesCache = [];
        tbody.innerHTML = '<tr><td colspan="8">No pending buses</td></tr>';
    }
}

function getImageUrl(path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    const apiOrigin = API_URL.replace(/\/api$/, '');
    if (path.startsWith('/api/')) return `${apiOrigin}${path}`;
    if (path.startsWith('api/')) return `${apiOrigin}/${path}`;
    if (path.startsWith('/uploads/')) return `${apiOrigin}/api${path}`;
    if (path.startsWith('uploads/')) return `${apiOrigin}/api/${path}`;
    if (!path.includes('/')) return `${apiOrigin}/api/uploads/company_logos/${path}`;
    return `${apiOrigin}/${path.replace(/^\/+/, '')}`;
}

function parseJsonMaybe(value) {
    if (!value) return null;
    if (typeof value === 'object') return value;
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
}

function openPendingBusReview(busId) {
    const bus = pendingBusesCache.find((item) => item.id === busId);
    if (!bus) {
        alert('Bus details not found. Please refresh the list.');
        return;
    }

    selectedPendingBusId = busId;

    const amenities = parseJsonMaybe(bus.amenities) || {};
    const fitnessDetails = parseJsonMaybe(bus.fitness_details) || {};
    const businessDetails = parseJsonMaybe(bus.business_registration_details) || {};
    const images = parseJsonMaybe(bus.bus_images) || [];

    const ownerEmail = bus.owner_email || bus.email || '-';
    const ownerPhone = bus.owner_phone || bus.phone || '-';
    const companyContact = bus.company_contact || ownerPhone || '-';
    const numberPlate = bus.number_plate || bus.registration_number || '-';
    const businessRegNo = bus.owner_registration_number || '-';

    const amenitiesList = [
        amenities.wifi ? 'WiFi' : null,
        amenities.charging_port ? 'Charging Port' : null,
        amenities.blanket ? 'Blanket' : null,
        amenities.water_bottle ? 'Water Bottle' : null
    ].filter(Boolean);

    const imageHtml = Array.isArray(images) && images.length
        ? images.map((img) => {
            const url = getImageUrl(img.url || '');
            return `<img src="${url}" alt="Bus image" style="width:100%;max-width:340px;height:220px;object-fit:cover;border-radius:8px;border:1px solid #ddd;">`;
        }).join('')
        : '<span>No images uploaded</span>';

    const content = `
        <div class="stats-grid" style="grid-template-columns: repeat(2, minmax(200px, 1fr)); gap: 12px;">
            <div class="booking-card">
                <h4 style="margin-top:0;">Bus Details</h4>
                <p><strong>Name:</strong> ${bus.bus_name}</p>
                <p><strong>Registration:</strong> ${bus.registration_number}</p>
                <p><strong>Type:</strong> ${bus.bus_type}</p>
                <p><strong>Total Seats:</strong> ${bus.total_seats}</p>
                <p><strong>Manufacturer:</strong> ${bus.manufacturer || '-'}</p>
                <p><strong>Model Year:</strong> ${bus.model_year || '-'}</p>
                <p><strong>Amenities:</strong> ${amenitiesList.length ? amenitiesList.join(', ') : 'None'}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Safety & Compliance</h4>
                <p><strong>Number Plate:</strong> ${numberPlate}</p>
                <p><strong>RTO Approval:</strong> ${bus.rto_approval || '-'}</p>
                <p><strong>Fitness Expiry:</strong> ${formatDateDisplay(bus.fitness_expiry_date) || '-'}</p>
                <p><strong>Fitness Certificate:</strong> ${fitnessDetails.certificate_number || '-'}</p>
                <p><strong>Fitness Notes:</strong> ${fitnessDetails.additional_details || '-'}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Operator Details</h4>
                <p><strong>Company:</strong> ${bus.company_name || '-'}</p>
                <p><strong>Owner:</strong> ${bus.owner_name || '-'}</p>
                <p><strong>Email:</strong> ${ownerEmail}</p>
                <p><strong>Driver Contact:</strong> ${ownerPhone}</p>
                <p><strong>Company Contact:</strong> ${companyContact}</p>
                <p><strong>Business Reg. No:</strong> ${businessRegNo}</p>
                <p><strong>License:</strong> ${bus.license_number || '-'}</p>
                <p><strong>Office Address:</strong> ${bus.office_address || '-'}</p>
                <p><strong>PAN:</strong> ${businessDetails.pan_number || '-'}</p>
                <p><strong>IFSC:</strong> ${businessDetails.ifsc_code || '-'}</p>
                <p><strong>Bank Account:</strong> ${businessDetails.bank_account || '-'}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Bus Images</h4>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">${imageHtml}</div>
            </div>
        </div>
    `;

    const panel = document.getElementById('pendingBusReviewPanel');
    const contentEl = document.getElementById('pendingBusReviewContent');
    const approveBtn = document.getElementById('approveReviewedBusBtn');
    const rejectBtn = document.getElementById('rejectReviewedBusBtn');

    if (!panel || !contentEl || !approveBtn || !rejectBtn) {
        alert('Review panel not available.');
        return;
    }

    contentEl.innerHTML = content;
    approveBtn.onclick = () => approveBus(selectedPendingBusId);
    rejectBtn.onclick = () => rejectBus(selectedPendingBusId);
    panel.style.display = 'block';
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closePendingBusReview() {
    selectedPendingBusId = null;
    const panel = document.getElementById('pendingBusReviewPanel');
    const contentEl = document.getElementById('pendingBusReviewContent');
    if (panel) panel.style.display = 'none';
    if (contentEl) contentEl.innerHTML = '';
}

async function loadFeedback() {
    const response = await apiCall('/admin/feedback', 'GET', null, true);
    const tbody = document.querySelector('#feedbackTable tbody');

    if (!tbody) return;

    if (response && response.feedback) {
        let html = '';
        response.feedback.forEach((item) => {
            const warningCell = item.status === 'warning_sent'
                ? `Warning sent<br><small>${item.warning_message || ''}</small>`
                : `<button onclick="sendFeedbackWarning(${item.id})" class="btn btn-danger">Send Warning</button>`;
            html += `
                <tr>
                    <td>${item.id}</td>
                    <td>${item.passenger_name}</td>
                    <td>${item.email}</td>
                    <td>${item.bus_name}</td>
                    <td>${item.company_name || '-'}</td>
                    <td>${item.rating}</td>
                    <td>${item.comment}</td>
                    <td>${warningCell}</td>
                    <td>${formatDateTimeDisplay(item.created_at)}</td>
                </tr>
            `;
        });

        tbody.innerHTML = html || '<tr><td colspan="9">No feedback submitted yet</td></tr>';
    } else {
        tbody.innerHTML = '<tr><td colspan="9">No feedback submitted yet</td></tr>';
    }
}

async function sendFeedbackWarning(feedbackId) {
    const message = prompt('Enter the warning message for this bus owner:');
    if (!message || !message.trim()) {
        return;
    }

    const response = await apiCall(`/admin/feedback/${feedbackId}/warning`, 'PUT', { message }, true);
    if (response && response.message) {
        alert('Warning sent successfully.');
        loadFeedback();
    } else {
        alert(response?.message || 'Failed to send warning.');
    }
}

async function approveBus(busId) {
    if (!busId) return;
    const response = await apiCall(`/admin/approve-bus/${busId}`, 'PUT', {}, true);

    if (response && response.message) {
        alert('Bus approved!');
        closePendingBusReview();
        loadPendingOwners();
    }
}

async function rejectBus(busId) {
    if (!busId) return;
    if (!confirm('Are you sure you want to reject this bus approval?')) {
        return;
    }

    const response = await apiCall(`/admin/reject-bus/${busId}`, 'PUT', {}, true);

    if (response && response.message) {
        alert('Bus approval rejected!');
        closePendingBusReview();
        loadPendingOwners();
    } else {
        alert('Error rejecting bus');
    }
}

async function loadReports() {
    const response = await apiCall('/admin/report', 'GET', null, true);
    
    if (response && response.report) {
        const report = response.report;
        document.getElementById('reportData').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <h3>Total Passengers</h3>
                    <p>${report.totalPassengers}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Bus Owners</h3>
                    <p>${report.totalBusOwners}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Buses</h3>
                    <p>${report.totalBuses}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Bookings</h3>
                    <p>${report.totalBookings}</p>
                </div>
                <div class="stat-card">
                    <h3>Total Revenue</h3>
                    <p>₹${report.totalRevenue.toFixed(2)}</p>
                </div>
                <div class="stat-card">
                    <h3>Completed Bookings</h3>
                    <p>${report.completedBookings}</p>
                </div>
            </div>
        `;
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAdminDashboard);
} else {
    loadAdminDashboard();
}

// ── Admin Messages ────────────────────────────────────────

let currentReplyMessageId = null;

function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

async function loadAdminMessages() {
    const container = document.getElementById('adminMessagesList');
    if (!container) return;

    const response = await apiCall('/admin/messages', 'GET', null, true);

    // Clear unread badge
    const badge = document.getElementById('adminUnreadBadge');
    if (badge) badge.style.display = 'none';

    if (!response || !response.messages || response.messages.length === 0) {
        container.innerHTML = '<p style="color:#666;">No messages from bus owners yet.</p>';
        return;
    }

    let html = '';
    response.messages.forEach(msg => {
        const hasReply = !!msg.admin_reply;
        const statusColor = hasReply ? '#27ae60' : '#e67e22';
        const statusLabel = hasReply ? 'Replied' : 'Pending Reply';

        html += `
            <div class="booking-card" style="margin-bottom:1rem; border-left:4px solid ${statusColor};">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.5rem;">
                    <div>
                        <strong style="font-size:1rem;">${escapeHtml(msg.subject)}</strong>
                        <span style="background:${statusColor}; color:#fff; border-radius:12px; padding:2px 10px; font-size:0.78rem; margin-left:8px;">${statusLabel}</span>
                    </div>
                    <span style="font-size:0.82rem; color:#888;">${formatDateTimeDisplay(msg.created_at)}</span>
                </div>
                <p style="margin:0.35rem 0 0.1rem; font-size:0.9rem; color:#555;">
                    <strong>From:</strong> ${escapeHtml(msg.company_name)} (${escapeHtml(msg.owner_name)} &mdash; ${escapeHtml(msg.owner_email)})
                </p>
                <p style="margin:0.5rem 0 0.75rem; color:#333;">${escapeHtml(msg.message)}</p>
                ${hasReply ? `
                    <div style="background:#f0faf4; border:1px solid #c3e6cb; border-radius:6px; padding:0.75rem; margin-bottom:0.75rem;">
                        <strong style="color:#1a7a3a;">Your Reply:</strong>
                        <p style="margin:0.35rem 0 0; color:#1a5c2a;">${escapeHtml(msg.admin_reply)}</p>
                        <small style="color:#888;">${formatDateTimeDisplay(msg.replied_at)}</small>
                    </div>` : ''}
                <button onclick="openReplyPanel(${msg.id}, '${escapeHtml(msg.subject).replace(/'/g, "\\'")}')" class="btn btn-sm btn-primary">
                    ${hasReply ? 'Update Reply' : 'Reply'}
                </button>
                ${hasReply ? `<button onclick="deleteAdminMessage(${msg.id})" class="btn btn-sm btn-danger" style="margin-left:0.5rem;">Delete</button>` : ''}
            </div>
        `;
    });

    container.innerHTML = html;
}

function openReplyPanel(messageId, subject) {
    currentReplyMessageId = messageId;
    document.getElementById('replyContext').innerHTML = `<strong>Replying to:</strong> ${escapeHtml(subject)}`;
    document.getElementById('replyText').value = '';
    document.getElementById('replyPanel').style.display = 'block';
    document.getElementById('replyPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeReplyPanel() {
    document.getElementById('replyPanel').style.display = 'none';
    currentReplyMessageId = null;
}

async function submitAdminReply() {
    const reply = document.getElementById('replyText').value.trim();
    if (!reply) {
        alert('Please enter a reply.');
        return;
    }
    if (!currentReplyMessageId) return;

    const response = await apiCall(`/admin/messages/${currentReplyMessageId}/reply`, 'PUT', { reply }, true);

    if (response && response.message) {
        alert('Reply sent successfully!');
        closeReplyPanel();
        loadAdminMessages();
    } else {
        alert(response?.message || 'Failed to send reply.');
    }
}

async function loadUnreadMessageCount() {
    const response = await apiCall('/admin/messages/unread-count', 'GET', null, true);
    if (response && response.count > 0) {
        const badge = document.getElementById('adminUnreadBadge');
        if (badge) {
            badge.textContent = response.count;
            badge.style.display = 'inline';
        }
    }
}

async function deleteAdminMessage(messageId) {
    if (!confirm('Delete this message? This cannot be undone.')) return;
    const response = await apiCall(`/admin/messages/${messageId}`, 'DELETE', null, true);
    if (response && response.message) {
        loadAdminMessages();
    } else {
        alert(response?.message || 'Failed to delete message.');
    }
}
