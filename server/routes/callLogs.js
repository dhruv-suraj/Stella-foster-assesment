import express from 'express';
import { pool } from '../index.js';

const router = express.Router();

/**
 * GET /api/call-logs
 * Get all call logs for organization with filtering
 * Only shows logs for assistants assigned to the organization
 */
router.get('/', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const { assistant_id, status, start_date, end_date, limit = 50, offset = 0 } = req.query;

    let query = `SELECT cl.id, cl.vapi_call_id, cl.assistant_id, cl.contact_id, cl.customer_number, cl.customer_name,
                        cl.duration_seconds, cl.transcript, cl.recording_url, cl.status, cl.started_at, cl.created_at
                 FROM call_logs cl
                 INNER JOIN assistants a ON cl.assistant_id = a.id
                 WHERE cl.organization_id = $1 AND a.organization_id = $1 AND a.deleted_at IS NULL`;
    const params = [orgId];
    let paramIndex = 2;

    if (assistant_id) {
      query += ` AND cl.assistant_id = $${paramIndex++}`;
      params.push(assistant_id);
    }

    if (status) {
      query += ` AND cl.status = $${paramIndex++}`;
      params.push(status);
    }

    if (start_date) {
      query += ` AND cl.started_at >= $${paramIndex++}`;
      params.push(new Date(start_date));
    }

    if (end_date) {
      query += ` AND cl.started_at <= $${paramIndex++}`;
      params.push(new Date(end_date));
    }

    query += ` ORDER BY cl.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    res.json({
      count: result.rows.length,
      limit: parseInt(limit),
      offset: parseInt(offset),
      call_logs: result.rows,
    });
  } catch (error) {
    console.error('Get call logs error:', error);
    res.status(500).json({ error: error.message || 'Failed to get call logs' });
  }
});

/**
 * GET /api/call-logs/:id
 * Get specific call log
 */
router.get('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const callLogId = req.params.id;

    const result = await pool.query(
      `SELECT id, vapi_call_id, assistant_id, contact_id, caller_number, caller_name,
              customer_number, customer_name, duration_seconds, transcript, recording_url,
              recording_duration, status, end_reason, call_messages, metadata, started_at,
              ended_at, created_at
       FROM call_logs
       WHERE id = $1 AND organization_id = $2`,
      [callLogId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Call log not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get call log error:', error);
    res.status(500).json({ error: error.message || 'Failed to get call log' });
  }
});

/**
 * POST /api/call-logs
 * Create a new call log entry
 */
router.post('/', async (req, res) => {
  try {
    console.log('POST /api/call-logs - Creating new call log');
    console.log('Request body:', req.body);
    console.log('User:', req.user);

    const orgId = req.query.org_id || req.user.organizationId;
    const {
      vapi_call_id,
      assistant_id,
      contact_id,
      customer_number,
      customer_name,
      duration_seconds,
      transcript,
      recording_url,
      status,
    } = req.body;

    console.log('orgId:', orgId, 'assistant_id:', assistant_id, 'customer_number:', customer_number);

    if (!assistant_id || !customer_number) {
      console.log('Missing required fields');
      return res.status(400).json({ error: 'Missing required fields: assistant_id, customer_number' });
    }

    const result = await pool.query(
      `INSERT INTO call_logs (
        organization_id, vapi_call_id, assistant_id, contact_id,
        customer_number, customer_name, duration_seconds, transcript,
        recording_url, status, started_at, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, $11)
       RETURNING id, vapi_call_id, assistant_id, customer_number, status, created_at`,
      [
        orgId,
        vapi_call_id || null,
        assistant_id,
        contact_id || null,
        customer_number,
        customer_name || null,
        duration_seconds || null,
        transcript || null,
        recording_url || null,
        status || 'queued',
        req.user.userId,
      ]
    );

    console.log('Call log created successfully:', result.rows[0]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create call log error:', error);
    res.status(500).json({ error: error.message || 'Failed to create call log' });
  }
});

/**
 * PUT /api/call-logs/:id
 * Update a call log (e.g., add transcript, recording, mark as ended)
 */
router.put('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const callLogId = req.params.id;
    const { duration_seconds, transcript, recording_url, status, end_reason, ended_at } = req.body;

    let updateFields = [];
    let params = [];
    let paramIndex = 1;

    if (duration_seconds !== undefined) {
      updateFields.push(`duration_seconds = $${paramIndex++}`);
      params.push(duration_seconds);
    }
    if (transcript !== undefined) {
      updateFields.push(`transcript = $${paramIndex++}`);
      params.push(transcript);
    }
    if (recording_url !== undefined) {
      updateFields.push(`recording_url = $${paramIndex++}`);
      params.push(recording_url);
    }
    if (status !== undefined) {
      updateFields.push(`status = $${paramIndex++}`);
      params.push(status);
    }
    if (end_reason !== undefined) {
      updateFields.push(`end_reason = $${paramIndex++}`);
      params.push(end_reason);
    }
    if (ended_at !== undefined) {
      updateFields.push(`ended_at = $${paramIndex++}`);
      params.push(ended_at);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(callLogId, orgId);

    const query = `UPDATE call_logs
                   SET ${updateFields.join(', ')}
                   WHERE id = $${paramIndex + 1} AND organization_id = $${paramIndex + 2}
                   RETURNING id, vapi_call_id, assistant_id, customer_number, status, updated_at`;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Call log not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update call log error:', error);
    res.status(500).json({ error: error.message || 'Failed to update call log' });
  }
});

/**
 * GET /api/call-logs/statistics/summary
 * Get summary statistics for organization
 */
router.get('/statistics/summary', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const { start_date, end_date } = req.query;

    let query = `SELECT
                  COUNT(*) as total_calls,
                  COUNT(CASE WHEN status = 'ended' THEN 1 END) as completed_calls,
                  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_calls,
                  AVG(CASE WHEN duration_seconds IS NOT NULL THEN duration_seconds ELSE 0 END) as avg_duration_seconds,
                  SUM(CASE WHEN duration_seconds IS NOT NULL THEN duration_seconds ELSE 0 END) as total_duration_seconds,
                  COUNT(DISTINCT customer_number) as unique_contacts,
                  COUNT(DISTINCT assistant_id) as assistants_used
                 FROM call_logs
                 WHERE organization_id = $1`;
    const params = [orgId];
    let paramIndex = 2;

    if (start_date) {
      query += ` AND started_at >= $${paramIndex++}`;
      params.push(new Date(start_date));
    }

    if (end_date) {
      query += ` AND started_at <= $${paramIndex++}`;
      params.push(new Date(end_date));
    }

    const result = await pool.query(query, params);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ error: error.message || 'Failed to get statistics' });
  }
});

/**
 * GET /api/call-logs/statistics/by-assistant
 * Get call statistics grouped by assistant
 */
router.get('/statistics/by-assistant', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;

    const result = await pool.query(
      `SELECT
        a.id,
        a.name,
        COUNT(cl.id) as total_calls,
        COUNT(CASE WHEN cl.status = 'ended' THEN 1 END) as completed_calls,
        AVG(CASE WHEN cl.duration_seconds IS NOT NULL THEN cl.duration_seconds ELSE 0 END) as avg_duration_seconds
       FROM assistants a
       LEFT JOIN call_logs cl ON a.id = cl.assistant_id
       WHERE a.organization_id = $1 AND a.deleted_at IS NULL
       GROUP BY a.id, a.name
       ORDER BY total_calls DESC`,
      [orgId]
    );

    res.json({
      count: result.rows.length,
      statistics: result.rows,
    });
  } catch (error) {
    console.error('Get assistant statistics error:', error);
    res.status(500).json({ error: error.message || 'Failed to get statistics' });
  }
});

export default router;
