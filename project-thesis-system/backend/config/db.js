const mongoose = require('mongoose');
const logger = require('../utils/logger');

let pending = null;

/** Idempotent and cached, so warm serverless invocations reuse the connection. */
module.exports = async function connectDB(uri) {
  if (mongoose.connection.readyState === 1) return;
  if (!pending) {
    mongoose.set('strictQuery', true);
    pending = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: parseInt(process.env.MONGO_POOL_SIZE, 10) || 10,
        // Set AUTO_INDEX=false on serverless hosts and run `npm run sync-indexes` once instead.
        autoIndex: process.env.AUTO_INDEX !== 'false',
      })
      .then(() => logger.info(`MongoDB connected (${mongoose.connection.name})`))
      .catch((e) => { pending = null; throw e; });
  }
  await pending;
};
