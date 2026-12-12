const SystemConfig = require('../models/SystemConfig');

let cache = null;
let cachedAt = 0;
const TTL = 30 * 1000;

async function getConfig() {
  if (cache && Date.now() - cachedAt < TTL) return cache;
  let doc = await SystemConfig.findOne({ key: 'main' });
  if (!doc) doc = await SystemConfig.create({ key: 'main' });
  cache = doc.toObject();
  cachedAt = Date.now();
  return cache;
}
async function updateConfig(patch) {
  const doc = await SystemConfig.findOneAndUpdate({ key: 'main' }, { $set: patch }, { new: true, upsert: true, runValidators: true });
  cache = doc.toObject();
  cachedAt = Date.now();
  return cache;
}
module.exports = { getConfig, updateConfig };
