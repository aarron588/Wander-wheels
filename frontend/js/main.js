// Main page functions

function searchBuses() {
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

    // Check if user is authenticated
    if (isAuthenticated()) {
        // Store search params and redirect to search page
        sessionStorage.setItem('searchSource', source);
        sessionStorage.setItem('searchDestination', destination);
        sessionStorage.setItem('searchDate', travelDate);
        window.location.href = '/pages/search.html';
    } else {
        // Redirect to login
        window.location.href = '/pages/login.html';
    }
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
