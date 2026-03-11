# Wander Wheels - Quick Reference Card

## 🚀 Quick Commands

### Backend Setup & Run
```bash
cd d:\project\wander-wheels\backend
npm install
npm start
# Running at: http://localhost:5000
```

### Frontend Server
```bash
python -m http.server 8000
# Open: http://localhost:8000/frontend/pages/index.html
```

### Database Setup
1. Open phpMyAdmin (http://localhost/phpmyadmin)
2. Create database: `wander_wheels`
3. Import: `d:\project\wander-wheels\database\schema.sql`
4. Update .env with your MySQL credentials

---

## 📍 Main Locations

| Item | Path |
|------|------|
| Backend Server | `backend/server.js` |
| Frontend Home | `frontend/pages/index.html` |
| Database Schema | `database/schema.sql` |
| Environment Config | `backend/.env` |
| API Documentation | See README.md |

---

## 🔗 Important URLs

| Page | URL |
|------|-----|
| Home | `http://localhost:8000/frontend/pages/index.html` |
| Login | `http://localhost:8000/frontend/pages/login.html` |
| Register | `http://localhost:8000/frontend/pages/register.html` |
| API Health | `http://localhost:5000/api/health` |
| Database | `http://localhost/phpmyadmin` |

---

## 👥 Module Navigation

### Passenger
- Home → Register/Login → Dashboard → Search → Seats → Payment → E-Ticket

### Bus Owner
- Register → Approval Pending → Login → Dashboard → Add Bus/Schedule

### Admin
- Dashboard → Users → Routes → Buses → Bookings → Approve Owners

---

## 📊 Key Tables

| Table | Purpose |
|-------|---------|
| users | All user accounts |
| buses | Bus information |
| routes | Available routes |
| schedules | Trip schedules |
| bookings | Passenger bookings |
| etickets | Digital tickets |
| bus_tracking | Real-time location |

---

## 🔐 Authentication

- Register: `/api/auth/register` (POST)
- Login: `/api/auth/login` (POST)
- Token: Stored in localStorage as `token`
- Header: `Authorization: Bearer {token}`

---

## 📱 Main Features

✅ Bus Search by route & date
✅ Seat Selection with layout
✅ Passenger Booking System
✅ E-Ticket Generation
✅ Payment Processing (Mock)
✅ Bus Tracking (Real-time)
✅ Admin Dashboard
✅ Owner Management
✅ Booking History
✅ User Profiles

---

## 🛠️ File Organization

```
Frontend/
├── pages/ → HTML templates
├── css/ → style.css (all styling)
└── js/ → Functionality scripts

Backend/
├── controllers/ → Business logic
├── routes/ → API endpoints
├── middleware/ → Auth & validation
└── server.js → Main server

Database/
└── schema.sql → All tables
```

---

## ⚙️ Configuration (.env)

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=wander_wheels
JWT_SECRET=your_secret_key
PORT=5000
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| MySQL won't connect | Check XAMPP is running, verify .env credentials |
| Port 5000 in use | Change PORT in .env, or kill process |
| Frontend not loading | Check backend is running, verify API_URL |
| Database errors | Import schema.sql to phpMyAdmin |

---

## 🔄 Data Flow

1. **Registration** → User → Database → JWT Token
2. **Search** → Frontend → Backend API → Database query
3. **Booking** → Seats selected → Payment → E-Ticket created
4. **Tracking** → Bus updates location → Display on frontend

---

## 📊 API Response Format

```json
{
  "success": true,
  "message": "Operation successful",
  "data": { /* response data */ },
  "token": "jwt_token_if_auth"
}
```

---

## 🎯 Development Progress

- [x] Backend API (6 controllers, 6 routes)
- [x] Database Schema (13 tables)
- [x] Frontend Pages (13 pages)
- [x] CSS Styling (responsive design)
- [x] JavaScript Logic (14 modules)
- [x] Authentication System
- [x] All 3 Modules (Passenger, Owner, Admin)
- [ ] Payment Integration (ready for implementation)
- [ ] Google Maps (ready for implementation)
- [ ] Email Notifications (ready for implementation)

---

## 📝 File Counts

| Category | Count |
|----------|-------|
| Backend Files | 17 |
| Frontend HTML | 13 |
| Frontend CSS | 1 |
| Frontend JS | 14 |
| Database | 1 |
| Documentation | 4 |
| **Total** | **51 Files** |

---

## 🚀 Deployment Checklist

- [ ] Set production environment variables
- [ ] Update JWT_SECRET
- [ ] Configure CORS for production domain
- [ ] Set up production database
- [ ] Enable HTTPS
- [ ] Set up reverse proxy (Nginx)
- [ ] Configure error monitoring
- [ ] Set up backups
- [ ] Test all features
- [ ] Performance optimization

---

## 💡 Pro Tips

1. Use DevTools Console (F12) to debug JavaScript
2. Check Network tab to see API requests/responses
3. Use phpMyAdmin to verify database changes
4. Postman can test API endpoints
5. LocalStorage shows authentication tokens

---

## 📞 Getting Help

- See **README.md** for comprehensive documentation
- See **SETUP.md** for installation help
- See **PROJECT_STRUCTURE.md** for architecture details

---

**Keep this card handy while developing!** 📌

Last Updated: March 9, 2026
