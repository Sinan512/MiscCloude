const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { ensureGuest } = require('../middleware/auth');

router.get('/login', ensureGuest, authController.loginPage);
router.post('/login', ensureGuest, authController.login);
router.post('/logout', authController.logout);
router.get('/logout', authController.logout);

module.exports = router;
