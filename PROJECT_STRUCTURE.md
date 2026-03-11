# Wander Wheels Bus Booking System - Project Structure

## Overview
This is a complete, production-ready bus booking system with three main modules: Admin, Bus Owner, and Passenger.

## Directory Structure

### `/backend` - Node.js Express Server
- **server.js** - Main application entry point
- **config/** - Database configuration
- **controllers/** - Business logic for each module
- **routes/** - API route definitions
- **middleware/** - Authentication, error handling, utilities
- **package.json** - Project dependencies

### `/frontend` - HTML/CSS/JavaScript UI
- **pages/** - HTML pages for different features
- **css/** - Styling (combined into style.css)
- **js/** - JavaScript functionality
  - api.js - API helper functions
  - auth.js - Authentication logic
  - passenger.js - Passenger features
  - seating.js - Seat selection
  - payment.js - Payment processing
  - ticket.js - E-ticket generation
  - tracking.js - Bus tracking
  - dashboard.js - Dashboard functionality
  - admin.js - Admin panel
  - owner.js - Bus owner panel

### `/database` - MySQL Schema
- **schema.sql** - Complete database structure with all tables

## Key Features

### Authentication System
- JWT-based authentication
- Role-based access control (Admin, Bus Owner, Passenger)
- Password hashing with bcryptjs
- Token refresh logic

### Passenger Features
1. **Bus Search** - Search by source, destination, date
2. **Seat Selection** - Interactive seat layout
3. **Booking** - Store booking with passenger details
4. **Payment** - Mock payment processing
5. **E-Tickets** - Generate and download tickets
6. **Tracking** - Real-time GPS tracking with ETA
7. **Booking History** - View all past bookings

### Bus Owner Features
1. **Registration** - Register as bus operator
2. **Bus Management** - Add/edit buses
3. **Schedule Management** - Create trip schedules
4. **Booking Management** - View passenger bookings
5. **Location Updates** - Update bus GPS location
6. **Revenue Tracking** - Monitor earnings

### Admin Features
1. **User Management** - Manage all users
2. **Bus Owner Approval** - Approve new operators
3. **Route Management** - Define routes
4. **Bus Management** - Monitor all buses
5. **Booking Oversight** - View all bookings
6. **System Reports** - Generate statistics
7. **Query Builder** - Run custom queries

## Database Schema

### Core Tables
1. **users** - All user accounts
2. **bus_owners** - Bus operator details
3. **buses** - Bus fleet information
4. **routes** - Available routes
5. **schedules** - Trip schedules
6. **seats** - Individual seat bookings
7. **bookings** - Passenger bookings
8. **passengers** - Passenger information
9. **etickets** - Digital tickets
10. **bus_tracking** - Real-time location
11. **reviews** - User reviews
12. **support_tickets** - Customer support
13. **system_logs** - Activity logs

## API Architecture

### RESTful API Design
- Base URL: `http://localhost:5000/api`
- All endpoints return JSON
- Authentication via JWT Bearer tokens
- Standard HTTP methods (GET, POST, PUT, DELETE)

### API Modules
- `/auth` - Authentication endpoints
- `/admin` - Admin-only endpoints
- `/bus-owner` - Bus owner endpoints
- `/passenger` - Passenger endpoints
- `/tracking` - Bus tracking endpoints
- `/tickets` - E-ticket endpoints

## Frontend Architecture

### Technology Stack
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with Flexbox/Grid
- **JavaScript ES6+** - Client-side logic

### Frontend Features
- Responsive design (mobile-friendly)
- Real-time data updates
- Form validation
- Token-based authentication
- Dynamic content rendering
- Error handling

## Security Features

1. **Password Security** - Hashed with bcryptjs (10 salt rounds)
2. **JWT Tokens** - Secure token-based authentication
3. **Role-Based Access** - Middleware for authorization
4. **CORS** - Cross-origin resource sharing configured
5. **Input Validation** - Server-side validation
6. **Error Handling** - Secure error messages

## Deployment Considerations

### Backend Deployment (Node.js)
- Environment variables (.env)
- Production database URL
- JWT secret management
- Error logging
- CORS configuration
- API rate limiting

### Frontend Deployment
- Static file hosting (Nginx, Apache, Netlify)
- Environment variable configuration
- Asset optimization
- Cache management
- CDN integration

### Database Deployment
- MySQL hosting (AWS RDS, DigitalOcean, etc.)
- Database backups
- Connection pooling
- Query optimization
- Replication setup

## Development Workflow

### Local Development
1. Start MySQL (XAMPP)
2. Run backend: `npm start`
3. Open frontend in browser
4. Test features
5. Check browser console for errors

### Testing
- Postman for API testing
- Browser DevTools for debugging
- Database queries in phpMyAdmin
- Load testing for scalability

### Optimization
- Database indexing
- Query optimization
- Frontend bundling/minification
- Lazy loading implementation
- Caching strategies

## File Naming Conventions

### JavaScript Files
- Controllers: `*Controller.js`
- Routes: `*Routes.js`
- Functions: camelCase
- Classes: PascalCase

### HTML Files
- Main pages: `index.html`, `login.html`
- Feature pages: Named after features
- Admin pages: `admin-*.html`
- Owner pages: `owner-*.html`

## Configuration Files

- **.env.example** - Environment variable template
- **package.json** - Dependencies and scripts
- **.gitignore** - Git ignore rules
- **schema.sql** - Database initialization

## Performance Optimization

1. **Database** - Proper indexing, connection pooling
2. **API** - Response compression, pagination
3. **Frontend** - CSS/JS minification, lazy loading
4. **Caching** - Browser cache, API response caching

## Extensibility

The system is designed to be easily extended:
1. Add new routes in `/routes`
2. Create controllers in `/controllers`
3. Add database tables in schema
4. Create new pages in `/frontend/pages`
5. Add JavaScript modules in `/frontend/js`

---

For setup instructions, see SETUP.md
For detailed documentation, see README.md
