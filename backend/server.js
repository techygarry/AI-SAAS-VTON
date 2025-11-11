import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

// ES6 __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Express app
const app = express();

// ================================
// MIDDLEWARE CONFIGURATION
// ================================

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : ['http://localhost:5173'],
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow images to be embedded cross-origin (frontend dev server)
  crossOriginEmbedderPolicy: false, // relax for dev; avoids COEP issues when loading cross-origin assets
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", 'https://js.stripe.com'],
      imgSrc: ["'self'", "data:", "https:", "http:", "blob:", "http://localhost:5000", "http://localhost:5173"],
      connectSrc: ["'self'", 'https:', 'https://api.stripe.com', 'https://m.stripe.com', 'https://js.stripe.com'],
      frameSrc: ["'self'", 'https://js.stripe.com'],
      fontSrc: ["'self'", 'https:', 'data:'],
    },
  },
}));

// Compression
app.use(compression());

// Logging
const logFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(logFormat));

// ================================
// STRIPE WEBHOOK RAW BODY PARSER
// ================================
// IMPORTANT: This MUST be before express.json() middleware
// Stripe webhooks require raw body for signature verification
import webhookRoutes from './modules/webhooks/webhooks.routes.js';

app.use(
  '/api/webhooks',
  express.raw({ type: 'application/json' }),
  (req, res, next) => {
    req.rawBody = req.body; // Save raw body for webhook verification
    next();
  },
  webhookRoutes
);

// ================================
// BODY PARSERS (after webhook route)
// ================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ================================
// DATABASE CONNECTION
// ================================
import connectDB from './config/database.js';
await connectDB();

// ================================
// INITIALIZE SERVICES
// ================================
import { initializeStripe } from './config/stripe.js';
import { initializeVertexAI, healthCheck as vertexHealthCheck } from './config/vertexAI.js';
import { initializeEmailTransporter } from './config/email.js';

// Initialize Stripe
try {
  initializeStripe();
  console.log('✅ Stripe initialized');
} catch (error) {
  console.error('❌ Stripe initialization failed:', error.message);
}

// Initialize Google Vertex AI
try {
  initializeVertexAI();
  console.log('✅ Google Vertex AI initialized');

  // Perform health check
  const isHealthy = await vertexHealthCheck();
  if (isHealthy) {
    console.log('✅ Vertex AI health check passed');
  } else {
    console.warn('⚠️  Vertex AI health check failed - image generation may not work');
  }
} catch (error) {
  console.error('❌ Vertex AI initialization failed:', error.message);
  console.error('   Make sure GOOGLE_APPLICATION_CREDENTIALS path is correct');
}

// Initialize Email Service
try {
  initializeEmailTransporter();
  console.log('✅ Email service initialized');
} catch (error) {
  console.warn('⚠️  Email service not initialized:', error.message);
}

// ================================
// STATIC FILE SERVING
// ================================
// Serve uploaded images (cache aggressively for faster loads)
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '30d',
    immutable: true,
    setHeaders: (res, filePath) => {
      // Cache control
      res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');

      // CORS headers for images
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');

      // Allow embedding these assets from other origins (e.g., Vite dev server)
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

      // Set proper content type for WebP images
      if (filePath.endsWith('.webp')) {
        res.setHeader('Content-Type', 'image/webp');
      }
    },
  })
);

// ================================
// RATE LIMITING
// ================================
import {
  apiLimiter,
  authLimiter,
  passwordResetLimiter,
  generationLimiter,
  uploadLimiter,
  paymentLimiter,
  adminLimiter,
  whatsappShareLimiter,
  maybeLimiter,
} from './middleware/rateLimiter.js';

// Apply global API rate limiter to all /api routes (toggle via env)
app.use('/api/', maybeLimiter('RATE_LIMIT_API_ENABLED', apiLimiter));

// ================================
// API ROUTES
// ================================

// Import route modules
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/users.routes.js';
import productRoutes from './modules/products/products.routes.js';
import fabricRoutes from './modules/fabrics/fabrics.routes.js';
import styleRoutes from './modules/styles/styles.routes.js';
import customerRoutes from './modules/customers/customers.routes.js';
import generationRoutes from './modules/generations/generations.routes.js';
import subscriptionRoutes from './modules/subscriptions/subscriptions.routes.js';
import sharingRoutes from './modules/sharing/sharing.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import categoryRoutes from './modules/categories/categories.routes.js';

// Mount routes with specific rate limiters

// Auth routes (strict rate limiting)
app.use('/api/auth/login', maybeLimiter('RATE_LIMIT_AUTH_ENABLED', authLimiter));
app.use('/api/auth/signup', maybeLimiter('RATE_LIMIT_AUTH_ENABLED', authLimiter));
app.use('/api/auth/forgot-password', maybeLimiter('RATE_LIMIT_PASSWORD_RESET_ENABLED', passwordResetLimiter));
app.use('/api/auth/reset-password', maybeLimiter('RATE_LIMIT_PASSWORD_RESET_ENABLED', passwordResetLimiter));
app.use('/api/auth', authRoutes);

// User routes
app.use('/api/users', userRoutes);

// Library routes (with upload rate limiting)
app.use('/api/products', maybeLimiter('RATE_LIMIT_UPLOAD_ENABLED', uploadLimiter), productRoutes);
app.use('/api/fabrics', maybeLimiter('RATE_LIMIT_UPLOAD_ENABLED', uploadLimiter), fabricRoutes);
app.use('/api/styles', maybeLimiter('RATE_LIMIT_UPLOAD_ENABLED', uploadLimiter), styleRoutes);
app.use('/api/customers', maybeLimiter('RATE_LIMIT_UPLOAD_ENABLED', uploadLimiter), customerRoutes);
app.use('/api/categories', categoryRoutes);

// Generation routes (with generation rate limiting)
app.use('/api/generations', maybeLimiter('RATE_LIMIT_GENERATION_ENABLED', generationLimiter), generationRoutes);

// Subscription & payment routes
app.use('/api/subscriptions', maybeLimiter('RATE_LIMIT_PAYMENT_ENABLED', paymentLimiter), subscriptionRoutes);

// Sharing routes
app.use('/api/sharing/whatsapp', maybeLimiter('RATE_LIMIT_WHATSAPP_ENABLED', whatsappShareLimiter));
app.use('/api/sharing', sharingRoutes);

// Admin routes
app.use('/api/admin', maybeLimiter('RATE_LIMIT_ADMIN_ENABLED', adminLimiter), adminRoutes);

// ================================
// HEALTH & INFO ENDPOINTS
// ================================

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API info endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'AI Suit Visualization Platform API',
    version: '1.0.0',
    description: 'Backend API for AI-powered suit visualization SAAS platform',
    documentation: '/api-docs',
    health: '/health',
  });
});

// API version info
app.get('/api', (req, res) => {
  res.json({
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      products: '/api/products',
      fabrics: '/api/fabrics',
      styles: '/api/styles',
      customers: '/api/customers',
      generations: '/api/generations',
      subscriptions: '/api/subscriptions',
      sharing: '/api/sharing',
      webhooks: '/api/webhooks',
      admin: '/api/admin',
    },
  });
});

// ================================
// ERROR HANDLING
// ================================

// Import error handler
import errorHandler from './middleware/errorHandler.js';

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
  });
});

// Global error handler (must be last)
app.use(errorHandler);

// ================================
// SERVER STARTUP
// ================================

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log('\n========================================');
  console.log('🚀 AI SUIT PLATFORM SERVER STARTED');
  console.log('========================================');
  console.log(`📍 Port: ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 API URL: http://localhost:${PORT}`);
  console.log(`💚 Health Check: http://localhost:${PORT}/health`);
  console.log('========================================\n');
});

// ================================
// GRACEFUL SHUTDOWN
// ================================

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('\n❌ UNHANDLED PROMISE REJECTION! Shutting down...');
  console.error('Error:', err.name, '-', err.message);
  console.error(err.stack);

  // Close server & exit process
  server.close(() => {
    process.exit(1);
  });

  // Force exit if server doesn't close in 10 seconds
  setTimeout(() => {
    console.error('⏰ Forcing shutdown after timeout');
    process.exit(1);
  }, 10000);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('\n❌ UNCAUGHT EXCEPTION! Shutting down...');
  console.error('Error:', err.name, '-', err.message);
  console.error(err.stack);

  process.exit(1);
});

// Handle SIGTERM signal (e.g., from Docker, Kubernetes)
process.on('SIGTERM', () => {
  console.log('\n👋 SIGTERM received. Shutting down gracefully...');

  server.close(() => {
    console.log('✅ Process terminated');
  });
});

// Handle SIGINT signal (e.g., Ctrl+C)
process.on('SIGINT', () => {
  console.log('\n👋 SIGINT received. Shutting down gracefully...');

  server.close(() => {
    console.log('✅ Process terminated');
  });
});

export default app;
