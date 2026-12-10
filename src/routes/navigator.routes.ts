import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { aiNavigatorService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

const chatBodySchema = z.object({
  message: z.string().min(1).max(2000),
  conversationId: z.string().optional(),
  sessionToken: z.string().optional(),
  language: z.enum(['en', 'fr', 'rw']).optional(),
  origin: z.enum(['text', 'voice']).optional(),
  saveTranscript: z.boolean().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

// Public or authenticated conversational navigation
router.post(
  '/chat',
  optionalAuth,
  validate({ body: chatBodySchema }),
  asyncHandler(async (req, res) => {
    const response = await aiNavigatorService.chat(req.body, req.user);
    sendSuccess(res, response);
  })
);

router.get('/suggested-prompts', (_req, res) => {
  sendSuccess(res, {
    prompts: [
      'Find a hospital near me in Kigali',
      'Where can I do a blood test?',
      'I have RSSB health insurance. Which hospitals accept it?',
      'I need a pharmacy that has Amoxicillin',
      'Can you help me understand my laboratory report?',
      'Where can I find an affordable clinic in Gasabo?',
    ],
  });
});

// Authenticated conversation history
router.get(
  '/conversations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const conversations = await aiNavigatorService.listConversations(req.user!.userId);
    sendSuccess(res, { conversations });
  })
);

router.get(
  '/conversations/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = await aiNavigatorService.getConversationWithMessages(
      req.params.id,
      req.user!
    );
    sendSuccess(res, data);
  })
);

export const navigatorRoutes = router;
