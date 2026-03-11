// Passenger Functions

async function searchBuses() {
    const source = document.getElementById('source').value;
    const destination = document.getElementById('destination').value;
    const travelDate = document.getElementById('travelDate').value;

    if (!source || !destination || !travelDate) {
        alert('Please fill all search fields');
        return;
    }

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (travelDate < today) {
        alert('Please select today or a future travel date.');
        return;
    }

    const response = await apiCall(
        `/passenger/search?source=${source}&destination=${destination}&departure_date=${travelDate}`,
        'GET',
        null,
        false
    );

    if (response && response.buses) {
        displayBusResults(response.buses);
    } else {
        document.getElementById('busResults').innerHTML = '<p>No buses found</p>';
    }
}

function displayBusResults(buses) {
    const container = document.getElementById('busResults');
    
    if (buses.length === 0) {
        container.innerHTML = '<p>No buses available for this route</p>';
        return;
    }

    let html = '<div class="bookings-grid">';
    
    buses.forEach(bus => {
        html += `
            <div class="booking-card">
                <h3>${bus.company_name} - ${bus.bus_name}</h3>
                <div class="booking-info">
                    <strong>Route:</strong> ${bus.source_city} → ${bus.destination_city}
                </div>
                <div class="booking-info">
                    <strong>Type:</strong> ${bus.bus_type}
                </div>
                <div class="booking-info">
                    <strong>Departure:</strong> ${formatTimeDisplay(bus.departure_time)}
                </div>
                <div class="booking-info">
                    <strong>Available Seats:</strong> ${bus.available_seats}
                </div>
                <div class="booking-info">
                    <strong>Price:</strong> ₹${bus.price}
                </div>
                <button onclick="selectSeats(${bus.schedule_id || bus.id})" class="btn btn-primary">Select Seats</button>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

async function selectSeats(scheduleId) {
    if (!isAuthenticated()) {
        alert('Please login as passenger to continue.');
        window.location.href = '/pages/login.html';
        return;
    }

    if (getUserRole() !== 'passenger') {
        alert('Only passenger accounts can book seats. Please login with a passenger account.');
        redirectBasedOnRole();
        return;
    }

    sessionStorage.setItem('selectedSchedule', scheduleId);
    window.location.href = '/pages/seats.html';
}

async function getMyBookings() {
    const response = await apiCall('/passenger/bookings', 'GET', null, true);
    
    if (response && response.bookings) {
        return response.bookings;
    }
    return [];
}

// Set minimum date to today for travel date picker
document.addEventListener('DOMContentLoaded', function() {
    const dateInput = document.getElementById('travelDate');
    if (dateInput) {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        dateInput.min = today;
        if (!dateInput.value) {
            dateInput.value = today;
        }
    }
});
