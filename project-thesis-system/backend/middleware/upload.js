const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const FileType = require('file-type');
const AdmZip = require('adm-zip');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const config = require('../config/env');
const { ALLOWED_TYPES } = require('../utils/constants');
const { getConfig } = require('../services/configService');

/** Files are held in memory, validated by content, then written under a random name. */
const multerInstance = () =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 5 } });

const safeName = (n) => path.basename(String(n)).replace(/[^\w.\- ()]/g, '_').slice(0, 150);

function scanArchive(buffer) {
  let entries;
  try {
    entries = new AdmZip(buffer).getEntries();
  } catch {
    throw new ApiError(415, 'The archive is corrupt or unreadable');
  }
  if (entries.length > 5000) throw new ApiError(415, 'Archive contains too many entries');
  let total = 0;
  for (const e of entries) {
    const n = e.rawEntryName ? e.rawEntryName.toString() : e.entryName;
    if (n.includes('..') || n.startsWith('/') || n.includes('\\') || /^[a-zA-Z]:/.test(n)) {
      throw new ApiError(415, 'Archive contains unsafe file paths');
    }
    total += e.header.size;
    const ratio = e.header.compressedSize ? e.header.size / e.header.compressedSize : 0;
    if (ratio > 200 && e.header.size > 50 * 1024 * 1024) throw new ApiError(415, 'Archive looks like a decompression bomb');
  }
  if (total > 1024 * 1024 * 1024) throw new ApiError(415, 'Archive expands to more than 1 GB');
}

/** Validates extension allow-list, size, real content type (magic bytes) and archive safety. */
async function inspectFile(file, cfg) {
  const ext = path.extname(file.originalname).slice(1).toLowerCase();
  const name = safeName(file.originalname);
  if (!ext || !ALLOWED_TYPES[ext] || !cfg.allowedExtensions.includes(ext)) {
    throw new ApiError(415, `File type ".${ext || 'unknown'}" is not allowed (${cfg.allowedExtensions.join(', ')})`);
  }
  const maxMB = Math.min(cfg.maxFileSizeMB, config.maxUploadMb);
  if (file.size > maxMB * 1024 * 1024) throw new ApiError(413, `"${name}" exceeds the ${maxMB} MB limit`);
  if (!file.size) throw new ApiError(400, `"${name}" is empty`);
  const detected = await FileType.fromBuffer(file.buffer);
  if (!detected || !ALLOWED_TYPES[ext].includes(detected.ext)) {
    throw new ApiError(415, `"${name}" content does not match its .${ext} extension`);
  }
  if (['zip', 'docx', 'pptx'].includes(detected.ext)) scanArchive(file.buffer);
  file.safeName = name;
  file.extension = ext;
  file.detectedMime = detected.mime;
  file.checksum = crypto.createHash('sha256').update(file.buffer).digest('hex');
}

const fileGuard = asyncHandler(async (req, _res, next) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) return next();
  const cfg = await getConfig();
  for (const f of files) await inspectFile(f, cfg);
  next();
});

module.exports = {
  uploadMany: (field = 'files', max = 5) => multerInstance().array(field, max),
  uploadOne: (field = 'file') => multerInstance().single(field),
  fileGuard,
  inspectFile,
  scanArchive,
};
