const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// Serve uploaded files
router.get('/:type/:filename', (req, res) => {
  const { type, filename } = req.params;
  
  // Whitelist allowed types
  const allowedTypes = ['bus_images', 'company_logos'];
  
  if (!allowedTypes.includes(type)) {
    return res.status(400).json({ message: 'Invalid file type' });
  }
  
  // Prevent directory traversal
  if (filename.includes('..') || filename.includes('/')) {
    return res.status(400).json({ message: 'Invalid filename' });
  }
  
  const filePath = path.join(__dirname, `../uploads/${type}/${filename}`);
  
  // Verify file exists and is within allowed directory
  const uploadsDir = path.join(__dirname, '../uploads');
  const realPath = fs.realpathSync(filePath) || filePath;
  
  if (!realPath.startsWith(uploadsDir)) {
    return res.status(403).json({ message: 'Access denied' });
  }
  
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'File not found' });
  }
  
  res.sendFile(filePath);
});

module.exports = router;
