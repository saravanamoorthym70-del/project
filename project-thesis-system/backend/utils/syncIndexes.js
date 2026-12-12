/* Builds all indexes (including unique constraints). Run once per database: npm run sync-indexes */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('../config/env');
const connectDB = require('../config/db');

(async () => {
  config.assertEnv();
  await connectDB(config.mongoUri);
  fs.readdirSync(path.join(__dirname, '../models')).forEach((f) => require(`../models/${f}`));
  await mongoose.syncIndexes();
  console.log('Indexes synced for:', Object.keys(mongoose.models).join(', '));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
