// Dashboard Functions

function getTodayDateString() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function normalizeDateOnly(value) {
    if (!value) return '';
    if (typeof value === 'string') {
        return value.slice(0, 10);
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return '';
    }

    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
}

async function loadDashboard() {
    if (!isAuthenticated()) {
        window.location.href = '/pages/login.html';
        return;
    }

    // Load user info
    const profileResponse = await apiCall('/auth/profile', 'GET', null, true);
    if (profileResponse && profileResponse.user) {
        document.getElementById('userInfo').innerHTML = `
            <h3>${profileResponse.user.name}</h3>
        `;
        document.getElementById('welcomeMsg').textContent = `Welcome back, ${profileResponse.user.name}!`;
    }

    // Load bookings
    const bookingsResponse = await apiCall('/passenger/bookings', 'GET', null, true);
    if (bookingsResponse && bookingsResponse.bookings) {
        const bookings = bookingsResponse.bookings;
        document.getElementById('totalBookings').textContent = bookings.length;
        
        const upcoming = bookings.filter(b => new Date(b.departure_date) > new Date()).length;
        document.getElementById('upcomingTrips').textContent = upcoming;

        // Display recent bookings
        displayRecentBookings(bookings.slice(0, 3));
        populateFeedbackBookings(bookings);
    }

    initFeedbackForm();
}

function populateFeedbackBookings(bookings) {
    const select = document.getElementById('feedbackBooking');
    const submitButton = document.querySelector('#feedbackForm button[type="submit"]');
    if (!select) return;

    const today = getTodayDateString();
    const eligibleBookings = bookings.filter((booking) => {
        const status = (booking.booking_status || '').toLowerCase();
        const rideDate = normalizeDateOnly(booking.departure_date);
        return status !== 'cancelled' && rideDate && rideDate <= today;
    });

    select.innerHTML = '<option value="">Select Booking</option>';

    eligibleBookings.forEach((booking) => {
        select.innerHTML += `<option value="${booking.id}">${booking.booking_reference} - ${booking.source_city} to ${booking.destination_city}</option>`;
    });

    if (eligibleBookings.length === 0) {
        select.innerHTML = '<option value="">Feedback is available on or after the ride date</option>';
        select.disabled = true;
        if (submitButton) submitButton.disabled = true;
        return;
    }

    select.disabled = false;
    if (submitButton) submitButton.disabled = false;
}

function initFeedbackForm() {
    const form = document.getElementById('feedbackForm');
    if (!form || form.dataset.initialized === 'true') {
        return;
    }

    form.dataset.initialized = 'true';
    form.addEventListener('submit', submitFeedback);
}

async function submitFeedback(event) {
    event.preventDefault();

    const payload = {
        booking_id: document.getElementById('feedbackBooking').value,
        rating: document.getElementById('feedbackRating').value,
        comment: document.getElementById('feedbackComment').value.trim()
    };

    if (!payload.booking_id || !payload.rating || !payload.comment) {
        alert('Please complete all feedback fields.');
        return;
    }

    const response = await apiCall('/passenger/feedback', 'POST', payload, true);

    if (response && response.message) {
        alert('Feedback submitted successfully. Admin can now review it.');
        document.getElementById('feedbackForm').reset();
    } else {
        alert(response?.message || 'Failed to submit feedback.');
    }
}

function displayRecentBookings(bookings) {
    const container = document.getElementById('recentBookings');
    let html = '<div class="bookings-grid">';

    bookings.forEach(booking => {
        html += `
            <div class="booking-card">
                <h3>Booking #${booking.booking_reference}</h3>
                <div class="booking-info">
                    <strong>Route:</strong> ${booking.source_city} → ${booking.destination_city}
                </div>
                <div class="booking-info">
                    <strong>Date:</strong> ${formatDateDisplay(booking.departure_date)}
                </div>
                <div class="booking-info">
                    <strong>Status:</strong> ${booking.booking_status}
                </div>
                <div class="booking-info">
                    <strong>Amount:</strong> ₹${booking.total_amount}
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadDashboard);
} else {
    loadDashboard();
}
