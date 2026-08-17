require('dotenv').config();
const express = require('express');
const path = require('path');
const { engine } = require('express-handlebars');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const { hbsHelpers } = require('./utils/hbsHelpers');

const isProd = process.env.NODE_ENV === 'production';

// Fail fast on missing critical config in production
if (isProd) {
  const required = ['MONGODB_URI', 'SESSION_SECRET'];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

// Connect to MongoDB
connectDB();

const app = express();

// Required so secure cookies / req.ip work behind Render, Railway, Heroku, Nginx, Cloudflare
app.set('trust proxy', 1);

// Security & Performance
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      connectSrc: ["'self'"],
      formAction: ["'self'", "https://pay.easebuzz.in", "https://testpay.easebuzz.in"],
      frameSrc: ["'self'", "https://pay.easebuzz.in", "https://testpay.easebuzz.in"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());

// Logging
app.use(morgan(isProd ? 'combined' : 'dev'));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(methodOverride('_method'));

// Static files
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: isProd ? '7d' : 0,
}));

// Session
app.use(session({
  name: 'misc.sid',
  secret: process.env.SESSION_SECRET || 'misc-portal-secret-2025',
  resave: false,
  saveUninitialized: false,
  proxy: true,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/misc_portal',
    ttl: 24 * 60 * 60,
    touchAfter: 12 * 3600,
  }),
  cookie: {
    secure: isProd,
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  },
}));

// Flash messages
app.use(flash());

// Handlebars engine
app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views/layouts'),
  partialsDir: path.join(__dirname, 'views/partials'),
  helpers: hbsHelpers,
  runtimeOptions: {
    allowProtoPropertiesByDefault: true,
    allowProtoMethodsByDefault: true,
  },
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// Global template variables middleware
app.use((req, res, next) => {
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  res.locals.error = req.flash('error');
  res.locals.user = req.session.user || null;
  res.locals.userType = req.session.userType || null;
  res.locals.appUrl = process.env.APP_URL || 'http://localhost:3000';
  res.locals.currentYear = new Date().getFullYear();
  next();
});

// Health check endpoint for hosting platforms / uptime monitors
const mongoose = require('mongoose');
app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Brute-force protection on authentication endpoints
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again in 15 minutes.',
  handler: (req, res) => {
    req.flash('error_msg', 'Too many login attempts. Please try again in 15 minutes.');
    res.redirect('/auth/login');
  },
});
app.use('/auth/login', (req, res, next) => (req.method === 'POST' ? loginLimiter(req, res, next) : next()));

// General API/form abuse guard
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
}));

// Routes
app.use('/', require('./routes/public'));
app.use('/auth', require('./routes/auth'));
app.use('/admin', require('./routes/admin'));
app.use('/institution', require('./routes/institution'));
app.use('/student', require('./routes/student'));
app.use('/faculty', require('./routes/faculty'));
app.use('/payment', require('./routes/payment'));

// 404 handler
app.use((req, res) => {
  res.status(404).render('public/404', {
    title: '404 - Page Not Found | MISC Portal',
    layout: 'main',
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack || err);
  if (res.headersSent) return next(err);
  res.status(500).render('public/500', {
    title: '500 - Server Error | MISC Portal',
    layout: 'main',
    error: isProd ? 'Internal Server Error' : err.message,
  });
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`✅ MISC Portal running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

// Crash safety — log instead of dying silently
process.on('unhandledRejection', (reason) => {
  console.error('❌ Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
});

// Graceful shutdown (important for zero-downtime deploys)
const shutdown = (signal) => () => {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(() => {
    mongoose.connection.close(false).finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on('SIGTERM', shutdown('SIGTERM'));
process.on('SIGINT', shutdown('SIGINT'));

module.exports = app;
