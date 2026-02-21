import { Router, Response } from 'express';
import pool from '../config/database';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import Stripe from 'stripe';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

// Protect all buyer routes
router.use(authenticate);
router.use(authorize('buyer'));

// Get all available kitchens and their menu items
router.get('/kitchens', async (req: AuthRequest, res: Response) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT DISTINCT k.*, u.name as owner_name
      FROM kitchens k
      JOIN users u ON k.user_id = u.id
      WHERE k.is_active = true
      ORDER BY k.name
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching kitchens:', error);
    res.status(500).json({ error: 'Failed to fetch kitchens' });
  }
});

// Get menu items from a kitchen
router.get('/kitchens/:kitchenId/menu', async (req: AuthRequest, res: Response) => {
  try {
    const { kitchenId } = req.params;

    const client = await pool.connect();
    const result = await client.query(
      'SELECT * FROM menu_items WHERE kitchen_id = $1 AND is_available = true',
      [kitchenId]
    );
    client.release();

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching menu:', error);
    res.status(500).json({ error: 'Failed to fetch menu' });
  }
});

// Create order
router.post('/orders', async (req: AuthRequest, res: Response) => {
  try {
    const { items, delivery_address, delivery_phone } = req.body;
    const buyerId = req.user?.id;

    if (!items || items.length === 0 || !delivery_address || !delivery_phone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const client = await pool.connect();

    // Calculate total amount
    let totalAmount = 0;
    for (const item of items) {
      const result = await client.query('SELECT price FROM menu_items WHERE id = $1', [item.menuItemId]);
      if (result.rows.length === 0) {
        client.release();
        return res.status(400).json({ error: 'Invalid menu item' });
      }
      totalAmount += result.rows[0].price * item.quantity;
    }

    // Create order
    const orderResult = await client.query(
      'INSERT INTO orders (buyer_id, total_amount, delivery_address, delivery_phone) VALUES ($1, $2, $3, $4) RETURNING *',
      [buyerId, totalAmount, delivery_address, delivery_phone]
    );

    const order = orderResult.rows[0];

    // Add order items
    for (const item of items) {
      const menuItem = await client.query('SELECT * FROM menu_items WHERE id = $1', [item.menuItemId]);
      await client.query(
        'INSERT INTO order_items (order_id, menu_item_id, kitchen_id, quantity, price) VALUES ($1, $2, $3, $4, $5)',
        [order.id, item.menuItemId, menuItem.rows[0].kitchen_id, item.quantity, menuItem.rows[0].price]
      );
    }

    client.release();

    res.status(201).json(order);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get buyer's orders
router.get('/orders', async (req: AuthRequest, res: Response) => {
  try {
    const buyerId = req.user?.id;

    const client = await pool.connect();
    const result = await client.query(
      'SELECT * FROM orders WHERE buyer_id = $1 ORDER BY created_at DESC',
      [buyerId]
    );
    client.release();

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get order details
router.get('/orders/:orderId', async (req: AuthRequest, res: Response) => {
  try {
    const { orderId } = req.params;
    const buyerId = req.user?.id;

    const client = await pool.connect();

    // Verify order ownership
    const order = await client.query('SELECT * FROM orders WHERE id = $1 AND buyer_id = $2', [orderId, buyerId]);
    if (order.rows.length === 0) {
      client.release();
      return res.status(403).json({ error: 'Forbidden' });
    }

    const items = await client.query(
      'SELECT oi.*, mi.name, mi.description FROM order_items oi JOIN menu_items mi ON oi.menu_item_id = mi.id WHERE oi.order_id = $1',
      [orderId]
    );

    client.release();

    res.json({
      ...order.rows[0],
      items: items.rows,
    });
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({ error: 'Failed to fetch order details' });
  }
});

// Process payment
router.post('/orders/:orderId/pay', async (req: AuthRequest, res: Response) => {
  try {
    const { orderId } = req.params;
    const { stripeTokenId } = req.body;
    const buyerId = req.user?.id;

    const client = await pool.connect();

    // Verify order ownership
    const order = await client.query('SELECT * FROM orders WHERE id = $1 AND buyer_id = $2', [orderId, buyerId]);
    if (order.rows.length === 0) {
      client.release();
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Create Stripe charge
    const charge = await stripe.charges.create({
      amount: Math.round(order.rows[0].total_amount * 100),
      currency: 'usd',
      source: stripeTokenId,
      description: `Order #${orderId} - Queen Kitchen`,
    });

    // Calculate commission (10% goes to admin)
    const adminCommission = order.rows[0].total_amount * 0.1;
    const sellerAmount = order.rows[0].total_amount * 0.9;

    // Record payment
    const paymentResult = await client.query(
      'INSERT INTO payments (order_id, amount, admin_commission, seller_amount, status, transaction_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [orderId, order.rows[0].total_amount, adminCommission, sellerAmount, 'completed', charge.id]
    );

    // Record admin commission
    await client.query(
      'INSERT INTO admin_commissions (payment_id, amount, status) VALUES ($1, $2, $3)',
      [paymentResult.rows[0].id, adminCommission, 'pending']
    );

    // Update order status
    await client.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['paid', orderId]
    );

    client.release();

    res.json({ payment: paymentResult.rows[0], message: 'Payment processed successfully' });
  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({ error: 'Failed to process payment' });
  }
});

export default router;
