// API Configuration
const API_URL = 'http://localhost:5000/api';

// Shared date/time formatters for consistent UI rendering.
function formatDateDisplay(value) {
    if (!value) return '-';

    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [y, m, d] = value.split('-').map(Number);
        const localDate = new Date(y, m - 1, d);
        return localDate.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;

    return parsed.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function formatTimeDisplay(value) {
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

function formatDateTimeDisplay(value) {
    if (!value) return '-';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return `${formatDateDisplay(parsed)} ${formatTimeDisplay(parsed)}`;
}

// Helper function to get token from localStorage
function getToken() {
    return sessionStorage.getItem('token') || localStorage.getItem('token');
}

// Helper function to set token
function setToken(token) {
    sessionStorage.setItem('token', token);
    // Clean up old global token to prevent cross-tab role conflicts.
    localStorage.removeItem('token');
}

// Helper function to remove token
function removeToken() {
    sessionStorage.removeItem('token');
    localStorage.removeItem('token');
}

// Helper function for API calls
async function apiCall(endpoint, method = 'GET', data = null, requiresAuth = true) {
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (requiresAuth) {
        const token = getToken();
        if (!token) {
            window.location.href = '/pages/login.html';
            return null;
        }
        options.headers['Authorization'] = `Bearer ${token}`;
    }

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        if (response.status === 401) {
            removeToken();
            window.location.href = '/pages/login.html';
            return null;
        }
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

// Logout function
function logout() {
    removeToken();
    window.location.href = '/pages/index.html';
}

// Check if user is authenticated
function isAuthenticated() {
    return !!getToken();
}

// Get current user role from token
function getUserRole() {
    const token = getToken();
    if (!token) return null;
    
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role;
}

// Redirect based on user role
function redirectBasedOnRole() {
    const role = getUserRole();
    
    if (role === 'admin') {
        window.location.href = '/pages/admin-dashboard.html';
    } else if (role === 'bus_owner') {
        window.location.href = '/pages/owner-dashboard.html';
    } else if (role === 'passenger') {
        window.location.href = '/pages/dashboard.html';
    }
}
