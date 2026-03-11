const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
const busImagesDir = path.join(uploadsDir, 'bus_images');
const logoDir = path.join(uploadsDir, 'company_logos');

[uploadsDir, busImagesDir, logoDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Storage configuration for bus images
const busImagesStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, busImagesDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'bus-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Storage configuration for company logos
const logoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, logoDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'logo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter for images
const imageFileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, WebP are allowed.'), false);
  }
};

// File filter for PDFs and images (for company documents)
const documentFileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, or PDF are allowed.'), false);
  }
};

// Multer instances
const uploadBusImages = multer({
  storage: busImagesStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  }
});

const uploadCompanyLogo = multer({
  storage: logoStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB max
  }
});

const uploadDocuments = multer({
  storage: busImagesStorage,
  fileFilter: documentFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max for documents
  }
});

module.exports = {
  uploadBusImages: uploadBusImages.array('bus_images', 10), // Max 10 images per bus
  uploadCompanyLogo: uploadCompanyLogo.single('company_logo'),
  uploadDocuments: uploadDocuments.single('document'),
  getFileUrl: (filename) => `/api/uploads/${filename}`,
  getUploadedFilePath: (type, filename) => {
    if (type === 'bus_image') return `/api/uploads/bus_images/${filename}`;
    if (type === 'logo') return `/api/uploads/company_logos/${filename}`;
    return `/api/uploads/${filename}`;
  }
};
