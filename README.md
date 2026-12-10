# MobiCare AI

## Medicines and delivery demo

The medicine flow uses the same API and database as the rest of MobiCare. Pharmacies, stock, and prices are fictional demo records.

1. Start MongoDB, then in `MOBICARE_AI_BE` run `npm run dev`.
2. In `MOBICARE_AI_FE` run `npm run dev` and open http://localhost:5173/.
3. `VITE_DEMO_MODE=true` shows the Demo controls panel. The API allows those controls in development.
4. If the rider account is missing, run `npx tsx src/seed/ensureDeliveryDemo.ts` from `MOBICARE_AI_BE`. A full `npm run seed` also includes it, and replaces the database.

Demo accounts use the password printed by the seed script:

- Patient: `patient@demo.mobicare.rw`
- Pharmacy: `pharmacy@demo.mobicare.rw` (GreenLeaf)
- Rider: `rider@demo.mobicare.rw`

From Medicines, search Paracetamol, compare pharmacies, and send a delivery order. Use Demo controls to open the pharmacy desk, send a quote, then advance the rider along the route. The patient tracking page updates every few seconds. The handover code is shown only to the patient. Riders do not see the medicine name.

## Languages

The app speaks English, French, and Kinyarwanda. English is the fallback. A person’s saved `preferredLanguage` wins, then the browser language stored in `mobicare_lang`, then the browser language, then English. In development, `?lang=fr` or `?lang=rw` overrides that for a quick check.

To add a language such as Swahili:

1. Copy `MOBICARE_AI_FE/src/locales/en` to `src/locales/sw`.
2. Translate each JSON file. Keep the same keys. Use interpolation (`{{name}}`) and plural suffixes (`_one`, `_other`).
3. Register `sw` in `src/i18n/index.ts` (`APP_LANGS` and `resources`).
4. Add `sw` to the user `preferredLanguage` enum on the API.
5. Add keyword lists in `MOBICARE_AI_BE/src/config/intentKeywords.ts` and `MOBICARE_AI_FE/src/lib/intentKeywords.ts`.
6. Add service, category, and facility-type rows to `contentTranslation.service.ts`. Facility names, people’s names, and medicine brand names stay as stored.
7. Run `npm run i18n:check` in `MOBICARE_AI_FE`.

French and Kinyarwanda still need a native-speaker review. See `MOBICARE_AI_FE/src/locales/REVIEW.md`. The emergency message and the “we don’t diagnose” lines are at the top of that list.

## Voice

The assistant picks a speech engine from the language and the browser:

- English and French use the browser Web Speech API for listening and speaking when it exists (`en-US`, `fr-FR`).
- Kinyarwanda, and any browser without Web Speech, sends a short recording to `POST /api/v1/voice/transcribe` and asks `POST /api/v1/voice/speak` for audio.
- Those routes do nothing until `VOICE_STT_URL` and `VOICE_TTS_URL` point at a provider that supports the language. No speech API key is stored in the frontend. Audio is not saved.
- If neither engine can speak a language, the reply stays on screen and the app says so once.

Saying yes, oui, or yego only confirms the card that is already open. An emergency phrase in any of the three languages stops that and shows the fixed emergency text plus nearby hospitals.

