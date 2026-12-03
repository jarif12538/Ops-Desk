const express = require('express');
const router = express.Router();
const { registerUser, loginUser, logoutUser, heartbeat } = require('../controllers/authController.js');
const { protect } = require('../middleware/authMiddleware.js');

// Register route
router.post('/signup', registerUser);

// Login route
router.post('/signin', loginUser);

// Logout / signout routes
router.post('/signout', protect, logoutUser);
router.post('/logout', protect, logoutUser);

// Heartbeat route to keep active session status alive
router.post('/heartbeat', protect, heartbeat);

module.exports = router;