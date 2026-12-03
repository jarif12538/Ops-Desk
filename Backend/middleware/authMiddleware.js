const jwt = require('jsonwebtoken');
const User = require('../modles/user.js');

// Middleware to protect routes
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !/^Bearer\s+\S+$/.test(authHeader)) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  try {
    const token = authHeader.replace(/^Bearer\s+/, '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (req.user.isActive === false) {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact an administrator.' });
    }

    // Keep lastActive up to date (throttled to once every 2 minutes)
    const now = Date.now();
    const last = req.user.lastActive ? new Date(req.user.lastActive).getTime() : 0;
    if (now - last > 2 * 60 * 1000 || !req.user.isOnline) {
      User.findByIdAndUpdate(req.user._id, {
        lastActive: new Date(now),
        isOnline: true,
      }).exec().catch(() => {});
    }

    next();
  } catch (error) {
    console.error('Error verifying token:', error.message);
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

// Middleware to restrict access to admin users only
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ message: 'Access denied. Admins only.' });
};

module.exports = { protect, adminOnly };