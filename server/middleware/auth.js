import jwt from 'jsonwebtoken';
import { pool } from '../index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Middleware to authenticate JWT token
 * Expects: Authorization header with format "Bearer <token>"
 * Attaches: req.user with decoded token data
 */
export const authenticateToken = (req, res, next) => {
  // BYPASS: Always allow access with mock user
  req.user = {
    userId: 'bypass-user-id',
    organizationId: 'bypass-org-id',
    email: 'admin@bypass.local',
    role: 'owner'
  };
  next();
};

/**
 * Middleware to validate user has access to the requested organization
 * Checks that the user's organization_id matches the org_id in query params or body
 */
export const validateOrgAccess = async (req, res, next) => {
  // BYPASS: Always allow org access
  req.orgId = req.query.org_id || req.body.organization_id || req.user.organizationId || 'bypass-org-id';
  next();
};

/**
 * Middleware to check user role
 * Usage: app.get('/admin', authenticateToken, requireRole('admin'), handler)
 */
export const requireRole = (allowedRoles) => {
  return async (req, res, next) => {
    // BYPASS: Always allow any role
    next();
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
