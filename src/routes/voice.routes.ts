import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../config/env';
import { optionalAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

function unconfigured(kind: 'stt' | 'tts') {
  throw new AppError(
    kind === 'stt'
      ? 'Voice transcription is not configured for this language yet.'
      : 'Voice output is not configured for this language yet.',
    501,
    'VOICE_PROVIDER_UNCONFIGURED'
  );
}

router.post(
  '/transcribe',
  optionalAuth,
  upload.single('audio'),
  asyncHandler(async (req, res) => {
    const language = typeof req.body?.language === 'string' ? req.body.language : 'rw';
    const audio = req.file?.buffer;
    if (!audio?.length) {
      throw new AppError('No audio was received', 400, 'BAD_REQUEST');
    }
    if (!env.VOICE_STT_URL) unconfigured('stt');
    const response = await fetch(env.VOICE_STT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': req.file?.mimetype || 'audio/webm',
        'X-Language': language,
      },
      body: new Uint8Array(audio),
    });
    if (!response.ok) unconfigured('stt');
    const payload = (await response.json()) as { text?: string };
    sendSuccess(res, { text: payload.text || '', language });
  })
);

router.post(
  '/speak',
  optionalAuth,
  validate({ body: z.object({ text: z.string().min(1).max(2000), language: z.enum(['en', 'fr', 'rw']) }) }),
  asyncHandler(async (req, res) => {
    if (!env.VOICE_TTS_URL) unconfigured('tts');
    const response = await fetch(env.VOICE_TTS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    if (!response.ok) unconfigured('tts');
    const audio = Buffer.from(await response.arrayBuffer());
    res.setHeader('Content-Type', response.headers.get('content-type') || 'audio/mpeg');
    res.send(audio);
  })
);

export const voiceRoutes = router;
