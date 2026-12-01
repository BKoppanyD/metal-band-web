const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');

const SUBDIRS = {
  covers: path.join(UPLOADS_ROOT, 'covers'),
  audio: path.join(UPLOADS_ROOT, 'audio'),
  videos: path.join(UPLOADS_ROOT, 'videos'),
  merch: path.join(UPLOADS_ROOT, 'merch'),
  gallery: path.join(UPLOADS_ROOT, 'gallery'),
  epk: path.join(UPLOADS_ROOT, 'epk')
};

Object.values(SUBDIRS).forEach((dirPath) => {
  fs.mkdirSync(dirPath, { recursive: true });
});

const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const AUDIO_MIMES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a'
];
const VIDEO_MIMES = ['video/mp4', 'video/webm'];
const EPK_MIMES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'application/zip',
  'application/x-zip-compressed'
];

function createDiskStorage(subdirKey, prefix) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, SUBDIRS[subdirKey]);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '';
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${prefix}-${uniqueSuffix}${ext}`);
    }
  });
}

function createFileFilter(allowedMimes, errorMessage) {
  return (req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const error = new Error(errorMessage);
      error.statusCode = 400;
      cb(error, false);
    }
  };
}

const uploadCover = multer({
  storage: createDiskStorage('covers', 'cover'),
  fileFilter: createFileFilter(
    IMAGE_MIMES,
    'Csak JPG, PNG, WEBP vagy GIF kép tölthető fel borítónak.'
  ),
  limits: { fileSize: 5 * 1024 * 1024 }
});

const uploadAudio = multer({
  storage: createDiskStorage('audio', 'track'),
  fileFilter: createFileFilter(
    AUDIO_MIMES,
    'Csak MP3, WAV, OGG vagy M4A hangfájl tölthető fel.'
  ),
  limits: { fileSize: 25 * 1024 * 1024 }
});

const uploadVideo = multer({
  storage: createDiskStorage('videos', 'hero'),
  fileFilter: createFileFilter(
    VIDEO_MIMES,
    'Csak MP4 vagy WEBM videófájl tölthető fel.'
  ),
  limits: { fileSize: 50 * 1024 * 1024 }
});

const uploadMerch = multer({
  storage: createDiskStorage('merch', 'merch'),
  fileFilter: createFileFilter(
    IMAGE_MIMES,
    'Csak JPG, PNG, WEBP vagy GIF termékkép tölthető fel.'
  ),
  limits: { fileSize: 5 * 1024 * 1024 }
});

const uploadGallery = multer({
  storage: createDiskStorage('gallery', 'gallery'),
  fileFilter: createFileFilter(
    IMAGE_MIMES,
    'A galériába csak JPG, PNG, WEBP vagy GIF képek tölthetők fel.'
  ),
  limits: { fileSize: 8 * 1024 * 1024 }
});

const uploadEpk = multer({
  storage: createDiskStorage('epk', 'epk'),
  fileFilter: createFileFilter(
    EPK_MIMES,
    'Az EPK-ba csak PDF, PNG, SVG, JPG, WEBP vagy ZIP fájl tölthető fel.'
  ),
  limits: { fileSize: 20 * 1024 * 1024 }
});

function removeLocalUpload(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string' || !publicUrl.startsWith('/uploads/')) {
    return;
  }

  const relativePath = publicUrl.replace(/^\/uploads\//, '');
  const resolvedPath = path.resolve(UPLOADS_ROOT, relativePath);

  if (!resolvedPath.startsWith(path.resolve(UPLOADS_ROOT))) {
    return;
  }

  fs.unlink(resolvedPath, (err) => {
    if (err && err.code !== 'ENOENT') {
      console.error('Nem sikerült törölni a helyi fájlt:', err.message);
    }
  });
}

module.exports = {
  UPLOADS_ROOT,
  SUBDIRS,
  uploadCover,
  uploadAudio,
  uploadVideo,
  uploadMerch,
  uploadGallery,
  uploadEpk,
  removeLocalUpload
};