import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import assistantRoutes from './routes/assistants.js';
import contactRoutes from './routes/contacts.js';
import callLogRoutes from './routes/callLogs.js';
import reminderRoutes from './routes/reminders.js';
import setupDatabase from './setup-db.js';
import { authenticateToken, validateOrgAccess } from './middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: '.env' });

const app = express();
const PORT = process.env.PORT || 3001;

// Database Connection Pool
let poolConfig;

if (process.env.DATABASE_URL) {
  // Use Railway database connection string
  poolConfig = {
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
  };
} else {
  // Use local database configuration
  poolConfig = {
    user: process.env.DB_USER || 'dhruvsuraj',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'voiceai_db',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 5432,
  };
}

export const pool = new Pool(poolConfig);

// Test database connection and setup tables
pool.query('SELECT NOW()', async (err, res) => {
  if (err) {
    console.error('Database connection error:', err);
    process.exit(1);
  } else {
    console.log('✓ Database connected:', res.rows[0]);

    // Run database setup (creates reminders table if needed)
    try {
      await setupDatabase();
    } catch (error) {
      console.error('Database setup failed:', error);
      // Don't exit - table might already exist
    }
  }
});

// Middleware
// CORS configuration - allow both local development and production frontends
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://localhost:3000',
      'http://localhost:3001',
      process.env.FRONTEND_URL,
      // Vercel frontend URLs
      'https://voiceai-rust.vercel.app',
      /^https:\/\/.*\.vercel\.app$/,
      // Netlify frontend URLs
      'https://darling-madeleine-9de682.netlify.app',
      /^https:\/\/.*\.netlify\.app$/,
    ].filter(Boolean);

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      return callback(null, true);
    }

    // Check if origin is in whitelist
    const isAllowed = allowedOrigins.some(allowedOrigin => {
      if (typeof allowedOrigin === 'string') {
        return origin === allowedOrigin;
      }
      if (allowedOrigin instanceof RegExp) {
        return allowedOrigin.test(origin);
      }
      return false;
    });

    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Public Routes (No authentication required)
app.use('/api/auth', authRoutes);
app.use('/api/reminders', reminderRoutes); // VAPI function calls need public access

// Protected Routes (Require authentication)
app.use('/api/users', authenticateToken, validateOrgAccess, userRoutes);
app.use('/api/assistants', authenticateToken, validateOrgAccess, assistantRoutes);
app.use('/api/contacts', authenticateToken, validateOrgAccess, contactRoutes);
app.use('/api/call-logs', authenticateToken, validateOrgAccess, callLogRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);

  if (err.message === 'Unauthorized') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (err.message === 'Forbidden') {
    return res.status(403).json({ error: 'Forbidden' });
  }

  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  const dbInfo = process.env.DATABASE_URL
    ? 'Railway (Production)'
    : process.env.DB_NAME || 'voiceai_db (Local)';

  console.log(`\n🚀 Grahm Bell Backend Server running on http://localhost:${PORT}`);
  console.log(`📊 Database: ${dbInfo}`);
  console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5174'}\n`);
});
