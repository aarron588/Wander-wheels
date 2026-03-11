// E-Ticket Functions

function safeFormatDate(value) {
    if (typeof formatDateDisplay === 'function') {
        return formatDateDisplay(value);
    }

    if (!value) return '-';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function safeFormatTime(value) {
    if (typeof formatTimeDisplay === 'function') {
        return formatTimeDisplay(value);
    }

    if (!value) return '-';

    if (typeof value === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(value)) {
        const [hh, mm] = value.split(':');
        const h = parseInt(hh, 10);
        const hour12 = ((h + 11) % 12) + 1;
        const ampm = h >= 12 ? 'PM' : 'AM';
        return `${hour12}:${mm} ${ampm}`;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

async function generateETickets() {
    const bookingId = new URLSearchParams(window.location.search).get('booking_id');

    if (!bookingId) {
        alert('No booking found');
        return;
    }

    const response = await apiCall(`/tickets/generate/${bookingId}`, 'POST', {}, true);

    if (response && response.tickets) {
        displayETickets(response.tickets);
    } else {
        document.getElementById('ticketContainer').innerHTML = '<p>Failed to generate tickets</p>';
    }
}

function displayETickets(tickets) {
    const container = document.getElementById('ticketContainer');
    let html = '';

    tickets.forEach((ticket, index) => {
        const status = (ticket.bookingStatus || 'confirmed').toLowerCase();
        const statusStyle = status === 'cancelled' ? 'background:#FFB6C6;color:#7a1f2d;' : 'background:#90EE90;color:#1c5f1c;';

        html += `
            <div class="eticket">
                <div class="ticket-header">
                    <h2>🚌 WANDER WHEELS</h2>
                    <p>E-Ticket</p>
                </div>
                
                <div class="ticket-info">
                    <div>
                        <strong>Ticket Number:</strong><br>
                        ${ticket.ticketNumber}
                    </div>
                    <div>
                        <strong>Passenger:</strong><br>
                        ${ticket.passengerName}
                    </div>
                </div>

                <div class="ticket-info">
                    <div>
                        <strong>From:</strong><br>
                        ${ticket.source}
                    </div>
                    <div>
                        <strong>To:</strong><br>
                        ${ticket.destination}
                    </div>
                </div>

                <div class="ticket-info">
                    <div>
                        <strong>Date:</strong><br>
                        ${safeFormatDate(ticket.departureDate)}
                    </div>
                    <div>
                        <strong>Time:</strong><br>
                        ${safeFormatTime(ticket.departureTime)}
                    </div>
                </div>

                <div class="ticket-info">
                    <div>
                        <strong>Bus:</strong><br>
                        ${ticket.busName}
                    </div>
                    <div>
                        <strong>Seat:</strong><br>
                        ${ticket.seatNumber}
                    </div>
                </div>

                <div style="margin-top: 0.75rem;">
                    <strong>Status:</strong>
                    <span style="${statusStyle} padding: 3px 10px; border-radius: 999px; text-transform: capitalize; margin-left: 6px;">${status}</span>
                </div>

                <div style="text-align: center; margin-top: 1rem; padding-top: 1rem; border-top: 2px dashed #FF6B6B;">
                    <p style="font-size: 0.8rem; color: #666;">Please carry this ticket during your journey</p>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function downloadTicket() {
    window.print();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', generateETickets);
} else {
    generateETickets();
}
