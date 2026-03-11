// Payment Functions

function isValidUpiId(value) {
    const upi = String(value || '').trim();
    // Basic UPI format: username@handle (2-256 before @, 2-64 after @)
    return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(upi);
}

function updatePaymentFields() {
    const method = document.getElementById('paymentMethod').value;
    const paymentRefLabel = document.getElementById('paymentRefLabel');
    const paymentRefInput = document.getElementById('cardNumber');
    const cardExtraDetails = document.querySelector('#cardDetails .form-row');

    if (method === 'upi') {
        paymentRefLabel.textContent = 'UPI ID:';
        paymentRefInput.placeholder = 'name@bank';
        paymentRefInput.maxLength = 320;
        paymentRefInput.removeAttribute('inputmode');
        cardExtraDetails.style.display = 'none';
    } else {
        paymentRefLabel.textContent = 'Card Number:';
        paymentRefInput.placeholder = '1234 5678 9012 3456';
        paymentRefInput.maxLength = 19;
        paymentRefInput.setAttribute('inputmode', 'numeric');
        cardExtraDetails.style.display = 'flex';
    }
}

async function processPayment(event) {
    event.preventDefault();

    const paymentMethod = document.getElementById('paymentMethod').value;
    const paymentReference = document.getElementById('cardNumber')?.value || '';
    const bookingId = sessionStorage.getItem('bookingId');

    if (!paymentReference.trim()) {
        alert(paymentMethod === 'upi' ? 'Please enter your UPI ID.' : 'Please enter your card number.');
        return;
    }

    if (paymentMethod === 'upi' && !isValidUpiId(paymentReference)) {
        alert('Please enter a valid UPI ID (example: name@bank).');
        return;
    }

    if (!bookingId) {
        alert('No booking found. Please start from search.');
        window.location.href = '/pages/search.html';
        return;
    }

    const response = await apiCall('/passenger/payment', 'POST', {
        booking_id: bookingId,
        payment_method: paymentMethod,
        card_number: paymentMethod === 'upi' ? null : paymentReference,
        upi_id: paymentMethod === 'upi' ? paymentReference : null
    }, true);

    if (response && response.transactionId) {
        alert('Payment successful!');
        window.location.href = `/pages/eticket.html?booking_id=${bookingId}`;
    } else {
        alert('Payment failed: ' + (response?.message || 'Unknown error'));
    }
}

// Load booking summary
function loadBookingInfo() {
    const bookingId = sessionStorage.getItem('bookingId');
    const totalAmount = sessionStorage.getItem('totalAmount');

    if (bookingId && totalAmount) {
        document.getElementById('bookingInfo').innerHTML = `
            <p><strong>Booking ID:</strong> ${bookingId}</p>
            <p><strong>Total Amount:</strong> ₹${totalAmount}</p>
        `;
        
        document.getElementById('totalAmount').textContent = totalAmount;
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        loadBookingInfo();
        updatePaymentFields();
    });
} else {
    loadBookingInfo();
    updatePaymentFields();
}
