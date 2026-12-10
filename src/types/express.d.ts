import { AuthUserPayload } from './common';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
      lang?: 'en' | 'fr' | 'rw';
    }
  }
}

export {};
