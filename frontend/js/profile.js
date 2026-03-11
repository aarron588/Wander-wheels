// Profile Functions

async function loadProfile() {
    if (!isAuthenticated()) {
        window.location.href = '/pages/login.html';
        return;
    }

    const response = await apiCall('/auth/profile', 'GET', null, true);
    
    if (response && response.user) {
        document.getElementById('name').value = response.user.name;
        document.getElementById('email').value = response.user.email;
        document.getElementById('phone').value = response.user.phone || '';
        document.getElementById('address').value = response.user.address || '';
    }
}

async function updateProfile(event) {
    event.preventDefault();

    const name = document.getElementById('name').value;
    const phone = document.getElementById('phone').value;
    const address = document.getElementById('address').value;

    const response = await apiCall('/auth/profile', 'PUT', {
        name,
        phone,
        address,
        avatar_url: ''
    }, true);

    if (response && response.message) {
        alert('Profile updated successfully!');
    } else {
        alert('Failed to update profile');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadProfile);
} else {
    loadProfile();
}
