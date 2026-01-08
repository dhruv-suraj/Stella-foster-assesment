import express from 'express';
import { pool } from '../index.js';

const router = express.Router();

/**
 * POST /api/reminders/schedule
 * Schedule a call reminder (called by VAPI function)
 * This endpoint is called when the AI assistant uses the schedule_call_reminder function
 */
router.post('/schedule', async (req, res) => {
  try {
    const { message, timezone, earliestAt, toPhoneNumber } = req.body;

    // Validate required parameters
    if (!message || !toPhoneNumber) {
      return res.status(400).json({
        error: 'Missing required parameters',
        message: 'message and toPhoneNumber are required',
      });
    }

    // Insert reminder into database
    const result = await pool.query(
      `INSERT INTO reminders
       (message, timezone, earliest_at, to_phone_number, status, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [message, timezone || 'UTC', earliestAt, toPhoneNumber, 'scheduled']
    );

    const reminder = result.rows[0];

    console.log('Reminder scheduled:', reminder);

    // Return success response to VAPI
    return res.status(200).json({
      success: true,
      message: `Reminder scheduled successfully for ${toPhoneNumber}`,
      reminder: {
        id: reminder.id,
        message: reminder.message,
        scheduledFor: reminder.earliest_at,
        phoneNumber: reminder.to_phone_number,
      },
    });
  } catch (error) {
    console.error('Error scheduling reminder:', error);
    return res.status(500).json({
      error: 'Failed to schedule reminder',
      message: error.message,
    });
  }
});

/**
 * GET /api/reminders
 * Get all reminders
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM reminders ORDER BY created_at DESC LIMIT 100'
    );

    return res.status(200).json({
      reminders: result.rows,
    });
  } catch (error) {
    console.error('Error fetching reminders:', error);
    return res.status(500).json({
      error: 'Failed to fetch reminders',
      message: error.message,
    });
  }
});

/**
 * GET /api/reminders/:id
 * Get a specific reminder
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM reminders WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Reminder not found',
      });
    }

    return res.status(200).json({
      reminder: result.rows[0],
    });
  } catch (error) {
    console.error('Error fetching reminder:', error);
    return res.status(500).json({
      error: 'Failed to fetch reminder',
      message: error.message,
    });
  }
});

/**
 * DELETE /api/reminders/:id
 * Cancel a reminder
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE reminders SET status = $1 WHERE id = $2 RETURNING *',
      ['cancelled', id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Reminder not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Reminder cancelled',
      reminder: result.rows[0],
    });
  } catch (error) {
    console.error('Error cancelling reminder:', error);
    return res.status(500).json({
      error: 'Failed to cancel reminder',
      message: error.message,
    });
  }
});

export default router;
