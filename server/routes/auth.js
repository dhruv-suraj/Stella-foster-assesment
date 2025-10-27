import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../index.js';
import { generateToken, generateRefreshToken, authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user and create an organization
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, full_name, company_name } = req.body;

    // Validation
    if (!email || !password || !full_name || !company_name) {
      return res.status(400).json({ error: 'Missing required fields: email, password, full_name, company_name' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Check if email already exists (excluding soft-deleted users)
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Check if organization name already exists (including soft-deleted)
      const existingOrg = await client.query(
        'SELECT id FROM organizations WHERE name = $1',
        [company_name]
      );

      // If organization name exists, append timestamp to make it unique
      let finalOrgName = company_name;
      if (existingOrg.rows.length > 0) {
        finalOrgName = company_name + ' (' + Date.now() + ')';
      }

      // Create organization
      const orgResult = await client.query(
        `INSERT INTO organizations (name, slug, subscription_tier, max_users, max_assistants, max_monthly_calls)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name`,
        [finalOrgName, company_name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now(), 'free', 5, 10, 1000]
      );

      const orgId = orgResult.rows[0].id;

      // Create user
      const userResult = await client.query(
        `INSERT INTO users (organization_id, email, full_name, password_hash, role, email_verified)
         VALUES ($1, $2, $3, $4, $5, true)
         RETURNING id, email, full_name, organization_id, role`,
        [orgId, email, full_name, passwordHash, 'owner']
      );

      const user = userResult.rows[0];

      await client.query('COMMIT');

      // Generate tokens
      const accessToken = generateToken(user.id, user.organization_id, user.email, 'owner');
      const refreshToken = generateRefreshToken(user.id);

      res.status(201).json({
        message: 'User registered successfully',
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          organization_id: user.organization_id,
          role: user.role,
        },
        tokens: {
          accessToken,
          refreshToken,
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message || 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Login with email and password
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user by email
    const userResult = await pool.query(
      `SELECT id, email, full_name, password_hash, organization_id, role, is_active
       FROM users
       WHERE email = $1 AND deleted_at IS NULL`,
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      return res.status(401).json({ error: 'User account is inactive' });
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    await pool.query(
      'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    // Generate tokens
    const accessToken = generateToken(user.id, user.organization_id, user.email, user.role);
    const refreshToken = generateRefreshToken(user.id);

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        organization_id: user.organization_id,
        role: user.role,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message || 'Login failed' });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    // Verify refresh token
    const decoded = require('jsonwebtoken').verify(
      refreshToken,
      process.env.JWT_SECRET || 'your-secret-key-change-in-production'
    );

    // Get user info
    const userResult = await pool.query(
      `SELECT id, email, organization_id, role
       FROM users
       WHERE id = $1 AND is_active = true AND deleted_at IS NULL`,
      [decoded.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    // Generate new access token
    const accessToken = generateToken(user.id, user.organization_id, user.email, user.role);

    res.json({
      accessToken,
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

/**
 * POST /api/auth/register-client
 * Register a new client organization (requires authentication + owner role)
 * Developer can create multiple client organizations
 */
router.post('/register-client', authenticateToken, requireRole(['owner']), async (req, res) => {
  try {

    // Validate request body
    const { email, password, full_name, organization_name, selected_assistant_ids } = req.body;

    if (!email || !password || !full_name || !organization_name) {
      return res.status(400).json({
        error: 'Missing required fields: email, password, full_name, organization_name',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Check if email already exists (excluding soft-deleted users)
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Start transaction
    const dbClient = await pool.connect();
    try {
      await dbClient.query('BEGIN');

      // Check if organization name already exists (including soft-deleted)
      const existingOrg = await dbClient.query(
        'SELECT id FROM organizations WHERE name = $1',
        [organization_name]
      );

      // If organization name exists, append timestamp to make it unique
      let finalOrgName = organization_name;
      if (existingOrg.rows.length > 0) {
        finalOrgName = organization_name + ' (' + Date.now() + ')';
      }

      // Create new organization
      const orgResult = await dbClient.query(
        `INSERT INTO organizations (name, slug, subscription_tier, max_users, max_assistants, max_monthly_calls)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name`,
        [
          finalOrgName,
          organization_name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now(),
          'free',
          5,
          10,
          1000,
        ]
      );

      const newOrgId = orgResult.rows[0].id;

      // Set role based on email: only developer@testorg.com gets 'owner' role, others get 'member'
      const userRole = email === 'developer@testorg.com' ? 'owner' : 'member';

      // Create user for the new organization
      const newUserResult = await dbClient.query(
        `INSERT INTO users (organization_id, email, full_name, password_hash, role, email_verified)
         VALUES ($1, $2, $3, $4, $5, true)
         RETURNING id, email, full_name, organization_id, role`,
        [newOrgId, email, full_name, passwordHash, userRole]
      );

      const newUser = newUserResult.rows[0];

      // If assistants selected, create them for the new organization
      let createdAssistants = [];
      if (selected_assistant_ids && Array.isArray(selected_assistant_ids) && selected_assistant_ids.length > 0) {
        try {
          for (const assistantId of selected_assistant_ids) {
            try {
              // Try to fetch from database first (if it's a database ID)
              let assistantDetails = null;
              const dbAssistantResult = await dbClient.query(
                `SELECT name, description, model, voice_id, voice_name, system_prompt,
                        first_message, end_call_message, backchanneling_enabled, transcriber_type, full_config
                 FROM assistants
                 WHERE id = $1`,
                [assistantId]
              );

              if (dbAssistantResult.rows.length > 0) {
                // It's a database assistant
                assistantDetails = dbAssistantResult.rows[0];
              } else {
                // It's a VAPI assistant ID, fetch from VAPI
                const vapiPrivateKey = process.env.VAPI_PRIVATE_KEY;
                if (!vapiPrivateKey) {
                  throw new Error('VAPI private key not configured');
                }

                const vapiResponse = await fetch(`https://api.vapi.ai/assistant/${assistantId}`, {
                  headers: {
                    'Authorization': `Bearer ${vapiPrivateKey}`,
                    'Content-Type': 'application/json',
                  },
                });

                if (!vapiResponse.ok) {
                  throw new Error('Failed to fetch assistant from VAPI');
                }

                const vapiAssistant = await vapiResponse.json();
                assistantDetails = {
                  name: vapiAssistant.name,
                  description: vapiAssistant.description,
                  model: vapiAssistant.model?.provider === 'openai' ? vapiAssistant.model.model : 'gpt-4',
                  voice_id: vapiAssistant.voice?.voiceId,
                  voice_name: vapiAssistant.voice?.voiceName,
                  system_prompt: vapiAssistant.systemPrompt,
                  first_message: vapiAssistant.firstMessage,
                  end_call_message: vapiAssistant.endCallMessage,
                  backchanneling_enabled: vapiAssistant.backchannelingEnabled || false,
                  transcriber_type: vapiAssistant.transcriber?.provider,
                  full_config: vapiAssistant,
                };
              }

              if (assistantDetails) {
                const newAssistantResult = await dbClient.query(
                  `INSERT INTO assistants (
                    organization_id, vapi_assistant_id, name, description, model, voice_id, voice_name,
                    system_prompt, first_message, end_call_message, backchanneling_enabled,
                    transcriber_type, full_config, created_by
                  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
                   RETURNING id, name, vapi_assistant_id`,
                  [
                    newOrgId,
                    assistantId,
                    assistantDetails.name,
                    assistantDetails.description,
                    assistantDetails.model,
                    assistantDetails.voice_id,
                    assistantDetails.voice_name,
                    assistantDetails.system_prompt,
                    assistantDetails.first_message,
                    assistantDetails.end_call_message,
                    assistantDetails.backchanneling_enabled,
                    assistantDetails.transcriber_type,
                    JSON.stringify(assistantDetails.full_config),
                    newUser.id,
                  ]
                );
                createdAssistants.push(newAssistantResult.rows[0]);
              }
            } catch (error) {
              console.error(`Error creating assistant ${assistantId}:`, error);
              // Continue with next assistant if there's an error
            }
          }
        } catch (error) {
          console.error('Error creating assistants for new organization:', error);
          // Continue without creating assistants if there's an error
        }
      }

      await dbClient.query('COMMIT');

      // Generate tokens for the new client (use the actual role, not hardcoded)
      const accessToken = generateToken(newUser.id, newUser.organization_id, newUser.email, newUser.role);
      const refreshToken = generateRefreshToken(newUser.id);

      res.status(201).json({
        message: 'Client registered successfully',
        client: {
          id: newUser.id,
          email: newUser.email,
          full_name: newUser.full_name,
          organization_id: newUser.organization_id,
          organization_name: orgResult.rows[0].name,
          role: newUser.role,
          assigned_assistants: createdAssistants,
        },
        tokens: {
          accessToken,
          refreshToken,
        },
      });
    } catch (error) {
      await dbClient.query('ROLLBACK');
      throw error;
    } finally {
      dbClient.release();
    }
  } catch (error) {
    console.error('Client registration error:', error);
    res.status(500).json({ error: error.message || 'Client registration failed' });
  }
});

/**
 * GET /api/auth/verify
 * Verify if token is valid (used for checking auth status)
 */
router.get('/verify', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ valid: false });
  }

  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');
    res.json({ valid: true, user: decoded });
  } catch (error) {
    res.status(401).json({ valid: false, error: 'Invalid token' });
  }
});

export default router;
