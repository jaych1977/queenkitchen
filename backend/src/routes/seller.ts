import { Router, Response } from 'express';
import pool from '../config/database';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Protect all seller routes
router.use(authenticate);
router.use(authorize('seller'));

// Create kitchen
router.post('/kitchens', async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, address, phone } = req.body;
    const userId = req.user?.id;

    if (!name || !address) {
      return res.status(400).json({ error: 'Name and address required' });
    }

    const client = await pool.connect();
    const result = await client.query(
      'INSERT INTO kitchens (user_id, name, description, address, phone) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [userId, name, description, address, phone]
    );
    client.release();

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating kitchen:', error);
    res.status(500).json({ error: 'Failed to create kitchen' });
  }
});

// Get seller's kitchen
router.get('/kitchens', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;

    const client = await pool.connect();
    const result = await client.query('SELECT * FROM kitchens WHERE user_id = $1', [userId]);
    client.release();

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching kitchen:', error);
    res.status(500).json({ error: 'Failed to fetch kitchen' });
  }
});

// Update kitchen
router.patch('/kitchens/:kitchenId', async (req: AuthRequest, res: Response) => {
  try {
    const { kitchenId } = req.params;
    const { name, description, address, phone } = req.body;
    const userId = req.user?.id;

    const client = await pool.connect();

    // Verify ownership
    const kitchen = await client.query('SELECT * FROM kitchens WHERE id = $1 AND user_id = $2', [kitchenId, userId]);
    if (kitchen.rows.length === 0) {
      client.release();
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await client.query(
      'UPDATE kitchens SET name = COALESCE($1, name), description = COALESCE($2, description), address = COALESCE($3, address), phone = COALESCE($4, phone), updated_at = CURRENT_TIMESTAMP WHERE id = $5 RETURNING *',
      [name, description, address, phone, kitchenId]
    );
    client.release();

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating kitchen:', error);
    res.status(500).json({ error: 'Failed to update kitchen' });
  }
});

// Add menu item
router.post('/menu-items', async (req: AuthRequest, res: Response) => {
  try {
    const { kitchenId, name, description, price, category } = req.body;
    const userId = req.user?.id;

    if (!kitchenId || !name || !price) {
      return res.status(400).json({ error: 'Kitchen ID, name, and price required' });
    }

    const client = await pool.connect();

    // Verify kitchen ownership
    const kitchen = await client.query('SELECT * FROM kitchens WHERE id = $1 AND user_id = $2', [kitchenId, userId]);
    if (kitchen.rows.length === 0) {
      client.release();
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await client.query(
      'INSERT INTO menu_items (kitchen_id, name, description, price, category) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [kitchenId, name, description, price, category]
    );
    client.release();

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error adding menu item:', error);
    res.status(500).json({ error: 'Failed to add menu item' });
  }
});

// Get menu items
router.get('/menu-items/:kitchenId', async (req: AuthRequest, res: Response) => {
  try {
    const { kitchenId } = req.params;
    const userId = req.user?.id;

    const client = await pool.connect();

    // Verify kitchen ownership
    const kitchen = await client.query('SELECT * FROM kitchens WHERE id = $1 AND user_id = $2', [kitchenId, userId]);
    if (kitchen.rows.length === 0) {
      client.release();
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await client.query('SELECT * FROM menu_items WHERE kitchen_id = $1', [kitchenId]);
    client.release();

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching menu items:', error);
    res.status(500).json({ error: 'Failed to fetch menu items' });
  }
});

// Update menu item
router.patch('/menu-items/:itemId', async (req: AuthRequest, res: Response) => {
  try {
    const { itemId } = req.params;
    const { name, description, price, category, is_available } = req.body;
    const userId = req.user?.id;

    const client = await pool.connect();

    // Verify ownership through kitchen
    const item = await client.query(`
      SELECT mi.* FROM menu_items mi
      JOIN kitchens k ON mi.kitchen_id = k.id
      WHERE mi.id = $1 AND k.user_id = $2
    `, [itemId, userId]);

    if (item.rows.length === 0) {
      client.release();
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await client.query(
      'UPDATE menu_items SET name = COALESCE($1, name), description = COALESCE($2, description), price = COALESCE($3, price), category = COALESCE($4, category), is_available = COALESCE($5, is_available), updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *',
      [name, description, price, category, is_available, itemId]
    );
    client.release();

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating menu item:', error);
    res.status(500).json({ error: 'Failed to update menu item' });
  }
});

// Add bank account
router.post('/bank-account', async (req: AuthRequest, res: Response) => {
  try {
    const { account_holder, account_number, bank_name, ifsc_code } = req.body;
    const userId = req.user?.id;

    if (!account_holder || !account_number || !bank_name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const client = await pool.connect();
    const result = await client.query(
      'INSERT INTO bank_accounts (user_id, account_holder, account_number, bank_name, ifsc_code) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [userId, account_holder, account_number, bank_name, ifsc_code]
    );
    client.release();

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error adding bank account:', error);
    res.status(500).json({ error: 'Failed to add bank account' });
  }
});

// Get bank account
router.get('/bank-account', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;

    const client = await pool.connect();
    const result = await client.query('SELECT * FROM bank_accounts WHERE user_id = $1', [userId]);
    client.release();

    res.json(result.rows[0] || null);
  } catch (error) {
    console.error('Error fetching bank account:', error);
    res.status(500).json({ error: 'Failed to fetch bank account' });
  }
});

export default router;
