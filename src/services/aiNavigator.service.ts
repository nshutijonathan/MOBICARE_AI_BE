import crypto from 'crypto';
import { Types } from 'mongoose';
import { INavigatorContext, NavigatorIntent } from '../models';
import { aiConversationRepo, insuranceRepo, userRepo } from '../repos';
import { AuthUserPayload, FacilityType } from '../types/common';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { facilityService } from './facility.service';
import { insuranceService } from './insurance.service';
import { llmService } from './llm.service';
import { pharmacyService } from './pharmacy.service';

export interface NavigatorChatInput {
  message: string;
  conversationId?: string;
  sessionToken?: string;
  lat?: number;
  lng?: number;
}

const EMERGENCY_RESPONSE =
  'It sounds like you may be describing urgent or potentially serious symptoms. MobiCare AI cannot diagnose conditions or act as an emergency service. Please seek immediate in-person medical care at the nearest hospital emergency department or contact official local emergency medical services right away.';

export const aiNavigatorService = {
  async chat(input: NavigatorChatInput, actor?: AuthUserPayload) {
    // 1. Load or create conversation
    let conversation = input.conversationId
      ? await aiConversationRepo.findConversationById(input.conversationId)
      : null;

    if (conversation && actor && conversation.userId) {
      if (conversation.userId.toString() !== actor.userId && actor.role !== 'admin') {
        throw new ForbiddenError('You do not have access to this conversation');
      }
    }

    const sessionToken = input.sessionToken ?? crypto.randomBytes(12).toString('hex');

    if (!conversation) {
      conversation = await aiConversationRepo.createConversation({
        userId: actor ? new Types.ObjectId(actor.userId) : undefined,
        sessionToken: actor ? undefined : sessionToken,
        title: input.message.slice(0, 80),
        conversationContext: {},
      });
    }

    // Save user message
    await aiConversationRepo.addMessage({
      conversationId: conversation._id as Types.ObjectId,
      sender: 'user',
      message: input.message,
    });

    // 2. Load saved user preferences (location + primary insurance) if authenticated
    let savedInsuranceName: string | undefined;
    let savedCity: string | undefined;
    if (actor) {
      const [user, userInsurances] = await Promise.all([
        userRepo.findById(actor.userId),
        insuranceRepo.findUserInsurances(actor.userId),
      ]);
      savedCity = user?.location?.city;
      const primary = userInsurances.find((i) => i.isPrimary) ?? userInsurances[0];
      if (primary && (primary.insuranceProviderId as any)?.providerName) {
        savedInsuranceName = (primary.insuranceProviderId as any).providerName;
      }
    }

    const prevCtx: INavigatorContext = conversation.conversationContext ?? {};

    // 3. Classify intent & extract structured slots
    const classification = await llmService.classifyNavigatorIntent(
      input.message,
      prevCtx,
      savedInsuranceName
    );

    // 4. Emergency guardrail (Part 11.3)
    if (classification.isUrgentOrEmergency || classification.intent === 'urgent_symptoms') {
      const updatedContext: INavigatorContext = {
        ...prevCtx,
        lastIntent: 'urgent_symptoms',
      };
      await aiConversationRepo.updateContext(conversation._id as Types.ObjectId, updatedContext);

      const emergencyFacilities = await facilityService.searchFacilities({
        facilityType: 'hospital',
        city: classification.location ?? prevCtx.location ?? savedCity ?? 'Kigali',
        lat: input.lat,
        lng: input.lng,
        limit: 3,
      });

      const suggestedActions = [
        {
          type: 'navigate_facilities',
          label: 'View Nearby Hospitals',
          payload: { facilityType: 'hospital' },
        },
      ];

      const assistantMsg = await aiConversationRepo.addMessage({
        conversationId: conversation._id as Types.ObjectId,
        sender: 'assistant',
        message: EMERGENCY_RESPONSE,
        intent: 'urgent_symptoms',
        structuredResults: {
          urgentWarning: true,
          nearbyHospitals: emergencyFacilities.items,
        },
        suggestedActions,
      });

      return {
        conversationId: conversation._id.toString(),
        sessionToken: conversation.sessionToken,
        intent: 'urgent_symptoms' as NavigatorIntent,
        reply: assistantMsg.message,
        context: updatedContext,
        structuredResults: assistantMsg.structuredResults,
        suggestedActions,
        aiMode: llmService.isAiConfigured() ? 'claude' : 'deterministic_fallback',
      };
    }

    // 5. Merge extracted slots with conversational context
    const nextContext: INavigatorContext = {
      lastIntent: classification.intent,
      serviceQuery: classification.serviceQuery ?? prevCtx.serviceQuery,
      facilityType: classification.facilityType ?? prevCtx.facilityType,
      location: classification.location ?? prevCtx.location ?? savedCity,
      insuranceProvider:
        classification.insuranceProvider ?? prevCtx.insuranceProvider ?? savedInsuranceName,
      medicineQuery: classification.medicineQuery ?? prevCtx.medicineQuery,
      pendingSlots: [],
    };

    let structuredResults: Record<string, unknown> = {};
    let suggestedActions: Array<{
      type: string;
      label: string;
      payload?: Record<string, unknown>;
    }> = [];
    let fallbackReply = '';
    let missingSlotPrompt: string | null = null;

    // 6. Execute grounded backend database functions based on intent
    if (classification.intent === 'understand_report') {
      structuredResults = {
        module: 'report_scanner',
        supportedFormats: ['PDF', 'JPEG', 'PNG', 'WEBP'],
      };
      suggestedActions = [
        { type: 'open_report_scanner', label: 'Upload Laboratory Report' },
        { type: 'try_demo_report', label: 'Try Sample Lab Report (Demo)' },
      ];
      fallbackReply =
        'You can upload your laboratory report (PDF or photo) in the AI Medical Report Scanner. MobiCare will extract test values, compare them strictly against the reference ranges printed on your report, explain terminology in plain language, and prepare questions to discuss with a qualified healthcare professional.';
    } else if (classification.intent === 'find_medicine') {
      const medSearch = await pharmacyService.searchMedicines({
        q: nextContext.medicineQuery,
        inStockOnly: false,
      });

      if (!nextContext.medicineQuery) {
        missingSlotPrompt =
          'Which medicine are you looking for? You can share the medicine name or upload your prescription in Medicine Discovery.';
        nextContext.pendingSlots = ['medicineQuery'];
      }

      structuredResults = {
        module: 'medicine_discovery',
        query: nextContext.medicineQuery ?? null,
        medicines: medSearch.medicines.slice(0, 5),
        safetyNotice: medSearch.safetyNotice,
      };
      suggestedActions = [
        {
          type: 'open_medicine_discovery',
          label: 'Compare Pharmacy Prices',
          payload: { q: nextContext.medicineQuery ?? '' },
        },
      ];

      if (missingSlotPrompt) {
        fallbackReply = `${missingSlotPrompt} I also listed ${medSearch.medicines.length} sample medicines currently tracked across participating demonstration pharmacies.`;
      } else if (medSearch.medicines.length > 0) {
        const count = medSearch.medicines.reduce((acc, m) => acc + m.pharmacyListings.length, 0);
        fallbackReply = `I found ${medSearch.medicines.length} matching medicine record(s) with ${count} participating pharmacy listing(s) for "${nextContext.medicineQuery}". Remember that demo stock and pricing are fictional and require confirmation from the pharmacy—prescription medicines also require valid prescription verification.`;
      } else {
        fallbackReply = `I could not find "${nextContext.medicineQuery}" in our current participating pharmacy listings. Please check the spelling or contact a licensed pharmacy directly.`;
      }
    } else if (classification.intent === 'check_insurance') {
      if (!nextContext.insuranceProvider) {
        const { providers } = await insuranceService.listProviders();
        missingSlotPrompt =
          'Which insurance provider or scheme do you have (for example RSSB/RAMA, Mutuelle de Santé, Radiant, Sanlam, or MMI)?';
        nextContext.pendingSlots = ['insuranceProvider'];
        structuredResults = {
          module: 'insurance_matching',
          availableProviders: providers,
        };
        suggestedActions = [
          { type: 'open_insurance_profile', label: 'Set My Insurance Provider' },
        ];
        fallbackReply = `${missingSlotPrompt} Once you share your provider, I can filter participating facilities and display available service coverage and verification notices.`;
      } else {
        try {
          const [matchResult, facilitySearch] = await Promise.all([
            insuranceService.matchFacilitiesByInsurance({
              insuranceName: nextContext.insuranceProvider,
              serviceQuery: nextContext.serviceQuery,
              city: nextContext.location,
            }),
            facilityService.searchFacilities({
              service: nextContext.serviceQuery,
              city: nextContext.location,
              insuranceName: nextContext.insuranceProvider,
              lat: input.lat,
              lng: input.lng,
              limit: 6,
            }),
          ]);
          structuredResults = {
            module: 'insurance_matching',
            provider: matchResult.provider,
            matches: matchResult.matches.slice(0, 6),
            facilities: facilitySearch.items,
            coverageDisclaimer: matchResult.coverageDisclaimer,
          };
          suggestedActions = [
            {
              type: 'open_insurance_matching',
              label: `Filter by ${matchResult.provider.providerName}`,
              payload: {
                insuranceProviderId: matchResult.provider._id,
                service: nextContext.serviceQuery,
              },
            },
            {
              type: 'open_appointment_request',
              label: 'Request an Appointment',
            },
          ];
          fallbackReply =
            matchResult.matches.length > 0
              ? `I found ${matchResult.matches.length} participating demonstration facility record(s) linked to ${matchResult.provider.providerName}${
                  nextContext.serviceQuery ? ` for "${nextContext.serviceQuery}"` : ''
                }. Please note that network participation does not guarantee every service or individual claim is covered—always confirm eligibility and prior authorisation with the facility.`
              : `No facilities in our current directory matched ${matchResult.provider.providerName} with your filters. Try broadening the city or service.`;
        } catch {
          const { providers } = await insuranceService.listProviders();
          structuredResults = {
            module: 'insurance_matching',
            availableProviders: providers,
          };
          fallbackReply = `I could not match "${nextContext.insuranceProvider}" to a listed insurance provider. Here are the providers currently available in our demonstration directory.`;
        }
      }
    } else if (
      classification.intent === 'find_facility' ||
      classification.intent === 'book_appointment'
    ) {
      const mentionsInsuranceGeneric =
        /\bmy insurance\b|\bhave insurance\b|\bhealth insurance\b/i.test(input.message) &&
        !nextContext.insuranceProvider;

      if (mentionsInsuranceGeneric) {
        missingSlotPrompt =
          'Which insurance provider do you use so I can filter participating facilities accurately?';
        nextContext.pendingSlots = ['insuranceProvider'];
      }

      const searchResult = await facilityService.searchFacilities({
        service: nextContext.serviceQuery,
        facilityType: nextContext.facilityType as FacilityType | undefined,
        city: nextContext.location,
        insuranceName: nextContext.insuranceProvider,
        lat: input.lat,
        lng: input.lng,
        limit: 6,
      });

      structuredResults = {
        module: 'facility_discovery',
        appliedSearch: {
          service: nextContext.serviceQuery ?? null,
          facilityType: nextContext.facilityType ?? null,
          location: nextContext.location ?? null,
          insuranceProvider: nextContext.insuranceProvider ?? null,
        },
        facilities: searchResult.items,
        total: searchResult.pagination.total,
        verificationNotice: searchResult.verificationNotice,
      };

      suggestedActions = [
        {
          type: 'open_facility_discovery',
          label: 'Explore All Matching Facilities',
          payload: {
            service: nextContext.serviceQuery,
            facilityType: nextContext.facilityType,
            city: nextContext.location,
            insuranceName: nextContext.insuranceProvider,
          },
        },
      ];

      if (searchResult.items.length > 0) {
        suggestedActions.push({
          type: 'open_appointment_request',
          label: 'Request an Appointment',
          payload: { facilityId: searchResult.items[0]._id },
        });
      }

      if (searchResult.items.length > 0) {
        const names = searchResult.items
          .slice(0, 3)
          .map((f) => f.facilityName)
          .join(', ');
        fallbackReply = `I found ${searchResult.pagination.total} demonstration facility record(s)${
          nextContext.serviceQuery ? ` offering "${nextContext.serviceQuery}"` : ''
        }${nextContext.location ? ` in ${nextContext.location}` : ''}${
          nextContext.insuranceProvider ? ` linked with ${nextContext.insuranceProvider}` : ''
        }, including ${names}.${
          missingSlotPrompt ? ` ${missingSlotPrompt}` : ''
        } All sample records are marked as fictional demo data—please verify availability and coverage directly with the facility.`;
      } else {
        fallbackReply = `I didn't find any facilities matching all of those criteria${
          nextContext.insuranceProvider ? ` (${nextContext.insuranceProvider})` : ''
        }. Try clearing a filter or telling me your preferred district in Kigali.`;
      }
    } else {
      // general_info
      suggestedActions = [
        { type: 'open_facility_discovery', label: 'Find a Hospital or Lab' },
        { type: 'open_insurance_profile', label: 'Check Insurance Compatibility' },
        { type: 'open_medicine_discovery', label: 'Search Medicines' },
        { type: 'open_report_scanner', label: 'Scan a Lab Report' },
      ];
      fallbackReply =
        'I can help you find healthcare facilities or laboratories, check insurance compatibility, compare reported medicine prices at participating pharmacies, request appointments, or explain a laboratory report in plain language. What healthcare service are you looking for today?';
    }

    // 7. Optionally enhance reply wording with Claude grounded strictly in verified DB payload
    const aiSummary = await llmService.summarizeGroundedResults({
      userMessage: input.message,
      intent: classification.intent,
      verifiedDataSummary: structuredResults,
      missingSlotPrompt,
    });

    const finalReply = aiSummary || fallbackReply;

    // 8. Persist updated conversation state & assistant message
    await aiConversationRepo.updateContext(conversation._id as Types.ObjectId, nextContext);
    const assistantMsg = await aiConversationRepo.addMessage({
      conversationId: conversation._id as Types.ObjectId,
      sender: 'assistant',
      message: finalReply,
      intent: classification.intent,
      structuredResults,
      suggestedActions,
    });

    return {
      conversationId: conversation._id.toString(),
      sessionToken: conversation.sessionToken,
      intent: classification.intent,
      reply: assistantMsg.message,
      context: nextContext,
      structuredResults,
      suggestedActions,
      aiMode: llmService.isAiConfigured() ? 'claude' : 'deterministic_fallback',
    };
  },

  async listConversations(userId: string) {
    return aiConversationRepo.listConversationsByUser(userId);
  },

  async getConversationWithMessages(conversationId: string, actor: AuthUserPayload) {
    const conversation = await aiConversationRepo.findConversationById(conversationId);
    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }
    if (
      conversation.userId &&
      conversation.userId.toString() !== actor.userId &&
      actor.role !== 'admin'
    ) {
      throw new ForbiddenError('You do not have access to this conversation');
    }
    const messages = await aiConversationRepo.getMessages(conversationId);
    return { conversation, messages };
  },
};
