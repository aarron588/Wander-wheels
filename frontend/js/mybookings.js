// My Bookings Functions

async function loadBookings() {
    if (!isAuthenticated()) {
        window.location.href = '/pages/login.html';
        return;
    }

    const response = await apiCall('/passenger/bookings', 'GET', null, true);
    if (response && response.bookings) {
        displayBookings(response.bookings, 'all');
    }
}

function displayBookings(bookings, filter) {
    let filteredBookings = bookings;

    if (filter !== 'all') {
        filteredBookings = bookings.filter(b => b.booking_status === filter);
    }

    const container = document.getElementById('bookingsList');
    
    if (filteredBookings.length === 0) {
        container.innerHTML = '<p>No bookings found</p>';
        return;
    }

    let html = '<div class="bookings-grid">';

    filteredBookings.forEach(booking => {
        const status = (booking.booking_status || '').toLowerCase();
        const statusColor = status === 'confirmed'
            ? '#90EE90'
            : (status === 'cancelled' ? '#FFB6C6' : '#FFE08A');
        const canCancel = status !== 'cancelled' && status !== 'completed';
        const canTrack = status !== 'cancelled';

        html += `
            <div class="booking-card">
                <h3>Booking #${booking.booking_reference}</h3>
                <div class="booking-info">
                    <strong>From:</strong> ${booking.source_city}
                </div>
                <div class="booking-info">
                    <strong>To:</strong> ${booking.destination_city}
                </div>
                <div class="booking-info">
                    <strong>Date:</strong> ${formatDateDisplay(booking.departure_date)}
                </div>
                <div class="booking-info">
                    <strong>Time:</strong> ${formatTimeDisplay(booking.departure_time)}
                </div>
                <div class="booking-info">
                    <strong>Seats:</strong> ${booking.total_seats}
                </div>
                <div class="booking-info">
                    <strong>Amount:</strong> ₹${booking.total_amount}
                </div>
                <div class="booking-info">
                    <strong>Status:</strong> <span style="background: ${statusColor}; padding: 2px 8px; border-radius: 3px;">${booking.booking_status}</span>
                </div>
                <button onclick="viewTicket(${booking.id})" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">View E-Ticket</button>
                ${canCancel ? `<button onclick="cancelBooking(${booking.id})" class="btn btn-danger" style="width: 100%; margin-top: 0.5rem;">Cancel Ticket</button>` : ''}
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

function filterBookings(status) {
    // Update active button
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Reload bookings with filter
    apiCall('/passenger/bookings', 'GET', null, true).then(response => {
        if (response && response.bookings) {
            displayBookings(response.bookings, status);
        }
    });
}

function viewTicket(bookingId) {
    window.location.href = `/pages/eticket.html?booking_id=${bookingId}`;
}

function trackBus(scheduleId) {
    window.location.href = `/pages/tracking.html?schedule_id=${scheduleId}`;
}

async function cancelBooking(bookingId) {
    const shouldCancel = confirm('Are you sure you want to cancel this ticket?');
    if (!shouldCancel) {
        return;
    }

    const response = await apiCall(`/passenger/booking/${bookingId}/cancel`, 'PUT', {}, true);

    if (response && response.message) {
        alert('Ticket cancelled successfully. You can still view the cancelled e-ticket.');
        await loadBookings();
    } else {
        alert('Failed to cancel ticket: ' + (response?.message || 'Unknown error'));
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadBookings);
} else {
    loadBookings();
}
