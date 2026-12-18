const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadRoot = path.join(__dirname, '..', 'uploads');
const subDirs = ['profiles', 'vehicles', 'chat', 'documents', 'knowledge'];
subDirs.forEach((dir) => {
  const full = path.join(uploadRoot, dir);
  if (!fs.existsSync(full)) fs.mkdirSync(full, { recursive: true });
});

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOC_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  'application/pdf',
  'text/plain',
  'text/markdown',
];

function makeUploader(folder, allowedTypes, maxSizeMB = 5) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, path.join(uploadRoot, folder));
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, unique);
    },
  });

  return multer({
    storage,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!allowedTypes.includes(file.mimetype)) {
        return cb(new Error(`Unsupported file type: ${file.mimetype}`));
      }
      return cb(null, true);
    },
  });
}

module.exports = {
  uploadProfile: makeUploader('profiles', ALLOWED_IMAGE_TYPES, 4),
  uploadVehicleImages: makeUploader('vehicles', ALLOWED_IMAGE_TYPES, 6),
  uploadChatAttachment: makeUploader('chat', ALLOWED_DOC_TYPES, 8),
  uploadDealerDoc: makeUploader('documents', ALLOWED_DOC_TYPES, 8),
  uploadKnowledgeDoc: makeUploader('knowledge', ['text/plain', 'text/markdown', 'application/pdf'], 8),
};
