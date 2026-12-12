const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const config = require('./config/env');
const ApiError = require('./utils/ApiError');
const { globalLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
if (config.trustProxy) app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(cors({
  origin(origin, cb) {
    if (!origin || config.clientOrigins.includes(origin)) return cb(null, true); // no Origin = curl/Thunder Client
    cb(new ApiError(403, 'Origin not allowed by CORS'));
  },
  credentials: true,
  exposedHeaders: ['Content-Disposition'],
}));
if (process.env.NODE_ENV !== 'test') app.use(morgan(config.isProd ? 'combined' : 'dev'));
app.use(globalLimiter);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(mongoSanitize()); // strips $ and . operators from user input

app.get('/', (_req, res) => res.json({ success: true, name: 'Project & Thesis Submission API', health: '/api/health' }));
app.use('/api', require('./routes'));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
