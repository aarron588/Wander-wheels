# Wander Wheels - Quick Start Guide

## Step 1: Database Setup

### Using XAMPP:
1. Open XAMPP Control Panel
2. Click "Start" for Apache and MySQL
3. Click "Admin" button next to MySQL to open phpMyAdmin
4. Click on "New" or "Databases" tab
5. Create a database named: `wander_wheels`
6. Select the database
7. Go to "Import" tab
8. Choose `database/schema.sql` from the project
9. Click "Go" to import the schema

## Step 2: Backend Installation & Running

1. **Open Command Prompt/Powershell in backend folder:**
   ```bash
   cd d:\project\wander-wheels\backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create .env file (copy from .env.example):**
   - Copy `.env.example` to `.env`
   - Update database credentials if needed

4. **Start the server:**
   ```bash
   npm start
   ```
   
   You should see: `Wander Wheels Backend Server running on port 5000`

## Step 3: Frontend Setup

### Option A: Using Python HTTP Server
1. Open Command Prompt/Powershell
2. Navigate to project root:
   ```bash
   cd d:\project\wander-wheels
   ```
3. Start server:
   ```bash
   python -m http.server 8000
   ```
4. Open browser: `http://localhost:8000/frontend/pages/index.html`

### Option B: Direct File Open
1. Navigate to: `d:\project\wander-wheels\frontend\pages`
2. Right-click `index.html`
3. Select "Open with" > Your browser

## Step 4: Test the Application

### Create Test Users (First Time Setup):

1. **Create a Passenger:**
   - Go to Register page
   - Fill details:
     - Name: John Passenger
     - Email: john@example.com
     - Password: test123
     - Phone: 9876543210
     - Role: Passenger
   - Click Register

2. **Create a Bus Owner:**
   - Go to Register page
   - Fill details:
     - Name: Bus Owner
     - Email: owner@example.com
     - Password: test123
     - Role: Bus Owner
   - Click Register
   - Wait for admin approval (need to implement approval in database)

3. **Create an Admin (Direct Database Insert):**
   - Open phpMyAdmin
   - Go to `users` table
   - Click Insert
   - Fill: name, email, password (hash using bcryptjs), role='admin'

### Add Test Data (Optional):

To populate with sample buses and routes, you can add them via:
1. Admin Dashboard > Routes > Add New Route
2. Bus Owner Dashboard > Add Bus
3. Bus Owner Dashboard > Add Schedule

## Basic Workflow

### For Passengers:
1. Register/Login
2. Go to Dashboard
3. Search for buses (provide source, destination, date)
4. Select seats
5. Fill passenger details
6. Complete payment (mock)
7. Download e-ticket
8. Track bus

### For Bus Owners:
1. Register
2. Login
3. Add buses
4. Add schedules
5. View bookings
6. Update bus location (for tracking)

### For Admin:
1. Approve pending bus owners
2. Add routes
3. View reports
4. Manage users/buses/bookings

## Common Issues & Solutions

### Issue: "Cannot POST /api/auth/register"
**Solution:** Make sure backend server is running on port 5000

### Issue: "Error connecting to database"
**Solution:** 
- Check MySQL is running in XAMPP
- Verify database credentials in .env file
- Ensure database `wander_wheels` exists

### Issue: "Module not found"
**Solution:**
```bash
cd backend
npm install
```

### Issue: Port 5000 already in use
**Solution:** Change port in .env file:
```
PORT=3000
```
Then start server and update API_URL in frontend/js/api.js

## File Locations

- Backend Server: `d:\project\wander-wheels\backend\server.js`
- Frontend Home: `d:\project\wander-wheels\frontend\pages\index.html`
- Database Schema: `d:\project\wander-wheels\database\schema.sql`
- Configuration: `d:\project\wander-wheels\backend\.env`

## Useful Links

- Frontend Home: http://localhost:8000/frontend/pages/index.html
- Backend API: http://localhost:5000/api/health
- phpMyAdmin: http://localhost/phpmyadmin

## Development Tips

1. **Enable Debug Mode:** Open browser Console (F12) to see API responses
2. **Check Network:** Go to Network tab in DevTools to monitor API calls
3. **Database Queries:** Use phpMyAdmin to verify data
4. **JWT Tokens:** Check localStorage to see stored token

## Next Steps

1. Set up payment gateway integration
2. Add Google Maps for tracking
3. Implement email notifications
4. Add more validation rules
5. Optimize database performance
6. Deploy application

---

For detailed documentation, see README.md
