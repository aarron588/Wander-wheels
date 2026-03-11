// Bus Owner Functions

let ownerBusesCache = [];

function formatDateDisplay(value) {
    if (!value) return '-';
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }
    return value;
}

function formatTimeDisplay(value) {
    if (!value) return '-';

    // Handle MySQL TIME strings like HH:mm:ss
    if (typeof value === 'string' && value.includes(':') && !value.includes('T')) {
        const parts = value.split(':');
        const h = parseInt(parts[0], 10);
        const m = parts[1] || '00';
        if (!Number.isNaN(h)) {
            const hour12 = ((h + 11) % 12) + 1;
            const ampm = h >= 12 ? 'PM' : 'AM';
            return `${hour12}:${m} ${ampm}`;
        }
    }

    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
        return d.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    }

    return value;
}

function formatDateTimeDisplay(value) {
    if (!value) return '-';
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
        return `${formatDateDisplay(value)} ${formatTimeDisplay(value)}`;
    }
    return value;
}

async function loadOwnerDashboard() {
    if (!isAuthenticated() || getUserRole() !== 'bus_owner') {
        window.location.href = '/pages/login.html';
        return;
    }

    // Load overview stats
    const busesResponse = await apiCall('/bus-owner/buses', 'GET', null, true);
    const bookingsResponse = await apiCall('/bus-owner/bookings', 'GET', null, true);

    if (busesResponse && busesResponse.buses) {
        document.getElementById('totalBuses').textContent = busesResponse.buses.length;
    }

    if (bookingsResponse && bookingsResponse.bookings) {
        const revenue = bookingsResponse.bookings.reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0);
        document.getElementById('totalRevenue').textContent = '₹' + revenue.toFixed(2);
    }
}

function initOwnerDashboardEvents() {
    const addBusBtn = document.getElementById('addBusBtn');
    const cancelAddBusBtn = document.getElementById('cancelAddBusBtn');
    const addBusForm = document.getElementById('addBusForm');
    const addScheduleBtn = document.getElementById('addScheduleBtn');
    const cancelAddScheduleBtn = document.getElementById('cancelAddScheduleBtn');
    const addScheduleForm = document.getElementById('addScheduleForm');

    if (addBusBtn) {
        addBusBtn.addEventListener('click', showAddBusForm);
    }

    if (cancelAddBusBtn) {
        cancelAddBusBtn.addEventListener('click', hideAddBusForm);
    }

    if (addBusForm) {
        addBusForm.addEventListener('submit', submitAddBusForm);
    }

    if (addScheduleBtn) {
        addScheduleBtn.addEventListener('click', showAddScheduleForm);
    }

    if (cancelAddScheduleBtn) {
        cancelAddScheduleBtn.addEventListener('click', hideAddScheduleForm);
    }

    if (addScheduleForm) {
        addScheduleForm.addEventListener('submit', submitAddScheduleForm);
    }

    // Set minimum date to today
    const dateInput = document.getElementById('scheduleDepartureDate');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;
    }
}

function showSection(section, navItem = null) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(s => s.style.display = 'none');
    
    // Show selected section
    document.getElementById(section + 'Section').style.display = 'block';

    // Update active nav
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    if (navItem) {
        navItem.classList.add('active');
    }

    // Load data for section
    switch(section) {
        case 'buses':
            loadOwnerBuses();
            break;
        case 'schedules':
            loadOwnerSchedules();
            break;
        case 'warnings':
            loadOwnerWarnings();
            break;
        case 'contact':
            loadContactMessages();
            break;
        case 'profile':
            loadOwnerProfile();
            break;
    }
}

async function loadOwnerBuses() {
    const response = await apiCall('/bus-owner/buses', 'GET', null, true);
    
    if (response && response.buses) {
        ownerBusesCache = response.buses;
        const tbody = document.querySelector('#busesTable tbody');
        let html = '';

        response.buses.forEach(bus => {
            let amenitiesDisplay = '-';
            if (bus.amenities) {
                try {
                    const amenities = typeof bus.amenities === 'string' ? JSON.parse(bus.amenities) : bus.amenities;
                    const amenitiesList = [];
                    if (amenities.wifi) amenitiesList.push('📡 WiFi');
                    if (amenities.charging_port) amenitiesList.push('🔌 Charging');
                    if (amenities.blanket) amenitiesList.push('🛌 Blanket');
                    if (amenities.water_bottle) amenitiesList.push('💧 Water');
                    amenitiesDisplay = amenitiesList.length > 0 ? amenitiesList.join(', ') : 'None';
                } catch (e) {
                    amenitiesDisplay = 'N/A';
                }
            }
            
            const approvalStatus = bus.approval_status || (bus.is_active ? 'approved' : 'pending');
            const statusDisplay = approvalStatus === 'approved'
                ? '<span style="color: green; font-weight: bold;">✓ Active</span>'
                : approvalStatus === 'rejected'
                    ? '<span style="color: red; font-weight: bold;">✗ Approval Rejected</span>'
                    : '<span style="color: orange;">⏳ Pending</span>';

            html += `
                <tr>
                    <td>${bus.bus_name}</td>
                    <td>${bus.bus_type}</td>
                    <td>${bus.total_seats}</td>
                    <td>${amenitiesDisplay}</td>
                    <td>${statusDisplay}</td>
                    <td style="display:flex; gap:8px; align-items:center;">
                        <button class="btn btn-sm btn-info" onclick="viewBusDetails(${bus.id})">View</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteOwnerBus(${bus.id})">Delete</button>
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    }
}

async function loadOwnerSchedules() {
    const response = await apiCall('/bus-owner/schedules', 'GET', null, true);
    
    if (response && response.schedules) {
        const tbody = document.querySelector('#schedulesTable tbody');
        let html = '';

        response.schedules.forEach(schedule => {
            html += `
                <tr>
                    <td>${schedule.bus_name}</td>
                    <td>${schedule.source_city} → ${schedule.destination_city}</td>
                    <td>${formatDateDisplay(schedule.departure_date)}</td>
                    <td>${formatTimeDisplay(schedule.departure_time)}</td>
                    <td>${schedule.available_seats}</td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    }
}

async function loadScheduleFormData() {
    const [busesResponse, routesResponse] = await Promise.all([
        apiCall('/bus-owner/schedulable-buses', 'GET', null, true),
        apiCall('/bus-owner/routes', 'GET', null, true),
        apiCall('/bus-owner/schedules', 'GET', null, true)
    ]);

    const busSelect = document.getElementById('scheduleBusId');
    const routeSelect = document.getElementById('scheduleRouteId');

    if (busSelect && busesResponse && busesResponse.buses) {
        busSelect.innerHTML = '<option value="">Select Bus</option>';
        busesResponse.buses.forEach(bus => {
            busSelect.innerHTML += `<option value="${bus.id}">${bus.bus_name} (${bus.registration_number})</option>`;
        });

        if (busesResponse.buses.length === 0) {
            busSelect.innerHTML = '<option value="">All buses are currently scheduled. Add new schedule after completion.</option>';
        }
    }

    if (routeSelect && routesResponse && routesResponse.routes) {
        routeSelect.innerHTML = '<option value="">Select Route</option>';
        routesResponse.routes.forEach(route => {
            routeSelect.innerHTML += `<option value="${route.id}">${route.source_city} -> ${route.destination_city}</option>`;
        });

        if (routesResponse.routes.length === 0) {
            routeSelect.innerHTML = '<option value="">No routes found. Ask admin to add routes.</option>';
        }
    } else if (routeSelect) {
        routeSelect.innerHTML = '<option value="">Unable to load routes. Please login again.</option>';
        if (routesResponse && routesResponse.message) {
            console.error('Routes load error:', routesResponse.message);
        }
    }

    if (busesResponse && busesResponse.message && busesResponse.message.includes('Not registered as a bus owner')) {
        alert('Your account is missing bus owner profile data. Please register as bus owner again.');
    }
}

async function loadOwnerProfile() {
    const response = await apiCall('/auth/profile', 'GET', null, true);
    
    if (response && response.user) {
        const owner = response.ownerProfile || {};
        const approvalStatus = owner.approval_status || 'pending';
        const approvalStatusDisplay = approvalStatus === 'approved'
            ? '<span style="color: green; font-weight: bold;">Approved</span>'
            : approvalStatus === 'rejected'
                ? '<span style="color: red; font-weight: bold;">Rejected</span>'
                : '<span style="color: orange; font-weight: bold;">Pending</span>';

        document.getElementById('profileInfo').innerHTML = `
            <div class="booking-card">
                <h3>${response.user.name}</h3>
                <p><strong>Email:</strong> ${response.user.email}</p>
                <p><strong>Phone:</strong> ${response.user.phone || '-'}</p>
                <p><strong>Company Name:</strong> ${owner.company_name || '-'}</p>
                <p><strong>Business Registration No:</strong> ${owner.registration_number || '-'}</p>
                <p><strong>License Number:</strong> ${owner.license_number || '-'}</p>
                <p><strong>Company Contact:</strong> ${owner.company_contact || '-'}</p>
                <p><strong>Contact Person:</strong> ${owner.contact_person || '-'}</p>
                <p><strong>Office Address:</strong> ${owner.office_address || '-'}</p>
                <p><strong>PAN:</strong> ${owner.pan_number || '-'}</p>
                <p><strong>IFSC:</strong> ${owner.ifsc_code || '-'}</p>
                <p><strong>Bank Account:</strong> ${owner.bank_account || '-'}</p>
                <p><strong>Total Buses:</strong> ${owner.total_buses ?? 0}</p>
                <p><strong>Approval Status:</strong> ${approvalStatusDisplay}</p>
            </div>
        `;
    }
}

async function loadOwnerWarnings() {
    const response = await apiCall('/bus-owner/warnings', 'GET', null, true);
    const tbody = document.querySelector('#warningsTable tbody');

    if (!tbody) return;

    if (response && response.warnings) {
        let html = '';
        response.warnings.forEach((warning) => {
            html += `
                <tr>
                    <td>${warning.id}</td>
                    <td>${warning.bus_name}</td>
                    <td>${warning.message}</td>
                    <td>${formatDateTimeDisplay(warning.created_at)}</td>
                </tr>
            `;
        });

        tbody.innerHTML = html || '<tr><td colspan="4">No warnings found</td></tr>';
    } else {
        tbody.innerHTML = '<tr><td colspan="4">No warnings found</td></tr>';
    }
}

function showAddBusForm() {
    document.getElementById('addBusFormContainer').style.display = 'block';
}

function hideAddBusForm() {
    document.getElementById('addBusFormContainer').style.display = 'none';
    document.getElementById('addBusForm').reset();
    document.getElementById('imagePreview').innerHTML = '';
}

function handleOwnerPermissionError(response, actionText) {
    const message = (response?.message || '').toLowerCase();
    if (message.includes('insufficient permissions') || message.includes('unauthorized')) {
        alert(`Cannot ${actionText}. You are currently logged in with a different role in this browser tab/session. Please login again as Bus Owner.`);
        redirectBasedOnRole();
        return true;
    }
    return false;
}

// Image preview functionality
document.addEventListener('DOMContentLoaded', function() {
    const busImagesInput = document.getElementById('busImages');
    if (busImagesInput) {
        busImagesInput.addEventListener('change', function(e) {
            const preview = document.getElementById('imagePreview');
            preview.innerHTML = '';
            
            Array.from(e.target.files).forEach(file => {
                const reader = new FileReader();
                reader.onload = function(event) {
                    const img = document.createElement('img');
                    img.src = event.target.result;
                    img.style.width = '100px';
                    img.style.height = '100px';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '4px';
                    img.title = file.name;
                    preview.appendChild(img);
                };
                reader.readAsDataURL(file);
            });
        });
    }
});

async function submitAddBusForm(event) {
    event.preventDefault();

    const busImages = document.getElementById('busImages');
    const formData = new FormData();
    
    // Add basic information
    formData.append('bus_name', document.getElementById('busName').value.trim());
    formData.append('bus_type', document.getElementById('busType').value);
    formData.append('total_seats', parseInt(document.getElementById('totalSeats').value, 10));
    const manufacturerValue = document.getElementById('manufacturer').value.trim();
    const modelYearValue = document.getElementById('modelYear').value;
    if (manufacturerValue) formData.append('manufacturer', manufacturerValue);
    if (modelYearValue) formData.append('model_year', parseInt(modelYearValue, 10));
    
    // Add amenities
    formData.append('has_wifi', document.getElementById('hasWifi').checked);
    formData.append('has_charging_port', document.getElementById('hasChargingPort').checked);
    formData.append('has_blanket', document.getElementById('hasBlanket').checked);
    formData.append('has_water_bottle', document.getElementById('hasWaterBottle').checked);
    
    // Add safety details
    formData.append('number_plate', document.getElementById('numberPlate').value.trim());
    const rtoApprovalValue = document.getElementById('rtoApproval').value.trim();
    const fitnessCertificateValue = document.getElementById('fitnessCertificateNumber').value.trim();
    const fitnessExpiryValue = document.getElementById('fitnessExpiryDate').value;
    const fitnessDetailsValue = document.getElementById('fitnessDetails').value.trim();
    if (rtoApprovalValue) formData.append('rto_approval', rtoApprovalValue);
    if (fitnessCertificateValue) formData.append('fitness_certificate_number', fitnessCertificateValue);
    if (fitnessExpiryValue) formData.append('fitness_expiry_date', fitnessExpiryValue);
    if (fitnessDetailsValue) formData.append('fitness_details_json', fitnessDetailsValue);
    
    // Add images
    if (busImages.files.length > 0) {
        Array.from(busImages.files).forEach(file => {
            formData.append('bus_images', file);
        });
    }

    // Validate required fields
    if (!formData.get('bus_name') || !formData.get('bus_type') || !formData.get('total_seats')) {
        alert('Please fill all required fields (Bus Name, Type, Total Seats).');
        return;
    }

    if (!formData.get('number_plate')) {
        alert('Please provide the bus number plate information.');
        return;
    }

    try {
        const token = getToken();
        if (!token) {
            alert('Session expired. Please login again.');
            window.location.href = '/pages/login.html';
            return;
        }

        const response = await fetch(`${API_URL}/bus-owner/bus`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        let result = null;
        try {
            result = await response.json();
        } catch (parseError) {
            throw new Error('Received non-JSON response from server.');
        }

        if (response.ok && result.busId) {
            alert(result.message || 'Bus added successfully with all details!');
            hideAddBusForm();
            await loadOwnerBuses();
            await loadOwnerDashboard();
        } else {
            if (handleOwnerPermissionError(result, 'add bus')) {
                return;
            }
            alert('Failed to add bus: ' + (result?.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error submitting form:', error);
        alert('An error occurred while adding the bus. Please try again.');
    }
}

function showAddScheduleForm() {
    const container = document.getElementById('addScheduleFormContainer');
    if (container) {
        container.style.display = 'block';
    }
    loadScheduleFormData();
}

function hideAddScheduleForm() {
    const container = document.getElementById('addScheduleFormContainer');
    if (container) {
        container.style.display = 'none';
    }
    const form = document.getElementById('addScheduleForm');
    if (form) {
        form.reset();
    }
}

async function submitAddScheduleForm(event) {
    event.preventDefault();

    const payload = {
        bus_id: parseInt(document.getElementById('scheduleBusId').value, 10),
        route_id: parseInt(document.getElementById('scheduleRouteId').value, 10),
        departure_date: document.getElementById('scheduleDepartureDate').value,
        departure_time: document.getElementById('scheduleDepartureTime').value,
        arrival_time: document.getElementById('scheduleArrivalTime').value,
        price: parseFloat(document.getElementById('schedulePrice').value)
    };

    if (!payload.bus_id || !payload.route_id || !payload.departure_date || !payload.departure_time || !payload.arrival_time || !payload.price) {
        alert('Please fill all schedule fields.');
        return;
    }

    const response = await apiCall('/bus-owner/schedule', 'POST', payload, true);

    if (handleOwnerPermissionError(response, 'add schedule')) {
        return;
    }

    if (response && response.scheduleId) {
        alert('Schedule added successfully!');
        hideAddScheduleForm();
        await loadOwnerSchedules();
    } else {
        alert('Failed to add schedule: ' + (response?.message || 'Unknown error'));
    }
}

function viewBusDetails(busId) {
    const bus = ownerBusesCache.find((item) => item.id === busId);
    if (!bus) {
        alert('Bus details not found. Please refresh the bus list.');
        return;
    }

    let amenitiesList = [];
    if (bus.amenities) {
        try {
            const amenities = typeof bus.amenities === 'string' ? JSON.parse(bus.amenities) : bus.amenities;
            if (amenities.wifi) amenitiesList.push('WiFi');
            if (amenities.charging_port) amenitiesList.push('Charging Port');
            if (amenities.blanket) amenitiesList.push('Blanket');
            if (amenities.water_bottle) amenitiesList.push('Water Bottle');
        } catch (e) {
            amenitiesList = [];
        }
    }

    let fitnessDetails = {};
    if (bus.fitness_details) {
        try {
            fitnessDetails = typeof bus.fitness_details === 'string' ? JSON.parse(bus.fitness_details) : bus.fitness_details;
        } catch (e) {
            fitnessDetails = {};
        }
    }

    let imageHtml = '<span>No images uploaded</span>';
    if (bus.bus_images) {
        try {
            const images = typeof bus.bus_images === 'string' ? JSON.parse(bus.bus_images) : bus.bus_images;
            if (Array.isArray(images) && images.length) {
                imageHtml = images.map((img) => {
                    const rawUrl = img.url || '';
                    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `${API_URL.replace(/\/api$/, '')}${rawUrl}`;
                    return `<img src="${url}" alt="Bus image" style="width:220px;height:150px;object-fit:cover;border-radius:8px;border:1px solid #ddd;">`;
                }).join('');
            }
        } catch (e) {
            imageHtml = '<span>Unable to load images</span>';
        }
    }

    const approvalStatus = bus.approval_status || (bus.is_active ? 'approved' : 'pending');
    const statusLabel = approvalStatus === 'approved' ? 'Active' : approvalStatus === 'rejected' ? 'Approval Rejected' : 'Pending';

    const content = `
        <div class="stats-grid" style="grid-template-columns: repeat(2, minmax(220px, 1fr)); gap: 12px;">
            <div class="booking-card">
                <h4 style="margin-top:0;">Basic Information</h4>
                <p><strong>Name:</strong> ${bus.bus_name || '-'}</p>
                <p><strong>Type:</strong> ${bus.bus_type || '-'}</p>
                <p><strong>Seats:</strong> ${bus.total_seats || '-'}</p>
                <p><strong>Status:</strong> ${statusLabel}</p>
                <p><strong>Manufacturer:</strong> ${bus.manufacturer || '-'}</p>
                <p><strong>Model Year:</strong> ${bus.model_year || '-'}</p>
                <p><strong>Created At:</strong> ${formatDateTimeDisplay(bus.created_at)}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Safety & Compliance</h4>
                <p><strong>Number Plate:</strong> ${bus.number_plate || bus.registration_number || '-'}</p>
                <p><strong>RTO Approval:</strong> ${bus.rto_approval || '-'}</p>
                <p><strong>Fitness Expiry:</strong> ${formatDateDisplay(bus.fitness_expiry_date)}</p>
                <p><strong>Fitness Certificate:</strong> ${fitnessDetails.certificate_number || '-'}</p>
                <p><strong>Fitness Notes:</strong> ${fitnessDetails.additional_details || '-'}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Amenities</h4>
                <p>${amenitiesList.length ? amenitiesList.join(', ') : 'No amenities selected'}</p>
            </div>
            <div class="booking-card">
                <h4 style="margin-top:0;">Bus Images</h4>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">${imageHtml}</div>
            </div>
        </div>
    `;

    const panel = document.getElementById('busDetailsPanel');
    const contentEl = document.getElementById('busDetailsContent');
    if (!panel || !contentEl) {
        alert('Bus details panel not available.');
        return;
    }

    contentEl.innerHTML = content;
    panel.style.display = 'block';
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeBusDetails() {
    const panel = document.getElementById('busDetailsPanel');
    const contentEl = document.getElementById('busDetailsContent');
    if (panel) panel.style.display = 'none';
    if (contentEl) contentEl.innerHTML = '';
}

async function deleteOwnerBus(busId) {
    if (!busId) return;

    if (!confirm('Are you sure you want to delete this bus? This will also delete related schedules and bookings data.')) {
        return;
    }

    const response = await apiCall(`/bus-owner/bus/${busId}`, 'DELETE', null, true);

    if (handleOwnerPermissionError(response, 'delete bus')) {
        return;
    }

    if (response && response.message) {
        alert('Bus deleted successfully!');
        closeBusDetails();
        await loadOwnerBuses();
        await loadOwnerDashboard();
        await loadOwnerSchedules();
    } else {
        alert('Failed to delete bus: ' + (response?.message || 'Unknown error'));
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initOwnerDashboardEvents();
        loadOwnerDashboard();
    });
} else {
    initOwnerDashboardEvents();
    loadOwnerDashboard();
}

// ── Contact Admin ─────────────────────────────────────────

async function sendContactMessage() {
    const subject = document.getElementById('msgSubject').value.trim();
    const message = document.getElementById('msgBody').value.trim();

    if (!subject || !message) {
        alert('Please fill in both Subject and Message.');
        return;
    }

    const response = await apiCall('/bus-owner/messages', 'POST', { subject, message }, true);

    if (response && response.message) {
        alert('Message sent to admin successfully!');
        document.getElementById('msgSubject').value = '';
        document.getElementById('msgBody').value = '';
        loadContactMessages();
    } else {
        alert(response?.message || 'Failed to send message. Please try again.');
    }
}

async function loadContactMessages() {
    const container = document.getElementById('contactMessagesList');
    if (!container) return;

    const response = await apiCall('/bus-owner/messages', 'GET', null, true);

    if (!response || !response.messages || response.messages.length === 0) {
        container.innerHTML = '<p style="color:#666;">No messages sent yet.</p>';
        return;
    }

    let html = '';
    response.messages.forEach(msg => {
        const hasReply = msg.admin_reply;
        const replyBadge = hasReply
            ? '<span style="background:#27ae60; color:#fff; border-radius:12px; padding:2px 10px; font-size:0.78rem; margin-left:8px;">Replied</span>'
            : '<span style="background:#e67e22; color:#fff; border-radius:12px; padding:2px 10px; font-size:0.78rem; margin-left:8px;">Awaiting Reply</span>';

        html += `
            <div class="booking-card" style="margin-bottom:1rem; border-left: 4px solid ${hasReply ? '#27ae60' : '#e67e22'};">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.5rem;">
                    <strong style="font-size:1rem;">${escapeHtml(msg.subject)}</strong>
                    <div style="display:flex; align-items:center; gap:0.75rem;">
                        <span style="font-size:0.82rem; color:#888;">${formatDateTimeDisplay(msg.created_at)}</span>
                        <button onclick="deleteContactMessage(${msg.id})" class="btn btn-sm btn-danger" title="Delete message">🗑 Delete</button>
                    </div>
                </div>
                <p style="margin: 0.5rem 0 0.25rem; color:#444;">${escapeHtml(msg.message)}</p>
                ${replyBadge}
                ${hasReply ? `
                    <div style="margin-top:0.75rem; background:#f0faf4; border:1px solid #c3e6cb; border-radius:6px; padding:0.75rem;">
                        <strong style="color:#1a7a3a;">Admin Reply:</strong>
                        <p style="margin:0.35rem 0 0; color:#1a5c2a;">${escapeHtml(msg.admin_reply)}</p>
                        <small style="color:#888;">Replied: ${formatDateTimeDisplay(msg.replied_at)}</small>
                    </div>` : ''}
            </div>
        `;
    });

    container.innerHTML = html;
}

async function deleteContactMessage(messageId) {
    if (!confirm('Are you sure you want to delete this message?')) return;
    const response = await apiCall(`/bus-owner/messages/${messageId}`, 'DELETE', null, true);
    if (response && response.message) {
        loadContactMessages();
    } else {
        alert(response?.message || 'Failed to delete message.');
    }
}

function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
