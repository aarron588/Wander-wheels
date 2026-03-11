// Bus Tracking Functions

let trackingInterval;

async function resolveScheduleId() {
    const fromUrl = new URLSearchParams(window.location.search).get('schedule_id');
    if (fromUrl) {
        return fromUrl;
    }

    if (!isAuthenticated() || getUserRole() !== 'passenger') {
        return null;
    }

    const response = await apiCall('/passenger/bookings', 'GET', null, true);
    if (!response || !response.bookings || response.bookings.length === 0) {
        return null;
    }

    const activeBooking = response.bookings.find((b) => (b.booking_status || '').toLowerCase() !== 'cancelled');
    return activeBooking ? activeBooking.schedule_id : null;
}

async function loadTracking() {
    const scheduleId = await resolveScheduleId();

    if (!scheduleId) {
        document.getElementById('trackingDetails').innerHTML = '<p>No active trip found to track.</p>';
        return;
    }

    const response = await apiCall(`/tracking/${scheduleId}`, 'GET', null, false);

    if (response && response.tracking) {
        displayTracking(response.tracking);
        // Refresh tracking every 30 seconds
        trackingInterval = setInterval(() => loadTracking(), 30000);
    } else {
        document.getElementById('trackingDetails').innerHTML = '<p>Cannot load tracking information</p>';
    }
}

function displayTracking(tracking) {
    const delayClass = tracking.is_delayed ? 'delayed' : 'on-time';
    const delayInfo = tracking.is_delayed ? 
        `<p style="color: red;"><strong>⚠️ Delayed by ${tracking.delay_minutes} minutes</strong></p>` : 
        '<p style="color: green;"><strong>✓ On Time</strong></p>';

    const html = `
        <div style="background: white; padding: 2rem; border-radius: 10px;">
            <h2>${tracking.bus_name}</h2>
            
            <div class="ticket-info">
                <div>
                    <strong>From:</strong><br>
                    ${tracking.source_city}
                </div>
                <div>
                    <strong>To:</strong><br>
                    ${tracking.destination_city}
                </div>
            </div>

            <div class="ticket-info">
                <div>
                    <strong>Departure:</strong><br>
                    ${formatDateDisplay(tracking.departure_date)} ${formatTimeDisplay(tracking.departure_time)}
                </div>
                <div>
                    <strong>Arrival:</strong><br>
                    ${formatTimeDisplay(tracking.arrival_time)}
                </div>
            </div>

            <div class="ticket-info">
                <div>
                    <strong>Current Location:</strong><br>
                    ${tracking.current_location || 'Loading...'}
                </div>
                <div>
                    <strong>Speed:</strong><br>
                    ${tracking.speed_kmh || 0} km/h
                </div>
            </div>

            <div class="ticket-info">
                <div>
                    <strong>Estimated Time to Arrival:</strong><br>
                    ${tracking.eta_minutes || 'Calculating...'} minutes
                </div>
                <div>
                    <strong>Status:</strong><br>
                    ${delayInfo}
                </div>
            </div>

            <div style="margin-top: 1.5rem;">
                <strong>Coordinates:</strong><br>
                Latitude: ${tracking.current_latitude || 'N/A'}<br>
                Longitude: ${tracking.current_longitude || 'N/A'}
            </div>
        </div>
    `;

    document.getElementById('trackingDetails').innerHTML = html;
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadTracking);
} else {
    loadTracking();
}
