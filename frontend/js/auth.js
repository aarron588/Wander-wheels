// Authentication Functions

// Toggle visibility of bus owner fields
function toggleBusOwnerFields() {
    const role = document.getElementById('role').value;
    const busOwnerFields = document.getElementById('busOwnerFields');
    const ownerRequiredFieldIds = [
        'companyName',
        'registrationNumber',
        'licenseNumber',
        'companyContact',
        'officeAddress'
    ];
    
    if (role === 'bus_owner') {
        busOwnerFields.style.display = 'block';
        ownerRequiredFieldIds.forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.required = true;
        });
    } else {
        busOwnerFields.style.display = 'none';
        ownerRequiredFieldIds.forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.required = false;
        });
    }
}

document.addEventListener('DOMContentLoaded', function() {
    toggleBusOwnerFields();

    ['phone', 'companyContact'].forEach((fieldId) => {
        const input = document.getElementById(fieldId);
        if (!input) return;

        input.addEventListener('input', () => {
            input.value = input.value.replace(/\D/g, '').slice(0, 10);
        });
    });
});

async function handleRegister(event) {
    event.preventDefault();

    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const phone = document.getElementById('phone').value;
    const role = document.getElementById('role').value;

    // Validate password length
    if (password.length < 8) {
        alert('Password must be at least 8 characters long');
        return;
    }

    // Validate password match
    if (password !== confirmPassword) {
        alert('Passwords do not match');
        return;
    }

    // Validate phone (10 digits)
    if (phone && !/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
        alert('Please enter a valid 10-digit phone number');
        return;
    }

    const registrationData = {
        name,
        email,
        password,
        phone,
        role
    };

    // Add bus owner fields if role is bus_owner
    if (role === 'bus_owner') {
        registrationData.company_name = document.getElementById('companyName').value.trim();
        registrationData.registration_number = document.getElementById('registrationNumber').value.trim();
        registrationData.license_number = document.getElementById('licenseNumber').value.trim();
        registrationData.company_contact = document.getElementById('companyContact').value.trim();
        registrationData.office_address = document.getElementById('officeAddress').value.trim();
        registrationData.contact_person = document.getElementById('contactPerson').value.trim() || null;
        registrationData.pan_number = document.getElementById('panNumber').value.trim() || null;
        registrationData.bank_account = document.getElementById('bankAccount').value.trim() || null;
        registrationData.ifsc_code = document.getElementById('ifscCode').value.trim() || null;

        // Validate required bus owner fields
        if (!registrationData.company_name || !registrationData.registration_number || 
            !registrationData.license_number || 
            !registrationData.company_contact || !registrationData.office_address) {
            alert('Please fill all required business details fields marked with *');
            return;
        }

        // Validate company contact (10 digits)
        if (!/^\d{10}$/.test(registrationData.company_contact.replace(/\D/g, ''))) {
            alert('Please enter a valid 10-digit company contact number');
            return;
        }
    }

    const response = await apiCall('/auth/register', 'POST', registrationData, false);

    if (response && response.token) {
        setToken(response.token);
        if (role === 'bus_owner') {
            alert('Bus owner registration submitted successfully!\n\nYour account is pending admin approval. You will be able to log in once an admin approves your account.');
        } else {
            alert('Registration successful!');
        }
        redirectBasedOnRole();
    } else if (response && response.pendingApproval) {
        alert('Registration submitted successfully!\n\nYour bus owner account is pending admin approval. You will be able to log in once an admin approves your account.');
        window.location.href = '/pages/login.html';
    } else {
        alert('Registration failed: ' + (response?.message || 'Unknown error'));
    }
}

async function handleLogin(event) {
    event.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const response = await apiCall('/auth/login', 'POST', {
        email,
        password
    }, false);

    if (response && response.token) {
        setToken(response.token);
        alert('Login successful!');
        redirectBasedOnRole();
    } else {
        alert('Login failed: ' + (response?.message || 'Invalid credentials'));
    }
}

async function handleLogout() {
    logout();
}
