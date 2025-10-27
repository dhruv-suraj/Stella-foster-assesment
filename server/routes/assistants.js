import express from 'express';
import { pool } from '../index.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/assistants/vapi/available
 * Get all available assistants from VAPI (for assigning to organizations)
 * Only accessible to owner role developers
 */
router.get('/vapi/available', authenticateToken, requireRole(['owner']), async (req, res) => {
  try {
    const vapiPrivateKey = process.env.VAPI_PRIVATE_KEY;

    console.log('Fetching VAPI assistants...');
    console.log('VAPI Key configured:', !!vapiPrivateKey);

    if (!vapiPrivateKey) {
      console.error('VAPI private key not configured');
      return res.status(400).json({ error: 'VAPI private key not configured' });
    }

    const response = await fetch('https://api.vapi.ai/assistant', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${vapiPrivateKey}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('VAPI response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('VAPI error response:', errorText);
      throw new Error(`Failed to fetch assistants from VAPI: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('VAPI response data:', JSON.stringify(data).substring(0, 500));

    // VAPI returns assistants in different formats depending on endpoint
    let assistants = [];
    if (Array.isArray(data)) {
      assistants = data;
    } else if (data.assistants && Array.isArray(data.assistants)) {
      assistants = data.assistants;
    } else if (data.assistant && Array.isArray(data.assistant)) {
      assistants = data.assistant;
    }

    console.log('Assistants count:', assistants.length);
    res.json({ assistants });
  } catch (error) {
    console.error('Get VAPI assistants error:', error);
    res.status(500).json({ error: error.message || 'Failed to get VAPI assistants' });
  }
});

/**
 * GET /api/assistants
 * Get all assistants for organization
 */
router.get('/', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;

    const result = await pool.query(
      `SELECT id, vapi_assistant_id, name, description, model, voice_id, voice_name,
              system_prompt, first_message, backchanneling_enabled, is_active, created_at
       FROM assistants
       WHERE organization_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [orgId]
    );

    res.json({
      count: result.rows.length,
      assistants: result.rows,
    });
  } catch (error) {
    console.error('Get assistants error:', error);
    res.status(500).json({ error: error.message || 'Failed to get assistants' });
  }
});

/**
 * GET /api/assistants/:id
 * Get specific assistant
 */
router.get('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const assistantId = req.params.id;

    const result = await pool.query(
      `SELECT id, vapi_assistant_id, name, description, model, voice_id, voice_name,
              system_prompt, first_message, end_call_message, backchanneling_enabled,
              transcriber_type, full_config, is_active, created_at
       FROM assistants
       WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
      [assistantId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assistant not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get assistant error:', error);
    res.status(500).json({ error: error.message || 'Failed to get assistant' });
  }
});

/**
 * POST /api/assistants
 * Create a new assistant
 */
router.post('/', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const {
      vapi_assistant_id,
      name,
      description,
      model,
      voice_id,
      voice_name,
      system_prompt,
      first_message,
      end_call_message,
      backchanneling_enabled,
      transcriber_type,
      full_config,
    } = req.body;

    if (!vapi_assistant_id || !name) {
      return res.status(400).json({ error: 'Missing required fields: vapi_assistant_id, name' });
    }

    const result = await pool.query(
      `INSERT INTO assistants (
        organization_id, vapi_assistant_id, name, description, model, voice_id, voice_name,
        system_prompt, first_message, end_call_message, backchanneling_enabled,
        transcriber_type, full_config, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING id, vapi_assistant_id, name, description, model, voice_name, created_at`,
      [
        orgId,
        vapi_assistant_id,
        name,
        description || null,
        model || 'gpt-4',
        voice_id || null,
        voice_name || null,
        system_prompt || null,
        first_message || null,
        end_call_message || null,
        backchanneling_enabled || false,
        transcriber_type || null,
        full_config || null,
        req.user.userId,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Assistant ID already exists in this organization' });
    }
    console.error('Create assistant error:', error);
    res.status(500).json({ error: error.message || 'Failed to create assistant' });
  }
});

/**
 * PUT /api/assistants/:id
 * Update an assistant
 */
router.put('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const assistantId = req.params.id;
    const { name, description, model, voice_name, system_prompt, first_message, is_active } = req.body;

    const result = await pool.query(
      `UPDATE assistants
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           model = COALESCE($3, model),
           voice_name = COALESCE($4, voice_name),
           system_prompt = COALESCE($5, system_prompt),
           first_message = COALESCE($6, first_message),
           is_active = COALESCE($7, is_active)
       WHERE id = $8 AND organization_id = $9 AND deleted_at IS NULL
       RETURNING id, vapi_assistant_id, name, description, model, voice_name, is_active, updated_at`,
      [name, description, model, voice_name, system_prompt, first_message, is_active, assistantId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assistant not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update assistant error:', error);
    res.status(500).json({ error: error.message || 'Failed to update assistant' });
  }
});

/**
 * DELETE /api/assistants/:id
 * Soft delete an assistant
 */
router.delete('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const assistantId = req.params.id;

    const result = await pool.query(
      `UPDATE assistants
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL
       RETURNING id, name`,
      [assistantId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Assistant not found' });
    }

    res.json({ message: 'Assistant deleted successfully', assistant: result.rows[0] });
  } catch (error) {
    console.error('Delete assistant error:', error);
    res.status(500).json({ error: error.message || 'Failed to delete assistant' });
  }
});

/**
 * GET /api/assistants/:id/statistics
 * Get statistics for an assistant
 */
router.get('/:id/statistics', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const assistantId = req.params.id;

    const result = await pool.query(
      `SELECT
        COUNT(*) as total_calls,
        COUNT(CASE WHEN status = 'ended' THEN 1 END) as completed_calls,
        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_calls,
        AVG(CASE WHEN duration_seconds IS NOT NULL THEN duration_seconds ELSE 0 END) as avg_duration_seconds,
        SUM(CASE WHEN duration_seconds IS NOT NULL THEN duration_seconds ELSE 0 END) as total_duration_seconds,
        COUNT(DISTINCT customer_number) as unique_contacts
       FROM call_logs
       WHERE assistant_id = $1 AND organization_id = $2`,
      [assistantId, orgId]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get assistant statistics error:', error);
    res.status(500).json({ error: error.message || 'Failed to get statistics' });
  }
});

export default router;
