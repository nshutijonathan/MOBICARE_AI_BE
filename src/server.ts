import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { contentTranslationService } from './services/contentTranslation.service';

async function bootstrap() {
  await connectDatabase();
  await contentTranslationService.ensureSeed();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[server] MobiCare AI Backend listening on http://localhost:${env.PORT}`);
    console.log(
      `[ai] Mode: ${env.ANTHROPIC_API_KEY ? `Claude (${env.ANTHROPIC_MODEL})` : 'Deterministic fallback (set ANTHROPIC_API_KEY to enable Claude)'}`
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
