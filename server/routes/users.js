import express from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../index.js';
import { requireRole, authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/users/all-organizations
 * Get all organizations with their users (owner only - for management)
 */
router.get('/all-organizations', authenticateToken, requireRole(['owner']), async (req, res) => {
  try {
    // Get all organizations
    const orgsResult = await pool.query(
      `SELECT id, name
       FROM organizations
       WHERE deleted_at IS NULL
       ORDER BY created_at DESC`
    );

    const organizations = [];

    // For each organization, get users and assistants
    for (const org of orgsResult.rows) {
      const usersResult = await pool.query(
        `SELECT id, email, full_name, phone_number, role, is_active, organization_id
         FROM users
         WHERE organization_id = $1 AND deleted_at IS NULL
         ORDER BY created_at DESC`,
        [org.id]
      );

      const assistantsResult = await pool.query(
        `SELECT id, vapi_assistant_id, name, description, model, is_active, organization_id
         FROM assistants
         WHERE organization_id = $1 AND deleted_at IS NULL
         ORDER BY created_at DESC`,
        [org.id]
      );

      organizations.push({
        id: org.id,
        name: org.name,
        users: usersResult.rows,
        assistants: assistantsResult.rows,
      });
    }

    res.json({ organizations });
  } catch (error) {
    console.error('Get all organizations error:', error);
    res.status(500).json({ error: error.message || 'Failed to get organizations' });
  }
});

/**
 * GET /api/users
 * Get all users in organization (with organization access check)
 */
router.get('/', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;

    const result = await pool.query(
      `SELECT id, email, full_name, phone_number, role, is_active, last_login_at, email_verified_at, created_at
       FROM users
       WHERE organization_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId]
    );

    res.json({
      count: result.rows.length,
      users: result.rows,
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message || 'Failed to get users' });
  }
});

/**
 * GET /api/users/organization/current
 * Get current organization info
 */
router.get('/organization/current', async (req, res) => {
  try {
    const orgId = req.user.organizationId;

    const result = await pool.query(
      `SELECT id, name, slug, subscription_tier, max_users, max_assistants, max_monthly_calls, is_active, created_at
       FROM organizations
       WHERE id = $1 AND deleted_at IS NULL`,
      [orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get organization error:', error);
    res.status(500).json({ error: error.message || 'Failed to get organization' });
  }
});

/**
 * GET /api/users/profile/me
 * Get current user's profile
 */
router.get('/profile/me', async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      `SELECT id, email, full_name, phone_number, avatar_url, role, is_active,
              email_verified, last_login_at, created_at
       FROM users
       WHERE id = $1 AND deleted_at IS NULL`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: error.message || 'Failed to get profile' });
  }
});

/**
 * PUT /api/users/profile/me
 * Update current user's profile (email, name, phone, avatar)
 */
router.put('/profile/me', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { full_name, phone_number, avatar_url } = req.body;

    // Build dynamic update query
    const updates = [];
    const params = [];
    let paramCount = 1;

    if (full_name !== undefined) {
      updates.push(`full_name = $${paramCount}`);
      params.push(full_name);
      paramCount++;
    }
    if (phone_number !== undefined) {
      updates.push(`phone_number = $${paramCount}`);
      params.push(phone_number);
      paramCount++;
    }
    if (avatar_url !== undefined) {
      updates.push(`avatar_url = $${paramCount}`);
      params.push(avatar_url);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(userId);

    const query = `UPDATE users
                   SET ${updates.join(', ')}
                   WHERE id = $${paramCount} AND deleted_at IS NULL
                   RETURNING id, email, full_name, phone_number, avatar_url, role, created_at`;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'Profile updated successfully',
      user: result.rows[0],
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: error.message || 'Failed to update profile' });
  }
});

/**
 * POST /api/users/profile/change-password
 * Change current user's password
 */
router.post('/profile/change-password', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { old_password, new_password, confirm_password } = req.body;

    if (!old_password || !new_password || !confirm_password) {
      return res.status(400).json({ error: 'All password fields are required' });
    }

    if (new_password !== confirm_password) {
      return res.status(400).json({ error: 'New passwords do not match' });
    }

    if (new_password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Get current user password hash
    const userResult = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1 AND deleted_at IS NULL',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify old password
    const passwordMatch = await bcrypt.compare(old_password, userResult.rows[0].password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(new_password, 10);

    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [newPasswordHash, userId]
    );

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: error.message || 'Failed to change password' });
  }
});

/**
 * GET /api/users/:id
 * Get a specific user
 */
router.get('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const userId = req.params.id;

    // Can only view users in their organization
    const result = await pool.query(
      `SELECT id, email, full_name, phone_number, role, is_active, last_login_at, email_verified_at, created_at
       FROM users
       WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
      [userId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: error.message || 'Failed to get user' });
  }
});

/**
 * PUT /api/users/:id
 * Update user information
 * Only admins and the user themselves can update
 */
router.put('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const userId = req.params.id;
    const { full_name, phone_number } = req.body;

    // Check authorization - only owner/admin or the user themselves
    if (req.user.userId !== userId && req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Cannot update other users' });
    }

    const result = await pool.query(
      `UPDATE users
       SET full_name = COALESCE($1, full_name),
           phone_number = COALESCE($2, phone_number)
       WHERE id = $3 AND organization_id = $4 AND deleted_at IS NULL
       RETURNING id, email, full_name, phone_number, role, is_active, created_at`,
      [full_name, phone_number, userId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: error.message || 'Failed to update user' });
  }
});

/**
 * POST /api/users
 * Create a new user in organization (admin only)
 */
router.post('/', requireRole(['owner', 'admin']), async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const { email, full_name, password, role } = req.body;

    if (!email || !full_name || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (organization_id, email, full_name, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, full_name, role, created_at`,
      [orgId, email, full_name, passwordHash, role || 'member']
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Email already exists in organization' });
    }
    console.error('Create user error:', error);
    res.status(500).json({ error: error.message || 'Failed to create user' });
  }
});

/**
 * DELETE /api/users/:id
 * Soft delete a user (admin only)
 */
router.delete('/:id', requireRole(['owner', 'admin']), async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const userId = req.params.id;

    // Prevent deleting yourself
    if (req.user.userId === userId) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    const result = await pool.query(
      `UPDATE users
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL
       RETURNING id, email`,
      [userId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User deleted successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: error.message || 'Failed to delete user' });
  }
});

/**
 * DELETE /api/organizations/:id
 * Delete an organization (soft delete with cascade)
 */
router.delete('/organizations/:id', requireRole(['owner']), async (req, res) => {
  const client = await pool.connect();
  try {
    const orgId = req.params.id;

    // Verify organization exists
    const orgResult = await pool.query(
      'SELECT id FROM organizations WHERE id = $1 AND deleted_at IS NULL',
      [orgId]
    );

    if (orgResult.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    await client.query('BEGIN');

    // Soft delete all users in organization
    await client.query(
      'UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE organization_id = $1 AND deleted_at IS NULL',
      [orgId]
    );

    // Soft delete all assistants in organization
    await client.query(
      'UPDATE assistants SET deleted_at = CURRENT_TIMESTAMP WHERE organization_id = $1 AND deleted_at IS NULL',
      [orgId]
    );

    // Soft delete all contacts in organization
    await client.query(
      'UPDATE contacts SET deleted_at = CURRENT_TIMESTAMP WHERE organization_id = $1 AND deleted_at IS NULL',
      [orgId]
    );

    // Soft delete all call logs in organization
    await client.query(
      'UPDATE call_logs SET deleted_at = CURRENT_TIMESTAMP WHERE organization_id = $1 AND deleted_at IS NULL',
      [orgId]
    );

    // Soft delete the organization
    const result = await client.query(
      'UPDATE organizations SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, name',
      [orgId]
    );

    await client.query('COMMIT');

    res.json({ message: 'Organization deleted successfully', organization: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Delete organization error:', error);
    res.status(500).json({ error: error.message || 'Failed to delete organization' });
  } finally {
    client.release();
  }
});

export default router;
