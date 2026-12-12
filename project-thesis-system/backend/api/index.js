/* Vercel serverless entry point: wraps the Express app and reuses the MongoDB connection. */
const config = require('../config/env');
const connectDB = require('../config/db');
const app = require('../app');

module.exports = async (req, res) => {
  try {
    config.assertEnv();
    await connectDB(config.mongoUri);
  } catch (e) {
    console.error('Startup failed:', e.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ success: false, message: 'Service unavailable: database or configuration error' }));
  }
  return app(req, res);
};
