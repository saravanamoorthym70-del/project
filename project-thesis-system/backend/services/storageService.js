/**
 * Storage facade. STORAGE_DRIVER=disk (default, local/VPS) or gridfs (MongoDB; use on Vercel).
 * To add S3/Cloudinary, create services/storage/<name>.js exporting save/stream/remove and register it here.
 */
const drivers = { disk: () => require('./storage/disk'), gridfs: () => require('./storage/gridfs') };
const current = () => (drivers[process.env.STORAGE_DRIVER] || drivers.disk)();

module.exports = {
  save: (buffer, ext) => current().save(buffer, ext),
  stream: (storedName) => current().stream(storedName),
  remove: (storedName) => current().remove(storedName),
};
