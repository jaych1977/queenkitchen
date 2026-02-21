import { Router, Response } from 'express';
import pool from '../config/database';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Protect all admin routes
router.use(authenticate);
router.use(authorize('admin'));

// Get all users
router.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT id, email, name, role, is_active FROM users');
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Update user status
router.patch('/users/:userId/status', async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { is_active } = req.body;

    const client = await pool.connect();
    const result = await client.query(
      'UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [is_active, userId]
    );
    client.release();

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// Get all kitchens
router.get('/kitchens', async (req: AuthRequest, res: Response) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT k.*, u.name as owner_name, u.email
      FROM kitchens k
      JOIN users u ON k.user_id = u.id
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching kitchens:', error);
    res.status(500).json({ error: 'Failed to fetch kitchens' });
  }
});

// Activate/deactivate kitchen
router.patch('/kitchens/:kitchenId/status', async (req: AuthRequest, res: Response) => {
  try {
    const { kitchenId } = req.params;
    const { is_active } = req.body;

    const client = await pool.connect();

    // Check if seller has verified bank account
    if (is_active) {
      const kitchen = await client.query(
        'SELECT user_id FROM kitchens WHERE id = $1',
        [kitchenId]
      );

      if (kitchen.rows.length === 0) {
        client.release();
        return res.status(404).json({ error: 'Kitchen not found' });
      }

      const bankAccount = await client.query(
        'SELECT * FROM bank_accounts WHERE user_id = $1 AND is_verified = true',
        [kitchen.rows[0].user_id]
      );

      if (bankAccount.rows.length === 0) {
        client.release();
        return res.status(400).json({ error: 'Seller must have verified bank account to activate kitchen' });
      }
    }

    const result = await client.query(
      'UPDATE kitchens SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [is_active, kitchenId]
    );
    client.release();

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating kitchen status:', error);
    res.status(500).json({ error: 'Failed to update kitchen status' });
  }
});

// Verify bank account
router.patch('/bank-accounts/:accountId/verify', async (req: AuthRequest, res: Response) => {
  try {
    const { accountId } = req.params;

    const client = await pool.connect();
    const result = await client.query(
      'UPDATE bank_accounts SET is_verified = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
      [accountId]
    );
    client.release();

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bank account not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error verifying bank account:', error);
    res.status(500).json({ error: 'Failed to verify bank account' });
  }
});

// Get all bank accounts
router.get('/bank-accounts', async (req: AuthRequest, res: Response) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT ba.*, u.name, u.email
      FROM bank_accounts ba
      JOIN users u ON ba.user_id = u.id
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching bank accounts:', error);
    res.status(500).json({ error: 'Failed to fetch bank accounts' });
  }
});

export default router;
