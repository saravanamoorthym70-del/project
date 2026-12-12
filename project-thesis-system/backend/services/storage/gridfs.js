const crypto = require('crypto');
const mongoose = require('mongoose');

/** Stores files inside MongoDB (GridFS). Works on serverless hosts with no persistent disk. */
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });

exports.save = async (buffer, ext) => {
  const storedName = `${crypto.randomUUID()}.${ext}`;
  await new Promise((resolve, reject) => {
    const up = bucket().openUploadStream(storedName);
    up.on('error', reject);
    up.on('finish', resolve);
    up.end(buffer);
  });
  return storedName;
};
exports.stream = (storedName) => bucket().openDownloadStreamByName(storedName);
exports.remove = async (storedName) => {
  const b = bucket();
  const files = await b.find({ filename: storedName }).toArray();
  await Promise.all(files.map((f) => b.delete(f._id).catch(() => {})));
};
