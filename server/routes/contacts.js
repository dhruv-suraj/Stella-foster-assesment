import express from 'express';
import { pool } from '../index.js';

const router = express.Router();

// Helper to normalize phone numbers
const normalizePhoneNumber = (phone) => {
  if (!phone) return null;
  // Simple E.164 normalization - just remove non-digits and add +1 if US
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 ? `+1${digits}` : `+${digits}`;
};

/**
 * GET /api/contacts
 * Get all contacts for organization
 */
router.get('/', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const { search, assigned_assistant_id } = req.query;

    let query = `SELECT id, name, phone_number, email, assigned_assistant_id, is_active, created_at
                 FROM contacts
                 WHERE organization_id = $1 AND deleted_at IS NULL`;
    const params = [orgId];

    if (search) {
      query += ` AND (name ILIKE $${params.length + 1} OR phone_number LIKE $${params.length + 2})`;
      params.push(`%${search}%`, `%${search}%`);
    }

    if (assigned_assistant_id) {
      query += ` AND assigned_assistant_id = $${params.length + 1}`;
      params.push(assigned_assistant_id);
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, params);

    res.json({
      count: result.rows.length,
      contacts: result.rows,
    });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: error.message || 'Failed to get contacts' });
  }
});

/**
 * GET /api/contacts/:id
 * Get specific contact
 */
router.get('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const contactId = req.params.id;

    const result = await pool.query(
      `SELECT id, name, phone_number, phone_number_normalized, email, assigned_assistant_id, metadata, is_active, created_at
       FROM contacts
       WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL`,
      [contactId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get contact error:', error);
    res.status(500).json({ error: error.message || 'Failed to get contact' });
  }
});

/**
 * POST /api/contacts
 * Create a new contact
 */
router.post('/', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const { name, phone_number, email, assigned_assistant_id, metadata } = req.body;

    if (!name || !phone_number) {
      return res.status(400).json({ error: 'Missing required fields: name, phone_number' });
    }

    const normalizedPhone = normalizePhoneNumber(phone_number);

    const result = await pool.query(
      `INSERT INTO contacts (
        organization_id, name, phone_number, phone_number_normalized, email, assigned_assistant_id, metadata, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, name, phone_number, email, assigned_assistant_id, created_at`,
      [orgId, name, phone_number, normalizedPhone, email || null, assigned_assistant_id || null, metadata || null, req.user.userId]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Contact with this phone number already exists' });
    }
    console.error('Create contact error:', error);
    res.status(500).json({ error: error.message || 'Failed to create contact' });
  }
});

/**
 * POST /api/contacts/batch
 * Create multiple contacts from CSV data
 */
router.post('/batch', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const { contacts } = req.body;

    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      return res.status(400).json({ error: 'contacts array is required' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const createdContacts = [];

      for (const contact of contacts) {
        const { name, phone_number, email, assigned_assistant_id } = contact;

        if (!name || !phone_number) continue;

        const normalizedPhone = normalizePhoneNumber(phone_number);

        const result = await client.query(
          `INSERT INTO contacts (
            organization_id, name, phone_number, phone_number_normalized, email, assigned_assistant_id, created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (organization_id, phone_number_normalized) DO NOTHING
           RETURNING id, name, phone_number, email`,
          [orgId, name, phone_number, normalizedPhone, email || null, assigned_assistant_id || null, req.user.userId]
        );

        if (result.rows.length > 0) {
          createdContacts.push(result.rows[0]);
        }
      }

      await client.query('COMMIT');

      res.status(201).json({
        message: `${createdContacts.length} contacts created`,
        count: createdContacts.length,
        contacts: createdContacts,
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Batch create contacts error:', error);
    res.status(500).json({ error: error.message || 'Failed to create contacts' });
  }
});

/**
 * PUT /api/contacts/:id
 * Update a contact
 */
router.put('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const contactId = req.params.id;
    const { name, phone_number, email, assigned_assistant_id, is_active } = req.body;

    let updateFields = [];
    let params = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updateFields.push(`name = $${paramIndex++}`);
      params.push(name);
    }
    if (phone_number !== undefined) {
      const normalizedPhone = normalizePhoneNumber(phone_number);
      updateFields.push(`phone_number = $${paramIndex++}`, `phone_number_normalized = $${paramIndex++}`);
      params.push(phone_number, normalizedPhone);
    }
    if (email !== undefined) {
      updateFields.push(`email = $${paramIndex++}`);
      params.push(email);
    }
    if (assigned_assistant_id !== undefined) {
      updateFields.push(`assigned_assistant_id = $${paramIndex++}`);
      params.push(assigned_assistant_id);
    }
    if (is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex++}`);
      params.push(is_active);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(contactId, orgId);

    const query = `UPDATE contacts
                   SET ${updateFields.join(', ')}
                   WHERE id = $${paramIndex + 1} AND organization_id = $${paramIndex + 2} AND deleted_at IS NULL
                   RETURNING id, name, phone_number, email, assigned_assistant_id, is_active, updated_at`;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update contact error:', error);
    res.status(500).json({ error: error.message || 'Failed to update contact' });
  }
});

/**
 * DELETE /api/contacts/:id
 * Soft delete a contact
 */
router.delete('/:id', async (req, res) => {
  try {
    const orgId = req.query.org_id || req.user.organizationId;
    const contactId = req.params.id;

    const result = await pool.query(
      `UPDATE contacts
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL
       RETURNING id, name`,
      [contactId, orgId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({ message: 'Contact deleted successfully', contact: result.rows[0] });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: error.message || 'Failed to delete contact' });
  }
});

export default router;
