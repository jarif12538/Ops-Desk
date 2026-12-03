/**
 * Role-based access middleware.
 * Usage: router.get('/route', protect, adminOnly, handler)
 */

function adminOnly(req, res, next) {
  if (req.user.role === 'admin') return next();
  return res.status(403).json({ message: 'Access denied. Admins only.' });
}

function teamLeaderOrAdmin(req, res, next) {
  if (req.user.role === 'admin' || req.user.role === 'team_leader') return next();
  return res.status(403).json({ message: 'Access denied. Team Leaders and Admins only.' });
}

/**
 * Factory: require one or more roles.
 * e.g. requireRole('admin', 'team_leader')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (roles.includes(req.user.role)) return next();
    return res
      .status(403)
      .json({ message: `Access denied. Required role(s): ${roles.join(', ')}.` });
  };
}

module.exports = { adminOnly, teamLeaderOrAdmin, requireRole };