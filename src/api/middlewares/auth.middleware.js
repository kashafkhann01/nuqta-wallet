const jwt = require('jsonwebtoken');
const { UnauthorizedError, ForbiddenError } = require('../../utils/errors');

/**
 * Verifies the JWT and attaches { id, role } to req.user.
 * Every protected route must use this before any role check.
 */
function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid Authorization header');
    }

    const token = header.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Invalid or expired token'));
    }
    next(err);
  }
}

/**
 * Usage: authorize('ADMIN') or authorize('ADMIN', 'CUSTOMER')
 * Must run AFTER authenticate().
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to perform this action'));
    }
    next();
  };
}

module.exports = { authenticate, authorize };
