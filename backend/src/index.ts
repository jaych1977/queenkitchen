import express, { Express } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './config/database';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import sellerRoutes from './routes/seller';
import buyerRoutes from './routes/buyer';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize database
initDb().catch(err => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/buyer', buyerRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Queen Kitchen server running on port ${PORT}`);
});
