const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { ensureStudent } = require('../middleware/auth');

// Initiate payment (student must be logged in)
router.post('/initiate', ensureStudent, paymentController.initiate);

// Easebuzz success/failure callbacks (no auth - Easebuzz posts here)
router.post('/success', paymentController.success);
router.post('/failure', paymentController.failure);

// Receipt
router.get('/receipt/:paymentId', ensureStudent, paymentController.receipt);

module.exports = router;
