import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { IReportResult, InterpretationStatus } from '../models';
import { medicalReportRepo } from '../repos';
import { BadRequestError, NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';
import { ExtractedLabReport, llmService } from './llm.service';

const SAFETY_DISCLAIMER =
  'This summary is for educational information only and is not a medical diagnosis, prescription, or treatment recommendation. Values within a reference range do not guarantee overall health, and values outside a reference range require interpretation by a qualified healthcare professional alongside your clinical history.';

const GENERAL_TEST_DEFINITIONS: Record<string, string> = {
  hemoglobin:
    'Hemoglobin is a protein in red blood cells that carries oxygen from the lungs to tissues throughout the body.',
  haemoglobin:
    'Haemoglobin is a protein in red blood cells that carries oxygen from the lungs to tissues throughout the body.',
  'white blood cell':
    'White blood cells (WBC / leukocytes) are part of the immune system that helps respond to infections and inflammation.',
  wbc:
    'White blood cells (WBC) are part of the immune system that helps respond to infections and inflammation.',
  platelet:
    'Platelets are small blood cell fragments involved in normal blood clotting.',
  glucose:
    'Blood glucose measures the level of sugar in the blood at the time of the test, which provides energy to cells.',
  'fasting glucose':
    'Fasting blood glucose measures blood sugar after not eating for a period, often used to assess blood sugar regulation.',
  hba1c:
    'HbA1c reflects average blood sugar levels over roughly the previous 2 to 3 months.',
  cholesterol:
    'Total cholesterol measures the overall amount of cholesterol circulating in the blood.',
  ldl: 'LDL cholesterol is one of the lipoprotein particles that transports cholesterol in the blood.',
  hdl: 'HDL cholesterol is a lipoprotein particle involved in transporting cholesterol back to the liver.',
  creatinine:
    'Creatinine is a waste product from normal muscle activity filtered by the kidneys.',
  alt: 'ALT (alanine aminotransferase) is an enzyme found mainly in liver cells.',
};

export interface DemoSampleReportDefinition {
  sampleKey: 'demo_normal' | 'demo_out_of_range' | 'demo_unclear';
  title: string;
  description: string;
  reportType: string;
  laboratoryName: string;
  reportDate: string;
  rawText: string;
}

export const DEMO_SAMPLE_REPORTS: DemoSampleReportDefinition[] = [
  {
    sampleKey: 'demo_normal',
    title: 'Sample 1 — Routine Blood Panel (Values Within Supplied Ranges)',
    description:
      'Fictional Fixathon demonstration report where all extracted results fall within the laboratory-supplied reference ranges.',
    reportType: 'Complete Blood Count & Fasting Glucose (Demo)',
    laboratoryName: 'Kigali Central Diagnostics Lab (Fictional Demo)',
    reportDate: '2026-11-18',
    rawText: [
      'KIGALI CENTRAL DIAGNOSTICS LAB (FICTIONAL DEMO REPORT)',
      'Report Date: 2026-11-18',
      'Hemoglobin: 14.2 g/dL (Reference Range: 12.0 - 16.0 g/dL)',
      'White Blood Cell Count (WBC): 6.4 x10^9/L (Reference Range: 4.0 - 11.0 x10^9/L)',
      'Platelets: 245 x10^9/L (Reference Range: 150 - 400 x10^9/L)',
      'Fasting Glucose: 88 mg/dL (Reference Range: 70 - 99 mg/dL)',
    ].join('\n'),
  },
  {
    sampleKey: 'demo_out_of_range',
    title: 'Sample 2 — Metabolic & Blood Panel (Values Outside Supplied Ranges)',
    description:
      'Fictional Fixathon demonstration report containing values above and below the printed reference ranges.',
    reportType: 'Complete Blood Count & Metabolic Panel (Demo)',
    laboratoryName: 'Remera Health Diagnostics (Fictional Demo)',
    reportDate: '2026-11-24',
    rawText: [
      'REMERA HEALTH DIAGNOSTICS (FICTIONAL DEMO REPORT)',
      'Report Date: 2026-11-24',
      'Hemoglobin: 10.4 g/dL (Reference Range: 12.0 - 16.0 g/dL)',
      'Fasting Glucose: 138 mg/dL (Reference Range: 70 - 99 mg/dL)',
      'Total Cholesterol: 228 mg/dL (Reference Range: 125 - 200 mg/dL)',
      'Creatinine: 0.9 mg/dL (Reference Range: 0.6 - 1.2 mg/dL)',
    ].join('\n'),
  },
  {
    sampleKey: 'demo_unclear',
    title: 'Sample 3 — Partially Scanned Report (Missing Ranges & Unclear Entries)',
    description:
      'Fictional Fixathon demonstration report showing how MobiCare surfaces uncertainty when reference ranges or units are missing or unreadable.',
    reportType: 'Partial Laboratory Scan (Demo)',
    laboratoryName: 'Unknown Lab (Header Cropped — Fictional Demo)',
    reportDate: '2026-12-01',
    rawText: [
      'PARTIAL LAB PRINTOUT (FICTIONAL DEMO — LOW CLARITY)',
      'ALT: 54 U/L (Reference Range: not printed)',
      'HbA1c: [blurred] % (Reference Range: 4.0 - 5.6 %)',
      'White Blood Cell Count (WBC): 11.8 (Unit missing; Reference Range: not supplied)',
    ].join('\n'),
  },
];

function parseNumericRange(rangeText?: string | null): { min?: number; max?: number } {
  if (!rangeText) return {};
  const match = rangeText.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)/i);
  if (!match) return {};
  const min = Number(match[1]);
  const max = Number(match[2]);
  if (Number.isNaN(min) || Number.isNaN(max)) return {};
  return { min, max };
}

function deterministicCompare(
  numericValue: number | undefined,
  referenceMin: number | undefined,
  referenceMax: number | undefined,
  confidence: 'high' | 'medium' | 'low'
): InterpretationStatus {
  if (confidence === 'low' || numericValue === undefined || Number.isNaN(numericValue)) {
    return 'unclear';
  }
  if (referenceMin === undefined || referenceMax === undefined) {
    return 'range_not_supplied';
  }
  if (numericValue < referenceMin) {
    return 'below_supplied_range';
  }
  if (numericValue > referenceMax) {
    return 'above_supplied_range';
  }
  return 'within_supplied_range';
}

function lookupPlainDefinition(testName: string): string {
  const lower = testName.toLowerCase();
  for (const [key, note] of Object.entries(GENERAL_TEST_DEFINITIONS)) {
    if (lower.includes(key)) {
      return note;
    }
  }
  return `${testName} is a laboratory measurement that a clinician interprets alongside your symptoms and medical history.`;
}

function deterministicParseRawText(rawText: string): ExtractedLabReport {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const tests: ExtractedLabReport['tests'] = [];
  const uncertaintyNotices: string[] = [];
  let laboratoryName: string | null = null;
  let reportDate: string | null = null;

  for (const line of lines) {
    if (!reportDate) {
      const dateMatch = line.match(/date\s*:\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i);
      if (dateMatch) {
        reportDate = dateMatch[1];
        continue;
      }
    }
    if (!laboratoryName && /lab|diagnostics|hospital|clinic/i.test(line) && !line.includes(':')) {
      laboratoryName = line;
      continue;
    }

    // Match pattern like: "Hemoglobin: 14.2 g/dL (Reference Range: 12.0 - 16.0 g/dL)"
    const rowMatch = line.match(/^([^:]{2,60}):\s*([^(]+?)(?:\(([^)]+)\))?$/);
    if (!rowMatch) continue;

    const testName = rowMatch[1].trim();
    if (/^(report date|patient|doctor|sample|date)$/i.test(testName)) continue;

    const valuePart = rowMatch[2].trim();
    const parenPart = rowMatch[3]?.trim() ?? '';

    const isBlurred = /blurred|illegible|unclear|missing|\?/i.test(valuePart);
    const numMatch = valuePart.match(/(-?\d+(?:\.\d+)?)\s*(.*)$/);
    const numericValue = !isBlurred && numMatch ? Number(numMatch[1]) : null;
    const unit = numMatch && numMatch[2] ? numMatch[2].trim() || null : null;

    const rangeNotPrinted = /not printed|not supplied|missing|n\/a/i.test(parenPart);
    const rangeMatch = parenPart.match(/(\d+(?:\.\d+)?\s*[-–to]+\s*\d+(?:\.\d+)?[^;)]*)/i);
    const referenceRangeText = !rangeNotPrinted && rangeMatch ? rangeMatch[1].trim() : null;
    const { min, max } = parseNumericRange(referenceRangeText);

    const confidence: 'high' | 'medium' | 'low' =
      isBlurred || numericValue === null
        ? 'low'
        : !unit || !referenceRangeText
          ? 'medium'
          : 'high';

    if (isBlurred) {
      uncertaintyNotices.push(`The value for "${testName}" appeared unclear or unreadable in the source document.`);
    }
    if (!referenceRangeText) {
      uncertaintyNotices.push(
        `No laboratory reference range was printed for "${testName}". MobiCare will not invent a missing reference range.`
      );
    }
    if (!unit && !isBlurred) {
      uncertaintyNotices.push(`Measurement unit was missing for "${testName}".`);
    }

    tests.push({
      testName,
      extractedValue: valuePart,
      numericValue,
      unit,
      referenceRangeText,
      referenceMin: min ?? null,
      referenceMax: max ?? null,
      extractionConfidence: confidence,
    });
  }

  if (tests.length === 0) {
    uncertaintyNotices.push(
      'No structured laboratory test rows could be confidently parsed from the uploaded document. Please verify document clarity or enter/review values with a healthcare professional.'
    );
  }

  return {
    reportType: 'Laboratory Report',
    laboratoryName,
    reportDate,
    tests,
    uncertaintyNotices,
  };
}

function buildDeterministicExplanation(results: IReportResult[], uncertaintyNotices: string[]) {
  const outsideCount = results.filter(
    (r) =>
      r.interpretationStatus === 'above_supplied_range' ||
      r.interpretationStatus === 'below_supplied_range'
  ).length;
  const withinCount = results.filter(
    (r) => r.interpretationStatus === 'within_supplied_range'
  ).length;
  const unclearCount = results.filter(
    (r) =>
      r.interpretationStatus === 'unclear' || r.interpretationStatus === 'range_not_supplied'
  ).length;

  const enrichedResults = results.map((r) => {
    const baseDef = lookupPlainDefinition(r.testName);
    let statusPhrase = '';
    if (r.interpretationStatus === 'within_supplied_range') {
      statusPhrase = `Your extracted value (${r.extractedValue}) falls within the reference range printed on this report (${r.referenceRangeText}).`;
    } else if (r.interpretationStatus === 'below_supplied_range') {
      statusPhrase = `Your extracted value (${r.extractedValue}) is lower than the reference range printed on this report (${r.referenceRangeText}).`;
    } else if (r.interpretationStatus === 'above_supplied_range') {
      statusPhrase = `Your extracted value (${r.extractedValue}) is higher than the reference range printed on this report (${r.referenceRangeText}).`;
    } else if (r.interpretationStatus === 'range_not_supplied') {
      statusPhrase =
        'No reference range was supplied on the report for this test, so MobiCare cannot compare it against a range.';
    } else {
      statusPhrase =
        'This entry was unclear or incomplete in the document and should be checked directly on the original lab printout.';
    }
    return {
      ...r,
      plainLanguageNote: `${baseDef} ${statusPhrase}`,
    };
  });

  const parts: string[] = [];
  if (results.length === 0) {
    parts.push(
      'MobiCare could not reliably extract structured laboratory test rows from this document.'
    );
  } else {
    parts.push(`MobiCare extracted ${results.length} laboratory test entry(s) from your report.`);
    if (withinCount > 0) {
      parts.push(
        `${withinCount} value(s) fell within the reference range supplied on the report (note: in-range values still require clinical context and do not by themselves confirm overall health).`
      );
    }
    if (outsideCount > 0) {
      parts.push(
        `${outsideCount} value(s) fell outside the reference range supplied on the report. Please review these results with a qualified healthcare professional.`
      );
    }
    if (unclearCount > 0 || uncertaintyNotices.length > 0) {
      parts.push(
        `${unclearCount} item(s) had missing reference ranges, missing units, or unclear text and could not be fully compared.`
      );
    }
  }

  const questionsForDoctor = [
    'What do these results mean in the context of my symptoms, medications, and medical history?',
    ...(outsideCount > 0
      ? [
          'Could you explain the possible reasons for the values that fell outside the laboratory reference range?',
          'Do I need any follow-up laboratory tests or further evaluation?',
        ]
      : ['Are any additional tests or routine follow-ups recommended for me?']),
    ...(unclearCount > 0
      ? ['Could we confirm the original lab copy for the values where units or reference ranges were unclear?']
      : []),
  ];

  return {
    results: enrichedResults,
    plainLanguageSummary: parts.join(' '),
    questionsForDoctor,
  };
}

async function processExtractedReport(
  extracted: ExtractedLabReport
): Promise<{
  results: IReportResult[];
  plainLanguageSummary: string;
  uncertaintyNotices: string[];
  questionsForDoctor: string[];
  processingStatus: 'completed' | 'needs_review';
}> {
  const uncertaintyNotices = [...(extracted.uncertaintyNotices ?? [])];

  // Deterministic range comparison — NEVER trust LLM math alone
  const baseResults: IReportResult[] = extracted.tests.map((t) => {
    const parsedRange = parseNumericRange(t.referenceRangeText);
    const refMin = t.referenceMin ?? parsedRange.min;
    const refMax = t.referenceMax ?? parsedRange.max;
    const numericVal = t.numericValue ?? undefined;

    const status = deterministicCompare(numericVal, refMin, refMax, t.extractionConfidence);

    return {
      testName: t.testName,
      extractedValue: t.extractedValue,
      numericValue: numericVal,
      unit: t.unit ?? undefined,
      referenceRangeText: t.referenceRangeText ?? undefined,
      referenceMin: refMin,
      referenceMax: refMax,
      extractionConfidence: t.extractionConfidence,
      interpretationStatus: status,
    };
  });

  // Try Claude plain-language explanation if configured, else deterministic educational fallback
  const aiExplanation =
    baseResults.length > 0
      ? await llmService.explainLabResults({
          reportType: extracted.reportType,
          results: baseResults.map((r) => ({
            testName: r.testName,
            extractedValue: r.extractedValue,
            unit: r.unit,
            referenceRangeText: r.referenceRangeText,
            interpretationStatus: r.interpretationStatus,
            extractionConfidence: r.extractionConfidence,
          })),
          uncertaintyNotices,
        })
      : null;

  const fallback = buildDeterministicExplanation(baseResults, uncertaintyNotices);

  let finalResults = fallback.results;
  let plainLanguageSummary = fallback.plainLanguageSummary;
  let questionsForDoctor = fallback.questionsForDoctor;

  if (aiExplanation) {
    const noteMap = new Map(
      aiExplanation.testNotes.map((n) => [n.testName.toLowerCase(), n.plainLanguageNote])
    );
    finalResults = fallback.results.map((r) => ({
      ...r,
      plainLanguageNote: noteMap.get(r.testName.toLowerCase()) ?? r.plainLanguageNote,
    }));
    plainLanguageSummary = aiExplanation.plainLanguageSummary;
    if (aiExplanation.questionsForDoctor.length > 0) {
      questionsForDoctor = aiExplanation.questionsForDoctor;
    }
  }

  const hasUncertainty =
    uncertaintyNotices.length > 0 ||
    finalResults.some(
      (r) =>
        r.extractionConfidence === 'low' ||
        r.interpretationStatus === 'unclear' ||
        r.interpretationStatus === 'range_not_supplied'
    );

  return {
    results: finalResults,
    plainLanguageSummary,
    uncertaintyNotices: Array.from(new Set(uncertaintyNotices)),
    questionsForDoctor,
    processingStatus:
      finalResults.length === 0 || hasUncertainty ? 'needs_review' : 'completed',
  };
}

export const reportScannerService = {
  getDemoSamples() {
    return DEMO_SAMPLE_REPORTS.map(({ rawText: _rawText, ...meta }) => meta);
  },

  async scanUploadedFile(
    userId: string,
    file: Express.Multer.File,
    consentGranted: boolean
  ) {
    if (!consentGranted) {
      // Remove uploaded file if user has not granted consent
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      throw new BadRequestError(
        'Explicit user consent (consentGranted=true) is required before processing medical documents.'
      );
    }

    const relativeRef = path.relative(env.uploadDirAbsolute, file.path);

    const reportDoc = await medicalReportRepo.create({
      userId: new Types.ObjectId(userId),
      originalFileName: file.originalname,
      mimeType: file.mimetype,
      fileReference: relativeRef,
      processingStatus: 'processing',
      consentGranted: true,
      safetyDisclaimer: SAFETY_DISCLAIMER,
      isDemoSample: false,
    });

    try {
      let rawText = '';
      let extracted: ExtractedLabReport | null = null;

      if (file.mimetype === 'application/pdf') {
        const buffer = fs.readFileSync(file.path);
        const parsedPdf = await pdfParse(buffer);
        rawText = parsedPdf.text ?? '';
        extracted =
          (await llmService.extractLabReportFromDocument({ rawText })) ??
          deterministicParseRawText(rawText);
      } else if (
        file.mimetype === 'image/jpeg' ||
        file.mimetype === 'image/png' ||
        file.mimetype === 'image/webp'
      ) {
        const base64 = fs.readFileSync(file.path).toString('base64');
        extracted = await llmService.extractLabReportFromDocument({
          imageBase64: base64,
          imageMediaType: file.mimetype,
        });

        if (!extracted) {
          extracted = {
            reportType: 'Image Laboratory Report',
            laboratoryName: null,
            reportDate: null,
            tests: [],
            uncertaintyNotices: [
              'Image OCR requires ANTHROPIC_API_KEY (Claude Vision) or an external OCR service. Configure ANTHROPIC_API_KEY in .env, upload a text-based PDF, or try one of the 3 built-in Fixathon sample reports.',
            ],
          };
        }
      } else {
        throw new BadRequestError('Unsupported document format');
      }

      const processed = await processExtractedReport(extracted);

      const updated = await medicalReportRepo.updateById(reportDoc._id as Types.ObjectId, {
        reportType: extracted.reportType,
        laboratoryName: extracted.laboratoryName ?? undefined,
        reportDate: extracted.reportDate ?? undefined,
        rawExtractedText: rawText || undefined,
        results: processed.results,
        plainLanguageSummary: processed.plainLanguageSummary,
        uncertaintyNotices: processed.uncertaintyNotices,
        questionsForDoctor: processed.questionsForDoctor,
        processingStatus: processed.processingStatus,
        safetyDisclaimer: SAFETY_DISCLAIMER,
      });

      await auditService.log({
        actorId: userId,
        actorRole: 'patient',
        action: 'MEDICAL_REPORT_SCANNED',
        resourceType: 'MedicalReport',
        resourceId: reportDoc._id.toString(),
        metadata: {
          mimeType: file.mimetype,
          extractedCount: processed.results.length,
          processingStatus: processed.processingStatus,
        },
      });

      return updated;
    } catch (err) {
      await medicalReportRepo.updateById(reportDoc._id as Types.ObjectId, {
        processingStatus: 'failed',
        errorMessage: (err as Error).message,
      });
      throw err;
    }
  },

  async scanDemoSample(
    userId: string,
    sampleKey: 'demo_normal' | 'demo_out_of_range' | 'demo_unclear',
    consentGranted: boolean
  ) {
    if (!consentGranted) {
      throw new BadRequestError(
        'Explicit consent (consentGranted=true) is required even when processing demonstration reports.'
      );
    }

    const sample = DEMO_SAMPLE_REPORTS.find((s) => s.sampleKey === sampleKey);
    if (!sample) {
      throw new NotFoundError('Demo sample report not found');
    }

    const extracted =
      (await llmService.extractLabReportFromDocument({ rawText: sample.rawText })) ??
      deterministicParseRawText(sample.rawText);

    const processed = await processExtractedReport(extracted);

    const report = await medicalReportRepo.create({
      userId: new Types.ObjectId(userId),
      originalFileName: `${sample.sampleKey}.txt`,
      mimeType: 'text/plain',
      reportType: sample.reportType,
      laboratoryName: sample.laboratoryName,
      reportDate: sample.reportDate,
      rawExtractedText: sample.rawText,
      consentGranted: true,
      results: processed.results,
      plainLanguageSummary: processed.plainLanguageSummary,
      uncertaintyNotices: processed.uncertaintyNotices,
      questionsForDoctor: processed.questionsForDoctor,
      processingStatus: processed.processingStatus,
      safetyDisclaimer: SAFETY_DISCLAIMER,
      isDemoSample: true,
    });

    await auditService.log({
      actorId: userId,
      actorRole: 'patient',
      action: 'DEMO_MEDICAL_REPORT_SCANNED',
      resourceType: 'MedicalReport',
      resourceId: report._id.toString(),
      metadata: { sampleKey },
    });

    return report;
  },

  async listUserReports(userId: string, page = 1, limit = 20) {
    return medicalReportRepo.listByUser(userId, page, limit);
  },

  async getUserReport(userId: string, reportId: string) {
    const report = await medicalReportRepo.findByIdAndUser(reportId, userId);
    if (!report) {
      throw new NotFoundError('Medical report not found');
    }
    return report;
  },

  async getPrivateFilePath(userId: string, reportId: string) {
    const report = await medicalReportRepo.findByIdAndUser(reportId, userId);
    if (!report || !report.fileReference) {
      throw new NotFoundError('Private report file not found');
    }
    const absPath = path.resolve(env.uploadDirAbsolute, report.fileReference);
    if (!absPath.startsWith(env.uploadDirAbsolute) || !fs.existsSync(absPath)) {
      throw new NotFoundError('Stored file is no longer available');
    }
    return {
      absPath,
      originalFileName: report.originalFileName,
      mimeType: report.mimeType,
    };
  },

  async deleteUserReport(userId: string, reportId: string) {
    const deleted = await medicalReportRepo.deleteByIdAndUser(reportId, userId);
    if (!deleted) {
      throw new NotFoundError('Medical report not found');
    }

    if (deleted.fileReference) {
      const absPath = path.resolve(env.uploadDirAbsolute, deleted.fileReference);
      if (absPath.startsWith(env.uploadDirAbsolute) && fs.existsSync(absPath)) {
        fs.unlinkSync(absPath);
      }
    }

    await auditService.log({
      actorId: userId,
      actorRole: 'patient',
      action: 'MEDICAL_REPORT_DELETED',
      resourceType: 'MedicalReport',
      resourceId: reportId,
    });

    return { deleted: true };
  },
};
