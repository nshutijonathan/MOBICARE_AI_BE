import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { env } from '../config/env';
import { isEmergencyText, matchesIntent } from '../config/intentKeywords';
import { INavigatorContext, NavigatorIntent } from '../models';

export const navigatorClassificationSchema = z.object({
  intent: z.enum([
    'find_facility',
    'check_insurance',
    'find_medicine',
    'understand_report',
    'book_appointment',
    'general_info',
    'treatment_advice',
    'urgent_symptoms',
  ]),
  isUrgentOrEmergency: z.boolean().default(false),
  serviceQuery: z.string().nullable().optional(),
  facilityType: z
    .enum([
      'hospital',
      'clinic',
      'laboratory',
      'pharmacy',
      'specialist_center',
      'maternity',
      'other',
    ])
    .nullable()
    .optional(),
  location: z.string().nullable().optional(),
  insuranceProvider: z.string().nullable().optional(),
  medicineQuery: z.string().nullable().optional(),
  missingInfoQuestion: z.string().nullable().optional(),
});

export type NavigatorClassification = z.infer<typeof navigatorClassificationSchema>;

export const extractedLabReportSchema = z.object({
  reportType: z.string().default('Laboratory Report'),
  laboratoryName: z.string().nullable().optional(),
  reportDate: z.string().nullable().optional(),
  tests: z.array(
    z.object({
      testName: z.string(),
      extractedValue: z.string(),
      numericValue: z.number().nullable().optional(),
      unit: z.string().nullable().optional(),
      referenceRangeText: z.string().nullable().optional(),
      referenceMin: z.number().nullable().optional(),
      referenceMax: z.number().nullable().optional(),
      extractionConfidence: z.enum(['high', 'medium', 'low']).default('medium'),
    })
  ),
  uncertaintyNotices: z.array(z.string()).default([]),
});

export type ExtractedLabReport = z.infer<typeof extractedLabReportSchema>;

export const reportExplanationSchema = z.object({
  plainLanguageSummary: z.string(),
  testNotes: z.array(
    z.object({
      testName: z.string(),
      plainLanguageNote: z.string(),
    })
  ),
  questionsForDoctor: z.array(z.string()),
});

export type ReportExplanation = z.infer<typeof reportExplanationSchema>;

const URGENT_KEYWORDS = [
  'chest pain',
  'cannot breathe',
  "can't breathe",
  'difficulty breathing',
  'shortness of breath',
  'severe bleeding',
  'unconscious',
  'passed out',
  'seizure',
  'stroke',
  'heart attack',
  'suicide',
  'overdose',
  'anaphylaxis',
];

function extractJsonBlock(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }
  return text.trim();
}

function getClient(): Anthropic | null {
  if (!env.ANTHROPIC_API_KEY) {
    return null;
  }
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
}

function heuristicClassify(
  message: string,
  previousContext: INavigatorContext
): NavigatorClassification {
  const lower = message.toLowerCase();

  if (isEmergencyText(lower) || URGENT_KEYWORDS.some((kw) => lower.includes(kw))) {
    return {
      intent: 'urgent_symptoms',
      isUrgentOrEmergency: true,
    };
  }

  if (
    matchesIntent(lower, 'treatment') ||
    /(what should i take|what medicine should|which medicine should|recommend a (medicine|drug)|what do i take|can i take|substitute|instead of|better than|what'?s good for)/i.test(
      lower
    )
  ) {
    return {
      intent: 'treatment_advice',
      isUrgentOrEmergency: false,
      medicineQuery: null,
      missingInfoQuestion: null,
    };
  }

  let intent: NavigatorIntent = previousContext.lastIntent ?? 'find_facility';
  if (matchesIntent(lower, 'report') || /(lab report|test result|scan.*report|understand.*report|pdf|blood result)/i.test(lower)) {
    intent = 'understand_report';
  } else if (matchesIntent(lower, 'medicine') || /(pharmacy|medicine|medication|drug|prescription|amoxicillin|paracetamol|metformin|ibuprofen|deliver)/i.test(lower)) {
    intent = 'find_medicine';
  } else if (matchesIntent(lower, 'appointment') || /(book|appointment|schedule|reserve)/i.test(lower)) {
    intent = 'book_appointment';
  } else if (matchesIntent(lower, 'insurance') || /(insurance|rssb|mutuelle|radiant|sanlam|britam|mmi|accept.*my|cover)/i.test(lower)) {
    intent = 'check_insurance';
  } else if (matchesIntent(lower, 'hospital') || matchesIntent(lower, 'clinic') || matchesIntent(lower, 'laboratory') || matchesIntent(lower, 'doctor') || matchesIntent(lower, 'bloodTest') || matchesIntent(lower, 'nearMe') || /(hospital|clinic|lab|laboratory|doctor|blood test|x-ray|ultrasound|maternity|dental|consultation|near me|affordable)/i.test(lower)) {
    intent = 'find_facility';
  } else if (!previousContext.lastIntent) {
    intent = 'general_info';
  }

  // Extract facilityType
  let facilityType: NavigatorClassification['facilityType'] = null;
  if (matchesIntent(lower, 'laboratory') || /\blaborator(y|ies)\b|\blab\b/i.test(lower)) facilityType = 'laboratory';
  else if (matchesIntent(lower, 'pharmacy') || /\bpharmac(y|ies)\b/i.test(lower)) facilityType = 'pharmacy';
  else if (matchesIntent(lower, 'hospital') || /\bhospital\b/i.test(lower)) facilityType = 'hospital';
  else if (matchesIntent(lower, 'clinic') || /\bclinic\b/i.test(lower)) facilityType = 'clinic';
  else if (/\bmaternity\b/i.test(lower)) facilityType = 'maternity';
  else if (/\bspecialist\b/i.test(lower)) facilityType = 'specialist_center';

  // Extract service keywords
  const servicePatterns: Array<[RegExp, string]> = [
    [/blood\s*test|cbc|complete blood count|hematology|haematology/i, 'blood test'],
    [/malaria/i, 'malaria'],
    [/x-?ray|radiology|imaging/i, 'x-ray'],
    [/ultrasound|sonography/i, 'ultrasound'],
    [/dental|dentist|tooth/i, 'dental'],
    [/maternity|prenatal|antenatal|obstetric/i, 'maternity'],
    [/pediatric|paediatric|child/i, 'pediatric'],
    [/consultation|see a doctor|general doctor|gp\b/i, 'consultation'],
    [/glucose|diabetes|hba1c/i, 'glucose'],
    [/lipid|cholesterol/i, 'cholesterol'],
  ];
  let serviceQuery: string | null = null;
  for (const [regex, label] of servicePatterns) {
    if (regex.test(lower)) {
      serviceQuery = label;
      break;
    }
  }

  // Extract Rwanda/Kigali locations
  const locationMatch = lower.match(
    /\b(kigali|gasabo|kicukiro|nyarugenge|kimihurura|remera|nyamirambo|kacyiru|gisozi|kanombe|huye|musanze|rubavu)\b/i
  );
  const location = locationMatch ? locationMatch[1] : null;

  // Extract insurance providers
  const insuranceMatch = lower.match(
    /\b(rssb|rama|mutuelle|radiant|sanlam|britam|mmi|prime|eden)\b/i
  );
  const insuranceProvider = insuranceMatch ? insuranceMatch[1].toUpperCase() : null;

  // Extract medicine query
  const medicineMatch = lower.match(
    /\b(amoxicillin|paracetamol|acetaminophen|ibuprofen|metformin|amlodipine|omeprazole|artemether|coartem|azithromycin|cetirizine|insulin)\b/i
  );
  const medicineQuery = medicineMatch ? medicineMatch[1] : null;

  return {
    intent,
    isUrgentOrEmergency: false,
    serviceQuery,
    facilityType,
    location,
    insuranceProvider,
    medicineQuery,
    missingInfoQuestion: null,
  };
}

export const llmService = {
  isAiConfigured(): boolean {
    return Boolean(env.ANTHROPIC_API_KEY);
  },

  async classifyNavigatorIntent(
    message: string,
    previousContext: INavigatorContext,
    savedInsuranceName?: string
  ): Promise<NavigatorClassification> {
    // Safety-first deterministic urgent check before calling LLM
    const lower = message.toLowerCase();
    if (isEmergencyText(lower) || URGENT_KEYWORDS.some((kw) => lower.includes(kw))) {
      return {
        intent: 'urgent_symptoms',
        isUrgentOrEmergency: true,
      };
    }

    if (
      matchesIntent(lower, 'treatment') ||
      /(what should i take|what medicine should|which medicine should|recommend a (medicine|drug)|what do i take|can i take|substitute|instead of|better than|what'?s good for)/i.test(
        lower
      )
    ) {
      return {
        intent: 'treatment_advice',
        isUrgentOrEmergency: false,
      };
    }

    const client = getClient();
    if (!client) {
      return heuristicClassify(message, previousContext);
    }

    try {
      const response = await client.messages.create({
        model: env.ANTHROPIC_MODEL,
        max_tokens: 400,
        temperature: 0,
        system: [
          'You are the intent classifier for MobiCare AI (Rwanda healthcare access navigator).',
          'Extract structured search parameters from the user message as strict JSON only.',
          'NEVER invent hospital names, prices, stock, or coverage.',
          'If the user asks what they should take, which medicine is better, or for a substitute, set intent="treatment_advice". Do not name a recommended medicine.',
          'Set isUrgentOrEmergency=true and intent="urgent_symptoms" if the user reports emergency or potentially life-threatening symptoms.',
          'Output JSON matching: { intent, isUrgentOrEmergency, serviceQuery, facilityType, location, insuranceProvider, medicineQuery, missingInfoQuestion }.',
        ].join(' '),
        messages: [
          {
            role: 'user',
            content: JSON.stringify({
              userMessage: message,
              previousContext,
              userSavedInsurance: savedInsuranceName ?? null,
            }),
          },
        ],
      });

      const textBlock = response.content.find((b) => b.type === 'text');
      if (!textBlock || textBlock.type !== 'text') {
        return heuristicClassify(message, previousContext);
      }

      const rawJson = JSON.parse(extractJsonBlock(textBlock.text));
      const parsed = navigatorClassificationSchema.safeParse(rawJson);
      if (!parsed.success) {
        return heuristicClassify(message, previousContext);
      }
      return parsed.data;
    } catch (err) {
      console.warn('[llm] Falling back to heuristic intent classifier:', (err as Error).message);
      return heuristicClassify(message, previousContext);
    }
  },

  async summarizeGroundedResults(params: {
    userMessage: string;
    intent: NavigatorIntent;
    verifiedDataSummary: unknown;
    missingSlotPrompt?: string | null;
    language?: 'en' | 'fr' | 'rw';
  }): Promise<string> {
    const client = getClient();
    if (!client) {
      return '';
    }

    try {
      const response = await client.messages.create({
        model: env.ANTHROPIC_MODEL,
        max_tokens: 450,
        temperature: 0.2,
        system: [
          'You are MobiCare AI, a calm, trustworthy healthcare access navigator for Rwanda.',
          'Summarize ONLY the verified database records provided in the JSON payload.',
          'NEVER invent facilities, prices, stock, coverage, or medical advice.',
          'NEVER diagnose diseases or prescribe treatments.',
          'Clearly mention if listings are marked as fictional Fixathon demo data and remind users to confirm insurance eligibility or availability directly with the facility.',
          'Keep your response concise, plain-language, and structured for mobile readability.',
          `Reply only in ${params.language === 'fr' ? 'French' : params.language === 'rw' ? 'Kinyarwanda' : 'English'}.`,
          'Do not write a diagnosis, a recommended medicine, a disclaimer, or emergency instructions. The app adds those from reviewed text.',
          'The first sentence must be a short spoken summary.',
        ].join(' '),
        messages: [
          {
            role: 'user',
            content: JSON.stringify(params),
          },
        ],
      });

      const textBlock = response.content.find((b) => b.type === 'text');
      return textBlock && textBlock.type === 'text' ? textBlock.text.trim() : '';
    } catch (err) {
      console.warn('[llm] Falling back to deterministic summary:', (err as Error).message);
      return '';
    }
  },

  async extractLabReportFromDocument(params: {
    rawText?: string;
    imageBase64?: string;
    imageMediaType?: 'image/jpeg' | 'image/png' | 'image/webp';
  }): Promise<ExtractedLabReport | null> {
    const client = getClient();
    if (!client) {
      return null;
    }

    try {
      const userContent: Anthropic.MessageParam['content'] = [];
      if (params.imageBase64 && params.imageMediaType) {
        userContent.push({
          type: 'image',
          source: {
            type: 'base64',
            media_type: params.imageMediaType,
            data: params.imageBase64,
          },
        });
      }
      userContent.push({
        type: 'text',
        text: [
          'Extract laboratory test rows from this document into strict JSON.',
          'CRITICAL RULES:',
          '- Only extract values and reference ranges that are explicitly present in the report.',
          '- NEVER invent or guess missing reference ranges (leave referenceRangeText/referenceMin/referenceMax null if absent).',
          '- Mark extractionConfidence as "low" whenever text is blurry, truncated, or ambiguous, and list reasons in uncertaintyNotices.',
          '- JSON format: { "reportType": string, "laboratoryName": string|null, "reportDate": string|null, "tests": [{ "testName": string, "extractedValue": string, "numericValue": number|null, "unit": string|null, "referenceRangeText": string|null, "referenceMin": number|null, "referenceMax": number|null, "extractionConfidence": "high"|"medium"|"low" }], "uncertaintyNotices": string[] }',
          params.rawText ? `\nDocument text:\n${params.rawText}` : '',
        ].join('\n'),
      });

      const response = await client.messages.create({
        model: env.ANTHROPIC_MODEL,
        max_tokens: 1200,
        temperature: 0,
        messages: [{ role: 'user', content: userContent }],
      });

      const textBlock = response.content.find((b) => b.type === 'text');
      if (!textBlock || textBlock.type !== 'text') return null;

      const parsed = extractedLabReportSchema.safeParse(
        JSON.parse(extractJsonBlock(textBlock.text))
      );
      return parsed.success ? parsed.data : null;
    } catch (err) {
      console.warn('[llm] Report extraction via Claude failed:', (err as Error).message);
      return null;
    }
  },

  async explainLabResults(structuredReport: {
    reportType: string;
    results: Array<{
      testName: string;
      extractedValue: string;
      unit?: string;
      referenceRangeText?: string;
      interpretationStatus: string;
      extractionConfidence: string;
    }>;
    uncertaintyNotices: string[];
  }): Promise<ReportExplanation | null> {
    const client = getClient();
    if (!client) {
      return null;
    }

    try {
      const response = await client.messages.create({
        model: env.ANTHROPIC_MODEL,
        max_tokens: 900,
        temperature: 0.2,
        system: [
          'You are an educational medical terminology assistant for MobiCare AI.',
          'CRITICAL CLINICAL SAFETY RULES:',
          '- NEVER diagnose any disease or condition.',
          '- NEVER prescribe medication or recommend treatment.',
          '- NEVER claim the user is healthy simply because values fall within reference ranges.',
          '- NEVER invent missing reference ranges.',
          '- Explain what each test generally measures in plain, calm language and explain how the value compares to the supplied reference range only.',
          '- Suggest practical questions the patient can ask a qualified healthcare professional.',
          '- Return strict JSON: { "plainLanguageSummary": string, "testNotes": [{ "testName": string, "plainLanguageNote": string }], "questionsForDoctor": string[] }.',
        ].join(' '),
        messages: [
          {
            role: 'user',
            content: JSON.stringify(structuredReport),
          },
        ],
      });

      const textBlock = response.content.find((b) => b.type === 'text');
      if (!textBlock || textBlock.type !== 'text') return null;

      const parsed = reportExplanationSchema.safeParse(
        JSON.parse(extractJsonBlock(textBlock.text))
      );
      return parsed.success ? parsed.data : null;
    } catch (err) {
      console.warn('[llm] Report explanation via Claude failed:', (err as Error).message);
      return null;
    }
  },
};
