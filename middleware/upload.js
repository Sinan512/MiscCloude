const multer = require('multer');
const path = require('path');

// Use memory storage — we'll stream to R2 manually
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedImages = /jpeg|jpg|png|webp/;
  const allowedDocs = /pdf/;
  const ext = path.extname(file.originalname).toLowerCase().slice(1);
  if (allowedImages.test(ext) || allowedDocs.test(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only images (jpg, png, webp) and PDFs are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },  // 5MB
});

const uploadImage = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(1);
    if (/jpeg|jpg|png|webp/.test(ext)) cb(null, true);
    else cb(new Error('Only images allowed'), false);
  },
  limits: { fileSize: 2 * 1024 * 1024 },  // 2MB
});

module.exports = { upload, uploadImage };
