# Bus Registration System - Complete Security & Safety Implementation

## Overview
This comprehensive bus registration system requires bus owners to provide detailed security, safety, and operational information when adding new buses to the Wander Wheels platform.

## Database Schema Changes

### 1. **Buses Table - New Security Fields**
```sql
-- New columns added to buses table:
- number_plate VARCHAR(50)              -- Bus registration/number plate
- rto_approval VARCHAR(100)             -- RTO approval certificate number
- fitness_expiry_date DATE              -- Bus fitness certificate expiry date
- fitness_details JSON                  -- Detailed fitness/safety information
- bus_images JSON                       -- Multiple bus image URLs and metadata
```

### 2. **Bus Owners Table - New Business Fields**
```sql
-- New columns added to bus_owners table:
- gst_number VARCHAR(20)                -- GST registration number (15 chars)
- company_contact VARCHAR(20)           -- Company contact number
- company_logo VARCHAR(255)             -- Company logo image URL
- business_registration_details JSON    -- PAN, bank details, IFSC, dates
```

## Feature Implementation

### A. Bus Owner Registration (Enhanced)
**Location**: `frontend/pages/register.html` & `frontend/js/auth.js`

**New Fields Required**:
- Company Name* (required)
- Business Registration Number* (required)
- License Number* (required)
- GST Number* (required, 15-character format)
- Company Contact Number* (required, 10 digits)
- Office Address* (required, complete address)
- Contact Person (optional)
- PAN Number (optional, 10 characters)
- Bank Account (optional)
- IFSC Code (optional, 11 characters)
- Company Logo (optional, image upload)

**Validation**:
- GST: `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`
- Company Contact: 10 digits only
- Required field enforcement

**Backend Controller**: `backend/controllers/busOwnerController.js` - `registerAsBusOwner()`

### B. Bus Addition Form (Comprehensive)
**Location**: `frontend/pages/owner-dashboard.html` & `frontend/js/owner.js`

#### Section 1: Basic Bus Information
- Bus Name* (required)
- Registration Number* (required)
- Bus Type* (AC, Non-AC, Sleeper)
- Total Seats* (1-80, required)
- Manufacturer (optional)
- Model Year (optional)

#### Section 2: Amenities (Select Available)
- ☑ WiFi
- ☑ Charging Port
- ☑ Blanket
- ☑ Water Bottle

Stored as JSON:
```json
{
  "wifi": true,
  "charging_port": true,
  "blanket": false,
  "water_bottle": true
}
```

#### Section 3: Safety & Fitness Details
- Number Plate Information* (required)
- RTO Approval Certificate Number (optional)
- Fitness Certificate Number (optional)
- Fitness Certificate Expiry Date (optional)
- Additional Fitness Details (optional, text area for notes)

Stored as JSON:
```json
{
  "certificate_number": "FC-2023-001",
  "expiry_date": "2025-06-30",
  "additional_details": "Regular maintenance, all safety equipment installed..."
}
```

#### Section 4: Bus Images
- Multiple image upload (up to 10 images)
- Supported formats: JPG, PNG, WebP
- Max 5MB per image
- Preview display before upload
- Images stored with metadata:
```json
[
  {
    "filename": "bus-1234567890.jpg",
    "url": "/api/uploads/bus_images/bus-1234567890.jpg",
    "uploaded_at": "2024-03-10T10:30:00Z"
  }
]
```

**Backend Controller**: `backend/controllers/busOwnerController.js` - `addBus()`

## File Upload Handling

### Middleware Configuration
**File**: `backend/middleware/fileUpload.js`

#### Upload Types:
1. **Bus Images**
   - Directory: `/backend/uploads/bus_images/`
   - Max file size: 5MB
   - Max files: 10 per bus
   - Formats: JPG, PNG, WebP

2. **Company Logos**
   - Directory: `/backend/uploads/company_logos/`
   - Max file size: 2MB
   - Max files: 1 per company
   - Formats: JPG, PNG, WebP

#### Routes
**File**: `backend/routes/uploadsRoutes.js`
- GET `/api/uploads/bus_images/:filename` - Retrieve bus image
- GET `/api/uploads/company_logos/:filename` - Retrieve company logo

Security features:
- Filename sanitization
- Directory traversal prevention
- MIME type validation
- File size limits

## Database Migrations

**File**: `backend/config/addBusSecurityFields.js`

Automatically executes on server startup:
- Checks for column existence
- Adds missing columns to `buses` table
- Adds missing columns to `bus_owners` table
- Logs migration status

Migration runs via `server.js` in initialization chain:
```javascript
initDatabase()
  .then(() => addBusSecurityFields())
  .then(() => app.listen(...))
```

## API Endpoints

### Bus Owner Registration
```
POST /api/bus-owner/register
Content-Type: multipart/form-data (includes company_logo)

Request Body:
{
  "company_name": "Express Tours Ltd",
  "registration_number": "BRN-2020-001",
  "license_number": "LIC-2020-001",
  "gst_number": "27AABCT1234H1Z0",
  "company_contact": "9876543210",
  "office_address": "123 Main St, Delhi",
  "contact_person": "Raj Kumar",
  "pan_number": "ABCDE1234F",
  "bank_account": "123456789",
  "ifsc_code": "SBIN0001234"
}

Response:
{
  "message": "Bus owner registration submitted for approval...",
  "busOwnerId": 1,
  "details": {
    "company_name": "Express Tours Ltd",
    "gst_number": "27AABCT1234H1Z0",
    "company_contact": "9876543210",
    "logo": "Uploaded" | "Not provided"
  }
}
```

### Add Bus with Complete Details
```
POST /api/bus-owner/bus
Content-Type: multipart/form-data (includes bus_images)

Request Body (form-data):
{
  "bus_name": "Express Delhi-Mumbai",
  "registration_number": "DL-01-AB-1234",
  "bus_type": "AC",
  "total_seats": "40",
  "manufacturer": "Volvo",
  "model_year": "2023",
  
  // Amenities
  "has_wifi": "true",
  "has_charging_port": "true",
  "has_blanket": "false",
  "has_water_bottle": "true",
  
  // Safety Details
  "number_plate": "DL-01-AB-1234",
  "rto_approval": "RTO-2023-001",
  "fitness_certificate_number": "FC-2023-001",
  "fitness_expiry_date": "2025-06-30",
  "fitness_details_json": "Regular maintenance...",
  
  // Files
  "bus_images": [file1, file2, ...] (up to 10)
}

Response:
{
  "message": "Bus added with complete details...",
  "busId": 5,
  "details": {
    "amenities": {
      "wifi": true,
      "charging_port": true,
      "blanket": false,
      "water_bottle": true
    },
    "safety": {
      "number_plate": "DL-01-AB-1234",
      "rto_approval": "RTO-2023-001",
      "fitness_expiry_date": "2025-06-30",
      "certificate_number": "FC-2023-001"
    },
    "images": [
      {
        "filename": "bus-1234567890.jpg",
        "url": "/api/uploads/bus_images/bus-1234567890.jpg",
        "uploaded_at": "2024-03-10T10:30:00Z"
      }
    ]
  }
}
```

## Bus Table Display

The `Manage Buses` table now shows:
| Bus Name | Reg No. | Type | Seats | Amenities | Status | Actions |
|----------|---------|------|-------|-----------|--------|---------|
| Express Delhi | DL-01-AB-1234 | AC | 40 | 📡 WiFi, 🔌 Charging, 🛌 Blanket, 💧 Water | ✓ Active | View |

Amenities display icons for quick identification of bus features.

## Security Considerations

1. **File Upload Security**:
   - MIME type validation
   - File size limits
   - Filename sanitization
   - Unique filename generation (timestamp + random)
   - Directory structure isolation

2. **Data Validation**:
   - GST format enforcement (server-side)
   - Phone number validation (10 digits)
   - Required field enforcement
   - Database constraints

3. **Admin Approval**:
   - `is_active = FALSE` on bus registration
   - Admin approval required before bus appears publicly
   - Bus owner can add buses while pending approval

4. **Image Serving**:
   - Static file serving with path validation
   - No directory traversal allowed
   - Whitelist of allowed directories

## Installation & Setup

### 1. Install Multer Dependency
```bash
cd backend
npm install multer
```

### 2. Restart Server
```bash
npm start
```

The server will automatically:
- Initialize database
- Create upload directories
- Run security field migrations
- Start on port 5000

### 3. Directory Structure
```
backend/
├── uploads/
│   ├── bus_images/        (auto-created)
│   └── company_logos/     (auto-created)
├── config/
│   ├── addBusSecurityFields.js  (NEW)
│   └── database.js
├── middleware/
│   └── fileUpload.js      (NEW)
├── routes/
│   └── uploadsRoutes.js   (NEW)
└── server.js              (UPDATED)
```

## Usage Workflow

### 1. Bus Owner Registration
1. Navigate to Register page
2. Select "Bus Owner" role
3. Fill basic user info (name, email, password, phone)
4. Fill business details (company name, GST, registration, contact, address)
5. Upload company logo (optional)
6. Submit for admin approval

### 2. Adding a Bus
1. Login as bus owner
2. Navigate to "Manage Buses" section
3. Click "Add New Bus"
4. Fill all sections:
   - Basic information (bus name, type, seats, etc.)
   - Select amenities available
   - Enter safety & fitness details
   - Upload bus images
5. Click "Save Bus with Complete Details"
6. Bus submitted for admin approval (is_active = FALSE)

### 3. Admin Approval
- Admin reviews bus details, images, and safety certificates
- Once verified, admin approves (sets is_active = TRUE)
- Bus becomes available for scheduling

## Data Structure Examples

### Bus Record (Complete)
```json
{
  "id": 5,
  "bus_owner_id": 2,
  "bus_name": "Express Delhi-Mumbai",
  "registration_number": "DL-01-AB-1234",
  "bus_type": "AC",
  "total_seats": 40,
  "manufacturer": "Volvo",
  "model_year": 2023,
  "amenities": {
    "wifi": true,
    "charging_port": true,
    "blanket": true,
    "water_bottle": true
  },
  "number_plate": "DL-01-AB-1234",
  "rto_approval": "RTO-2023-001",
  "fitness_expiry_date": "2025-06-30",
  "fitness_details": {
    "certificate_number": "FC-2023-001",
    "expiry_date": "2025-06-30",
    "additional_details": "All safety equipment installed and verified..."
  },
  "bus_images": [
    {
      "filename": "bus-1234567890.jpg",
      "url": "/api/uploads/bus_images/bus-1234567890.jpg",
      "uploaded_at": "2024-03-10T10:30:00Z"
    },
    {
      "filename": "bus-9876543210.jpg",
      "url": "/api/uploads/bus_images/bus-9876543210.jpg",
      "uploaded_at": "2024-03-10T10:31:00Z"
    }
  ],
  "is_active": false,
  "created_at": "2024-03-10T10:30:00Z",
  "updated_at": "2024-03-10T10:30:00Z"
}
```

### Bus Owner Record (Complete)
```json
{
  "id": 2,
  "user_id": 5,
  "company_name": "Express Tours Ltd",
  "registration_number": "BRN-2020-001",
  "license_number": "LIC-2020-001",
  "gst_number": "27AABCT1234H1Z0",
  "company_contact": "9876543210",
  "office_address": "123 Main St, Delhi, 110001",
  "contact_person": "Raj Kumar",
  "company_logo": "/api/uploads/company_logos/logo-1234567890.jpg",
  "business_registration_details": {
    "pan_number": "ABCDE1234F",
    "bank_account": "123456789",
    "ifsc_code": "SBIN0001234",
    "registration_date": "2024-03-10T10:30:00Z"
  },
  "total_buses": 2,
  "is_approved": false,
  "created_at": "2024-03-10T10:30:00Z",
  "updated_at": "2024-03-10T10:30:00Z"
}
```

## Testing

### Test Bus Owner Registration
```bash
# Register as bus owner with all required fields
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@express.com",
  "password": "SecurePass123",
  "phone": "9876543210",
  "role": "bus_owner",
  "company_name": "Express Tours Ltd",
  "registration_number": "BRN-2020-001",
  "license_number": "LIC-2020-001",
  "gst_number": "27AABCT1234H1Z0",
  "company_contact": "9876543210",
  "office_address": "123 Main St, Delhi"
}
```

### Test Bus Addition
```bash
# Add new bus with complete details
POST /api/bus-owner/bus
(form-data with files)
```

## Troubleshooting

### Issue: Upload fails
- **Solution**: Check `uploads/` directory permissions
- Ensure multer is installed: `npm list multer`
- Check file size limits

### Issue: Database migration fails
- **Solution**: Check MySQL connection
- Verify bus_owners table exists before migration
- Check database user permissions

### Issue: Bus images not displaying
- **Solution**: Verify `/api/uploads` route is registered in server.js
- Check file paths in database
- Ensure uploads directory has proper permissions

## Future Enhancements

1. **Admin Dashboard**:
   - View pending bus registrations
   - Approve/reject with comments
   - Request additional documents

2. **Document Management**:
   - Upload fitness certificates as PDFs
   - Store RTO approval documents
   - Insurance certificate management

3. **Expiry Tracking**:
   - Alert when fitness certification expires
   - Automatic notifications to bus owner
   - Compliance dashboard

4. **Advanced Analytics**:
   - Bus condition tracking
   - Maintenance history
   - Safety incident logs

---

**Implementation Date**: March 10, 2024
**Version**: 1.0
**Status**: Production Ready ✓
