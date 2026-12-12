const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const config = require('../../config/env');

const resolve = (storedName) => path.join(config.uploadDir, path.basename(storedName)); // basename blocks traversal

exports.save = async (buffer, ext) => {
  await fsp.mkdir(config.uploadDir, { recursive: true });
  const storedName = `${crypto.randomUUID()}.${ext}`;
  await fsp.writeFile(resolve(storedName), buffer, { mode: 0o600 });
  return storedName;
};
exports.stream = (storedName) => fs.createReadStream(resolve(storedName));
exports.remove = async (storedName) => {
  try { await fsp.unlink(resolve(storedName)); } catch { /* already gone */ }
};
