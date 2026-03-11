// Seating Functions

let selectedSeats = [];
let scheduleId;
let schedulePrice = 0;

async function loadSeatLayout() {
    if (!isAuthenticated()) {
        alert('Please login as passenger to continue.');
        window.location.href = '/pages/login.html';
        return;
    }

    if (getUserRole() !== 'passenger') {
        alert('Only passenger accounts can create bookings.');
        redirectBasedOnRole();
        return;
    }

    scheduleId = sessionStorage.getItem('selectedSchedule');
    
    if (!scheduleId) {
        window.location.href = '/pages/search.html';
        return;
    }

    if (!/^\d+$/.test(String(scheduleId))) {
        sessionStorage.removeItem('selectedSchedule');
        alert('Invalid schedule selected. Please choose your bus again.');
        window.location.href = '/pages/search.html';
        return;
    }

    const response = await apiCall(`/passenger/seats/${scheduleId}`, 'GET', null, false);
    
    if (response && response.seats) {
        if (response.schedule && response.schedule.id) {
            scheduleId = response.schedule.id;
            sessionStorage.setItem('selectedSchedule', String(response.schedule.id));
        }
        displaySeats(response.seats, response.schedule);
        displaySummary(response.schedule, response.seats);
    } else {
        const message = response?.message || 'Unable to load seats right now. Please try searching again.';
        alert(message);
        sessionStorage.removeItem('selectedSchedule');
        window.location.href = '/pages/search.html';
    }
}

function displaySeats(seats, schedule) {
    const container = document.getElementById('seatContainer');
    
    // Group seats by row
    const seatsByRow = {};
    seats.forEach(seat => {
        const rowNum = seat.seat_number.split('-')[0];
        if (!seatsByRow[rowNum]) {
            seatsByRow[rowNum] = [];
        }
        seatsByRow[rowNum].push(seat);
    });

    let html = '';
    const rows = Object.keys(seatsByRow).sort((a, b) => parseInt(a) - parseInt(b));
    
    rows.forEach(rowNum => {
        html += '<div class="seat-row">';
        const seatsInRow = seatsByRow[rowNum].sort((a, b) => {
            const colA = parseInt(a.seat_number.split('-')[1]);
            const colB = parseInt(b.seat_number.split('-')[1]);
            return colA - colB;
        });
        
        // First half of seats (columns 1-2)
        html += '<div class="seat-column">';
        for (let i = 0; i < Math.min(2, seatsInRow.length); i++) {
            const seat = seatsInRow[i];
            const seatClass = seat.is_booked ? 'booked' : 'available';
            html += `
                <div class="seat ${seatClass}" 
                     onclick="toggleSeat(${seat.id}, '${seat.seat_number}')"
                     data-seat-id="${seat.id}"
                     title="${seat.seat_number}">
                    ${seat.seat_number}
                </div>
            `;
        }
        html += '</div>';
        
        // Aisle in the middle
        html += '<div class="seat-aisle"></div>';
        
        // Second half of seats (columns 3-4)
        html += '<div class="seat-column">';
        for (let i = 2; i < seatsInRow.length; i++) {
            const seat = seatsInRow[i];
            const seatClass = seat.is_booked ? 'booked' : 'available';
            html += `
                <div class="seat ${seatClass}" 
                     onclick="toggleSeat(${seat.id}, '${seat.seat_number}')"
                     data-seat-id="${seat.id}"
                     title="${seat.seat_number}">
                    ${seat.seat_number}
                </div>
            `;
        }
        html += '</div>';
        
        html += '</div>';
    });

    container.innerHTML = html;
}

function toggleSeat(seatId, seatNumber) {
    const seatElement = document.querySelector(`[data-seat-id="${seatId}"]`);
    
    if (seatElement.classList.contains('booked')) {
        return;
    }

    if (seatElement.classList.contains('selected')) {
        seatElement.classList.remove('selected');
        selectedSeats = selectedSeats.filter(id => id !== seatId);
    } else {
        seatElement.classList.add('selected');
        selectedSeats.push(seatId);
    }

    updatePassengerForm();
}

function displaySummary(schedule, seats) {
    const container = document.getElementById('summaryInfo');
    const bookedSeats = seats.filter(s => s.is_booked).length;
    
    // Store schedule price for seat selection calculations
    schedulePrice = parseFloat(schedule.price) || 0;
    
    document.getElementById('summaryInfo').innerHTML = `
        <p><strong>Date:</strong> ${formatDateDisplay(schedule.departure_date)}</p>
        <p><strong>Time:</strong> ${formatTimeDisplay(schedule.departure_time)}</p>
        <p><strong>Base Price:</strong> ₹${schedule.price} per seat</p>
        <p><strong>Booked Seats:</strong> ${bookedSeats}</p>
        <p><strong>Selected Seats:</strong> <span id="selectedCount">0</span></p>
        <p><strong>Total Amount:</strong> ₹<span id="totalAmount">0.00</span></p>
    `;
}

function updatePassengerForm() {
    const container = document.getElementById('passengerDetails');
    let html = '';

    selectedSeats.forEach((seatId, index) => {
        html += `
            <div style="background: #f8f9fa; padding: 1rem; margin: 1rem 0; border-radius: 5px;">
                <h4>Passenger ${index + 1}</h4>
                <div class="form-group">
                    <label>Name:</label>
                    <input type="text" class="passenger-name" data-seat-id="${seatId}" required>
                </div>
                <div class="form-group">
                    <label>Email:</label>
                    <input type="email" class="passenger-email" data-seat-id="${seatId}" placeholder="example@mail.com" required>
                </div>
                <div class="form-group">
                    <label>Phone:</label>
                    <input type="tel" class="passenger-phone" data-seat-id="${seatId}" inputmode="numeric" pattern="[0-9]{10}" maxlength="10" placeholder="10-digit phone" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,10)" required>
                </div>
                <div class="form-group">
                    <label>Age:</label>
                    <input type="number" class="passenger-age" data-seat-id="${seatId}" required>
                </div>
                <div class="form-group">
                    <label>Gender:</label>
                    <select class="passenger-gender" data-seat-id="${seatId}">
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                    </select>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
    
    document.getElementById('selectedCount').textContent = selectedSeats.length;
    
    // Calculate and update total amount
    const totalAmount = selectedSeats.length * schedulePrice;
    document.getElementById('totalAmount').textContent = totalAmount.toFixed(2);
}

async function proceedToPayment() {
    if (!isAuthenticated() || getUserRole() !== 'passenger') {
        alert('Please login with a passenger account to book tickets.');
        window.location.href = '/pages/login.html';
        return;
    }

    if (selectedSeats.length === 0) {
        alert('Please select at least one seat');
        return;
    }

    // Collect passenger details
    const passengers = [];
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let validationError = '';
    document.querySelectorAll('.passenger-name').forEach(elem => {
        if (validationError) return;

        const seatId = elem.getAttribute('data-seat-id');
        const email = document.querySelector(`.passenger-email[data-seat-id="${seatId}"]`).value.trim();
        const phone = document.querySelector(`.passenger-phone[data-seat-id="${seatId}"]`).value.trim();
        const name = elem.value.trim();
        const age = document.querySelector(`.passenger-age[data-seat-id="${seatId}"]`).value;

        if (!name || !email || !phone || !age) {
            validationError = 'Please fill all passenger details.';
            return;
        }

        if (!emailRegex.test(email)) {
            validationError = 'Please enter a valid email address for all passengers.';
            return;
        }

        if (!/^\d{10}$/.test(phone)) {
            validationError = 'Phone number must be exactly 10 digits for all passengers.';
            return;
        }

        passengers.push({
            name,
            email,
            phone,
            age,
            gender: document.querySelector(`.passenger-gender[data-seat-id="${seatId}"]`).value,
            id_type: 'Passport',
            id_number: '123456'
        });
    });

    if (validationError) {
        alert(validationError);
        return;
    }

    // Create booking
    const response = await apiCall('/passenger/booking', 'POST', {
        schedule_id: scheduleId,
        selected_seats: selectedSeats,
        passenger_details: passengers
    }, true);

    if (response && response.bookingId) {
        sessionStorage.setItem('bookingId', response.bookingId);
        sessionStorage.setItem('totalAmount', response.totalAmount);
        window.location.href = '/pages/payment.html';
    } else {
        alert('Failed to create booking: ' + (response?.message || 'Unknown error'));
    }
}

// Load on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadSeatLayout);
} else {
    loadSeatLayout();
}
