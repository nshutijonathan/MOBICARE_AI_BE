import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { env } from '../config/env';
import { BadRequestError } from '../utils/errors';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function ensureSubdir(subdir: string): string {
  const target = path.join(env.uploadDirAbsolute, subdir);
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }
  return target;
}

export function createPrivateUpload(subdir: 'reports' | 'prescriptions') {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, ensureSubdir(subdir));
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.bin';
      const uniqueName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: env.maxUploadBytes,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(
          new BadRequestError(
            'Unsupported file format. Upload a PDF, JPEG, PNG, or WEBP file.'
          )
        );
      }
      cb(null, true);
    },
  });
}

export const uploadMedicalReport = createPrivateUpload('reports');
export const uploadPrescription = createPrivateUpload('prescriptions');
