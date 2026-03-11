# Wander Wheels Bus Booking System

A comprehensive web-based bus booking application with admin, bus owner, and passenger modules.

## Features

### Passenger Module
- User registration and login
- Search buses by source, destination, and date
- View bus details and seat availability
- Select seats using interactive seat layout
- Enter passenger details
- Mock payment processing
- E-ticket generation and download
- Booking history
- Live bus tracking
- Real-time GPS updates and ETA

### Bus Owner Module
- Bus owner registration and approval
- Add and manage buses
- Create and manage schedules
- View passenger bookings
- Track revenue and earnings
- Update bus location in real-time
- Mark buses as delayed

### Admin Module
- Manage user accounts
- Approve bus owner registrations
- Add, update, or delete routes
- Manage bus details
- Monitor all bookings
- Generate system reports
- View system statistics

### Bus Tracking Module
- Display real-time bus location on map
- Show estimated arrival time (ETA)
- Live GPS updates
- Route progress visualization
- Delay notifications

## Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript (ES6+)

### Backend
- Node.js
- Express.js
- MySQL (XAMPP)
- JWT Authentication
- bcryptjs for password hashing

### Database
- MySQL with 13 tables for complete data management

## Folder Structure

```
wander-wheels/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── adminController.js
│   │   ├── busOwnerController.js
│   │   ├── passengerController.js
│   │   ├── trackingController.js
│   │   └── ticketController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── passwordUtils.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── adminRoutes.js
│   │   ├── busOwnerRoutes.js
│   │   ├── passengerRoutes.js
│   │   ├── trackingRoutes.js
│   │   └── ticketRoutes.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── pages/
│   │   ├── index.html
│   │   ├── login.html
│   │   ├── register.html
│   │   ├── search.html
│   │   ├── seats.html
│   │   ├── payment.html
│   │   ├── eticket.html
│   │   ├── tracking.html
│   │   ├── dashboard.html
│   │   ├── mybookings.html
│   │   ├── admin-dashboard.html
│   │   ├── owner-dashboard.html
│   │   └── profile.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── passenger.js
│   │   ├── seating.js
│   │   ├── payment.js
│   │   ├── ticket.js
│   │   ├── tracking.js
│   │   ├── dashboard.js
│   │   ├── mybookings.js
│   │   ├── admin.js
│   │   ├── owner.js
│   │   ├── profile.js
│   │   └── main.js
│   └── assets/
└── database/
    └── schema.sql

```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MySQL (XAMPP recommended)
- npm (comes with Node.js)

### Backend Setup

1. **Navigate to backend folder:**
   ```bash
   cd wander-wheels/backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create .env file:**
   ```bash
   cp .env.example .env
   ```

4. **Configure .env file** with your database credentials:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=wander_wheels
   JWT_SECRET=your_jwt_secret_key
   PORT=5000
   ```

5. **Start XAMPP** and create MySQL database:
   - Open phpMyAdmin (usually at: http://localhost/phpmyadmin)
   - Create a new database named `wander_wheels`
   - Import `database/schema.sql`

6. **Start the backend server:**
   ```bash
   npm start
   # or for development with auto-reload:
   npm run dev
   ```

The server will run at: `http://localhost:5000`

### Frontend Setup

1. **Open the frontend:**
   - Simply open `wander-wheels/frontend/pages/index.html` in your browser
   - Or use a local server (recommended for CORS):
     ```bash
     python -m http.server 8000
     # or with Node.js:
     npx serve frontend
     ```

2. **Access the application:**
   - http://localhost:8000 (if using Python server)
   - http://localhost:3000 (if using serve)

## Default Test Credentials

### Admin
- Email: admin@wanderwheels.com
- Password: admin123
- Role: admin

### Bus Owner
- Email: owner@wanderwheels.com
- Password: owner123
- Role: bus_owner

### Passenger
- Email: passenger@wanderwheels.com
- Password: passenger123
- Role: passenger

*Note: These credentials need to be manually inserted into the database or created via the registration page.*

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Admin
- `GET /api/admin/users` - Get all users
- `GET /api/admin/buses` - Get all buses
- `GET /api/admin/routes` - Get all routes
- `POST /api/admin/routes` - Add new route
- `GET /api/admin/bookings` - Get all bookings
- `GET /api/admin/pending-bus-owners` - Get pending approvals
- `PUT /api/admin/approve-bus-owner/:id` - Approve bus owner
- `GET /api/admin/report` - Get system report

### Bus Owner
- `POST /api/bus-owner/register` - Register as bus owner
- `POST /api/bus-owner/bus` - Add new bus
- `GET /api/bus-owner/buses` - Get my buses
- `POST /api/bus-owner/schedule` - Add schedule
- `GET /api/bus-owner/schedules` - Get my schedules
- `GET /api/bus-owner/bookings` - Get my bookings

### Passenger
- `GET /api/passenger/search` - Search buses
- `GET /api/passenger/seats/:scheduleId` - Get seat layout
- `POST /api/passenger/booking` - Create booking
- `POST /api/passenger/payment` - Process payment
- `GET /api/passenger/bookings` - Get my bookings

### Tracking
- `GET /api/tracking/:scheduleId` - Get bus tracking info
- `PUT /api/tracking/update-location` - Update bus location
- `PUT /api/tracking/delay` - Mark bus as delayed

### Tickets
- `POST /api/tickets/generate/:booking_id` - Generate e-ticket
- `GET /api/tickets/:ticketId` - Get e-ticket

## Database Schema

The system includes 13 main tables:
- **users** - User accounts (admin, bus owner, passenger)
- **bus_owners** - Bus owner company details
- **routes** - Bus routes
- **buses** - Bus information
- **schedules** - Bus schedules and trips
- **seats** - Individual seat bookings
- **bookings** - Passenger bookings
- **passengers** - Passenger details for each booking
- **etickets** - E-ticket information
- **bus_tracking** - Real-time bus location
- **reviews** - Reviews and ratings
- **support_tickets** - Customer support tickets
- **system_logs** - System activity logs

## Usage

### For Passengers
1. Register as a passenger
2. Login to your account
3. Search for buses by source, destination, and date
4. Select seats from the seat layout
5. Enter passenger details
6. Process mock payment
7. Download/view e-tickets
8. Track bus location in real-time

### For Bus Owners
1. Register as a bus owner
2. Wait for admin approval
3. Add buses to your fleet
4. Create schedules for your buses
5. View and manage passenger bookings
6. Update bus locations for tracking
7. View revenue and earnings

### For Admins
1. Login with admin credentials
2. Approve pending bus owner registrations
3. Manage routes and buses
4. Monitor all bookings
5. View system reports and statistics

## Features Implemented

✅ User Authentication & Authorization
✅ Role-based Access Control (Admin, Bus Owner, Passenger)
✅ Bus Search Functionality
✅ Seat Selection & Booking
✅ Mock Payment Processing
✅ E-Ticket Generation
✅ Booking History
✅ Live Bus Tracking
✅ Admin Dashboard
✅ Bus Owner Dashboard
✅ Passenger Dashboard
✅ Route Management
✅ Schedule Management
✅ System Reports

## Future Enhancements

- Integration with real payment gateways (Stripe, PayPal)
- Google Maps API integration for real-time tracking
- Email notifications for bookings and updates
- Cancel/Refund functionality
- Advanced filtering and sorting
- Mobile app (React Native/Flutter)
- Real-time notifications using WebSockets
- Rating and review system
- Discount codes and promotions
- Multi-language support

## Troubleshooting

### Database Connection Issues
- Ensure MySQL is running
- Check database credentials in .env file
- Verify database name exists

### Port Already in Use
- Change PORT in .env file (default: 5000)
- Or kill process using the port:
  ```bash
  # Windows
  netstat -ano | findstr :5000
  taskkill /PID <PID> /F
  ```

### CORS Issues
- Ensure backend is running at http://localhost:5000
- Check frontend is accessing correct API URL

### Module Not Found
- Run `npm install` in backend folder
- Delete node_modules and package-lock.json, then reinstall

## Support

For issues or questions, please create an issue in the repository or contact the development team.

## License

This project is open source and available under the MIT License.

## Author

Wander Wheels Development Team

---

Happy Booking! 🚌✨
