require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const { sequelize, connectWithRetry } = require('./config/database');
const { redisClient } = require('./config/redis');
require('./models');
require('./queues/commentQueue');
const logger = require('./utils/logger');

const authMiddleware = require('./middleware/authMiddleware');
const requireRole = require('./middleware/roleMiddleware');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const clientRoutes = require('./routes/client');
const accountRoutes = require('./routes/accounts');
const webhookRoutes = require('./routes/webhook');
const viewRoutes = require('./routes/views');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Trust the Apache reverse proxy in front of this app (sets X-Forwarded-For)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static assets
app.use(express.static(path.join(__dirname, '..', 'public')));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.', code: 429 },
});
app.use('/api', apiLimiter);

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
});

// Dashboard views
app.use('/', viewRoutes);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', authMiddleware, requireRole('superadmin'), adminRoutes);
app.use('/api/client/accounts', authMiddleware, requireRole('client'), accountRoutes);
app.use('/api/client', authMiddleware, requireRole('client'), clientRoutes);
app.use('/api/webhook', webhookRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'CommentBot API is running' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found', code: 404 });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    code: err.status || 500,
  });
});

let server;

async function start() {
  try {
    await connectWithRetry(3, 5000);
    await sequelize.sync();
    logger.info('Database synced successfully.');

    server = app.listen(PORT, () => {
      logger.info(`CommentBot server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
    });
  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

async function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);

  if (server) {
    server.close(() => {
      logger.info('HTTP server closed.');
    });
  }

  try {
    await sequelize.close();
    logger.info('Database connection closed.');
  } catch (error) {
    logger.error(`Error closing database connection: ${error.message}`);
  }

  try {
    await redisClient.quit();
    logger.info('Redis connection closed.');
  } catch (error) {
    logger.error(`Error closing Redis connection: ${error.message}`);
  }

  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();

module.exports = app;
