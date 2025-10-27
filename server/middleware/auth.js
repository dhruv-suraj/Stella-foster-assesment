import jwt from 'jsonwebtoken';
import { pool } from '../index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Middleware to authenticate JWT token
 * Expects: Authorization header with format "Bearer <token>"
 * Attaches: req.user with decoded token data
 */
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

/**
 * Middleware to validate user has access to the requested organization
 * Checks that the user's organization_id matches the org_id in query params or body
 */
export const validateOrgAccess = async (req, res, next) => {
  try {
    const orgId = req.query.org_id || req.body.organization_id;

    // Skip org validation for endpoints that don't need org access checks
    const skipValidation = req.path.includes('/profile/') ||
                          req.path.includes('/organization/') ||
                          req.path.includes('/all-organizations') ||
                          req.path.includes('/organizations/') ||
                          req.path.includes('/vapi/available');

    if (!orgId && !skipValidation && req.path !== '/') {
      return res.status(400).json({ error: 'Organization ID required' });
    }

    // Verify that the user belongs to this organization (only if org validation is needed and user is not an owner/admin)
    if (orgId && !skipValidation && req.user.role !== 'owner') {
      const userResult = await pool.query(
        'SELECT id FROM users WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL',
        [req.user.userId, orgId]
      );

      if (userResult.rows.length === 0) {
        return res.status(403).json({ error: 'Unauthorized access to this organization' });
      }
    }

    // For endpoints like /organizations/:id, use user's own organization
    // For other endpoints, use the provided org_id or user's organization
    req.orgId = orgId || req.user.organizationId;
    next();
  } catch (error) {
    console.error('Organization access validation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

/**
 * Middleware to check user role
 * Usage: app.get('/admin', authenticateToken, requireRole('admin'), handler)
 */
export const requireRole = (allowedRoles) => {
  return async (req, res, next) => {
    try {
      const userResult = await pool.query(
        'SELECT role FROM users WHERE id = $1',
        [req.user.userId]
      );

      if (userResult.rows.length === 0) {
        return res.status(401).json({ error: 'User not found' });
      }

      const userRole = userResult.rows[0].role;

      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      next();
    } catch (error) {
      console.error('Role check error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  };
};

export const generateToken = (userId, organizationId, email, role) => {
  return jwt.sign(
    { userId, organizationId, email, role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

export const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};
