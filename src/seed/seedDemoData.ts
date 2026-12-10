/**
 * MobiCare AI — Fictional Kigali Fixathon Demonstration Data Seeder
 *
 * IMPORTANT (Part 10 of MobiCare_AI_Master_Build_Prompt.md):
 * Every facility, insurance network link, pharmacy listing, stock quantity,
 * and price seeded here is FICTIONAL demonstration data (`isDemo: true`,
 * `verificationStatus: 'demo'`). Never present these records as live
 * institutional integrations or verified real-world coverage.
 */

import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import {
  AIConversationModel,
  AIMessageModel,
  AppointmentModel,
  DeliveryZoneModel,
  FacilityInsuranceModel,
  FacilityModel,
  FacilityServiceModel,
  InsuranceProviderModel,
  MedicineModel,
  MedicineRequestModel,
  PharmacyInventoryModel,
  PharmacyModel,
  RiderModel,
  ServiceModel,
  UserInsuranceModel,
  UserModel,
} from '../models';

const STANDARD_HOURS = [
  { day: 'mon' as const, open: '08:00', close: '18:00' },
  { day: 'tue' as const, open: '08:00', close: '18:00' },
  { day: 'wed' as const, open: '08:00', close: '18:00' },
  { day: 'thu' as const, open: '08:00', close: '18:00' },
  { day: 'fri' as const, open: '08:00', close: '18:00' },
  { day: 'sat' as const, open: '08:30', close: '14:00' },
  { day: 'sun' as const, open: '00:00', close: '00:00', isClosed: true },
];

async function seed() {
  await connectDatabase();
  console.log('[seed] Clearing existing demo collections...');

  await Promise.all([
    UserModel.deleteMany({}),
    InsuranceProviderModel.deleteMany({}),
    UserInsuranceModel.deleteMany({}),
    FacilityModel.deleteMany({}),
    ServiceModel.deleteMany({}),
    FacilityServiceModel.deleteMany({}),
    FacilityInsuranceModel.deleteMany({}),
    PharmacyModel.deleteMany({}),
    MedicineModel.deleteMany({}),
    PharmacyInventoryModel.deleteMany({}),
    AppointmentModel.deleteMany({}),
    MedicineRequestModel.deleteMany({}),
    AIConversationModel.deleteMany({}),
    AIMessageModel.deleteMany({}),
  ]);

  // 1. Services Catalog
  const services = await ServiceModel.insertMany([
    {
      serviceName: 'General Medical Consultation',
      slug: 'general-consultation',
      category: 'consultation',
      description: 'Outpatient consultation with a general practitioner.',
      keywords: ['doctor', 'gp', 'consultation', 'checkup', 'general medicine'],
    },
    {
      serviceName: 'Complete Blood Count (Blood Test)',
      slug: 'complete-blood-count',
      category: 'laboratory',
      description: 'Standard hematology panel measuring red cells, white cells, hemoglobin, and platelets.',
      keywords: ['blood test', 'cbc', 'hematology', 'hemoglobin', 'lab test'],
    },
    {
      serviceName: 'Malaria Diagnostic Test',
      slug: 'malaria-test',
      category: 'laboratory',
      description: 'Rapid diagnostic or microscopy laboratory test for malaria.',
      keywords: ['malaria', 'blood smear', 'rapid test', 'fever'],
    },
    {
      serviceName: 'Fasting Blood Glucose Test',
      slug: 'fasting-blood-glucose',
      category: 'laboratory',
      description: 'Laboratory measurement of blood glucose after fasting.',
      keywords: ['glucose', 'blood sugar', 'diabetes', 'blood test'],
    },
    {
      serviceName: 'Chest X-Ray Imaging',
      slug: 'chest-x-ray',
      category: 'imaging',
      description: 'Diagnostic chest radiography performed by radiology staff.',
      keywords: ['x-ray', 'xray', 'radiology', 'imaging', 'chest'],
    },
    {
      serviceName: 'Obstetric & Abdominal Ultrasound',
      slug: 'ultrasound',
      category: 'imaging',
      description: 'Diagnostic ultrasound imaging for maternity or abdominal evaluation.',
      keywords: ['ultrasound', 'sonography', 'scan', 'imaging', 'prenatal'],
    },
    {
      serviceName: 'Maternal & Prenatal Care',
      slug: 'maternal-prenatal-care',
      category: 'maternity',
      description: 'Antenatal checkups and maternal health follow-up.',
      keywords: ['maternity', 'prenatal', 'antenatal', 'pregnancy', 'obstetrics'],
    },
    {
      serviceName: 'Dental Checkup & Cleaning',
      slug: 'dental-checkup',
      category: 'dental',
      description: 'Routine oral examination and dental prophylaxis.',
      keywords: ['dental', 'dentist', 'tooth', 'oral health'],
    },
    {
      serviceName: 'Pediatric Consultation',
      slug: 'pediatric-consultation',
      category: 'specialist',
      description: 'Outpatient consultation for infants, children, and adolescents.',
      keywords: ['pediatric', 'paediatric', 'child', 'children', 'baby'],
    },
  ]);

  const serviceBySlug = new Map(services.map((s) => [s.slug, s]));

  // 2. Fictional Insurance Providers
  const providers = await InsuranceProviderModel.insertMany([
    {
      providerName: 'RSSB / RAMA (Demo)',
      shortCode: 'RSSB',
      description: 'Fictional demonstration profile representing public employee medical insurance.',
      schemes: ['RAMA Standard (Demo)', 'RSSB Medical (Demo)'],
      contactInformation: {
        phone: '+250 788 000 101 (Demo)',
        email: 'demo-rssb@example.invalid',
      },
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      providerName: 'Mutuelle de Santé (Demo)',
      shortCode: 'MUTUELLE',
      description: 'Fictional demonstration profile representing community-based health insurance.',
      schemes: ['CBHI Standard (Demo)'],
      contactInformation: {
        phone: '+250 788 000 102 (Demo)',
        email: 'demo-mutuelle@example.invalid',
      },
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      providerName: 'Radiant Health Insurance (Demo)',
      shortCode: 'RADIANT',
      description: 'Fictional demonstration private medical insurance scheme.',
      schemes: ['Radiant Silver (Demo)', 'Radiant Gold (Demo)'],
      contactInformation: {
        phone: '+250 788 000 103 (Demo)',
        email: 'demo-radiant@example.invalid',
      },
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      providerName: 'Sanlam Health Rwanda (Demo)',
      shortCode: 'SANLAM',
      description: 'Fictional demonstration private health insurance scheme.',
      schemes: ['Sanlam Essential (Demo)', 'Sanlam Executive (Demo)'],
      contactInformation: {
        phone: '+250 788 000 104 (Demo)',
        email: 'demo-sanlam@example.invalid',
      },
      verificationStatus: 'demo',
      isDemo: true,
    },
  ]);

  const providerByCode = new Map(providers.map((p) => [p.shortCode, p]));

  // 3. Fictional Kigali Healthcare Facilities
  const facilities = await FacilityModel.insertMany([
    {
      facilityName: 'Kigali Horizon General Hospital (Fictional Demo)',
      facilityType: 'hospital',
      description:
        'Fictional multi-specialty referral hospital in Gasabo offering consultations, laboratory testing, imaging, and maternity services.',
      address: 'KG 14 Ave, Kimihurura, Gasabo, Kigali',
      city: 'Kigali',
      district: 'Gasabo',
      country: 'Rwanda',
      location: { type: 'Point', coordinates: [30.0888, -1.9536] },
      phone: '+250 788 000 201 (Demo)',
      email: 'contact@kigali-horizon-demo.invalid',
      operatingHours: STANDARD_HOURS,
      is24Hours: true,
      verificationStatus: 'demo',
      dataSourceNote: 'Fictional Fixathon demonstration facility — not a real hospital.',
      isDemo: true,
    },
    {
      facilityName: 'Nyarugenge Community Hospital (Fictional Demo)',
      facilityType: 'hospital',
      description:
        'Fictional community-focused hospital in Nyarugenge offering affordable outpatient care, basic lab tests, and maternity support.',
      address: 'KN 3 Rd, Nyarugenge, Kigali',
      city: 'Kigali',
      district: 'Nyarugenge',
      country: 'Rwanda',
      location: { type: 'Point', coordinates: [30.0588, -1.9441] },
      phone: '+250 788 000 202 (Demo)',
      email: 'info@nyarugenge-community-demo.invalid',
      operatingHours: STANDARD_HOURS,
      is24Hours: true,
      verificationStatus: 'demo',
      dataSourceNote: 'Fictional Fixathon demonstration facility — not a real hospital.',
      isDemo: true,
    },
    {
      facilityName: 'Kigali Central Diagnostics Lab (Fictional Demo)',
      facilityType: 'laboratory',
      description:
        'Fictional diagnostic laboratory in Remera specializing in hematology, clinical chemistry, malaria testing, and metabolic panels.',
      address: 'KG 11 Ave, Remera, Gasabo, Kigali',
      city: 'Kigali',
      district: 'Gasabo',
      country: 'Rwanda',
      location: { type: 'Point', coordinates: [30.1127, -1.9579] },
      phone: '+250 788 000 203 (Demo)',
      email: 'lab@kigali-central-diag-demo.invalid',
      operatingHours: STANDARD_HOURS,
      is24Hours: false,
      verificationStatus: 'demo',
      dataSourceNote: 'Fictional Fixathon demonstration laboratory — not a real lab.',
      isDemo: true,
    },
    {
      facilityName: 'Kicukiro Family Wellness Clinic (Fictional Demo)',
      facilityType: 'clinic',
      description:
        'Fictional neighborhood outpatient clinic offering general consultations, pediatrics, dental checkups, and rapid lab screening.',
      address: 'KK 15 Rd, Kicukiro Centre, Kigali',
      city: 'Kigali',
      district: 'Kicukiro',
      country: 'Rwanda',
      location: { type: 'Point', coordinates: [30.1032, -1.9866] },
      phone: '+250 788 000 204 (Demo)',
      email: 'care@kicukiro-wellness-demo.invalid',
      operatingHours: STANDARD_HOURS,
      is24Hours: false,
      verificationStatus: 'demo',
      dataSourceNote: 'Fictional Fixathon demonstration clinic — not a real clinic.',
      isDemo: true,
    },
    {
      facilityName: 'GreenLeaf Pharmacy Kimihurura (Fictional Demo)',
      facilityType: 'pharmacy',
      description:
        'Fictional participating pharmacy offering prescription dispensing, over-the-counter medicines, and Kigali delivery requests.',
      address: 'KG 622 St, Kimihurura, Gasabo, Kigali',
      city: 'Kigali',
      district: 'Gasabo',
      country: 'Rwanda',
      location: { type: 'Point', coordinates: [30.0842, -1.9512] },
      phone: '+250 788 000 205 (Demo)',
      email: 'orders@greenleaf-demo.invalid',
      operatingHours: STANDARD_HOURS,
      is24Hours: false,
      verificationStatus: 'demo',
      dataSourceNote: 'Fictional Fixathon demonstration pharmacy — not a real pharmacy.',
      isDemo: true,
    },
    {
      facilityName: 'Amahoro Care Pharmacy Kicukiro (Fictional Demo)',
      facilityType: 'pharmacy',
      description:
        'Fictional participating neighborhood pharmacy for in-person collection and pharmacist prescription review.',
      address: 'KK 19 Ave, Kicukiro, Kigali',
      city: 'Kigali',
      district: 'Kicukiro',
      country: 'Rwanda',
      location: { type: 'Point', coordinates: [30.1008, -1.9814] },
      phone: '+250 788 000 206 (Demo)',
      email: 'desk@amahoro-pharmacy-demo.invalid',
      operatingHours: STANDARD_HOURS,
      is24Hours: false,
      verificationStatus: 'demo',
      dataSourceNote: 'Fictional Fixathon demonstration pharmacy — not a real pharmacy.',
      isDemo: true,
    },
  ]);

  const [horizonHospital, nyarugengeHospital, centralLab, kicukiroClinic, greenLeafFac, amahoroFac] =
    facilities;

  // 4. Facility Services & Demo Pricing
  const sid = (slug: string) => serviceBySlug.get(slug)!._id;

  await FacilityServiceModel.insertMany([
    // Kigali Horizon General Hospital
    { facilityId: horizonHospital._id, serviceId: sid('general-consultation'), price: 15000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff before insurance copay', isDemo: true },
    { facilityId: horizonHospital._id, serviceId: sid('complete-blood-count'), price: 12000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: horizonHospital._id, serviceId: sid('fasting-blood-glucose'), price: 6500, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: horizonHospital._id, serviceId: sid('chest-x-ray'), price: 22000, currency: 'RWF', availabilityStatus: 'by_appointment', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: horizonHospital._id, serviceId: sid('ultrasound'), price: 25000, currency: 'RWF', availabilityStatus: 'by_appointment', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: horizonHospital._id, serviceId: sid('maternal-prenatal-care'), price: 18000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: horizonHospital._id, serviceId: sid('pediatric-consultation'), price: 20000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },

    // Nyarugenge Community Hospital
    { facilityId: nyarugengeHospital._id, serviceId: sid('general-consultation'), price: 5000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo public-tier estimate', isDemo: true },
    { facilityId: nyarugengeHospital._id, serviceId: sid('complete-blood-count'), price: 7500, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: nyarugengeHospital._id, serviceId: sid('malaria-test'), price: 3000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: nyarugengeHospital._id, serviceId: sid('maternal-prenatal-care'), price: 8000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },

    // Kigali Central Diagnostics Lab
    { facilityId: centralLab._id, serviceId: sid('complete-blood-count'), price: 9500, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo lab price; same-day results estimate', isDemo: true },
    { facilityId: centralLab._id, serviceId: sid('malaria-test'), price: 4500, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: centralLab._id, serviceId: sid('fasting-blood-glucose'), price: 5000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },

    // Kicukiro Family Wellness Clinic
    { facilityId: kicukiroClinic._id, serviceId: sid('general-consultation'), price: 8000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo clinic price', isDemo: true },
    { facilityId: kicukiroClinic._id, serviceId: sid('malaria-test'), price: 4000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: kicukiroClinic._id, serviceId: sid('dental-checkup'), price: 15000, currency: 'RWF', availabilityStatus: 'by_appointment', priceNotes: 'Fictional demo tariff', isDemo: true },
    { facilityId: kicukiroClinic._id, serviceId: sid('pediatric-consultation'), price: 12000, currency: 'RWF', availabilityStatus: 'available', priceNotes: 'Fictional demo tariff', isDemo: true },
  ]);

  // 5. Facility Insurance Mappings (with explicit coverage distinctions)
  const pid = (code: string) => providerByCode.get(code)!._id;

  await FacilityInsuranceModel.insertMany([
    {
      facilityId: horizonHospital._id,
      insuranceProviderId: pid('RSSB'),
      schemeName: 'RAMA Standard (Demo)',
      networkStatus: 'participating',
      coveredServiceIds: [
        sid('general-consultation'),
        sid('complete-blood-count'),
        sid('fasting-blood-glucose'),
        sid('chest-x-ray'),
        sid('maternal-prenatal-care'),
      ],
      estimatedCopayPercent: 15,
      priorAuthorisationRequired: true,
      authorisationInformation: 'Demo note: Advanced imaging (Chest X-Ray / Ultrasound) may require clinician referral and prior authorisation.',
      coverageNotes: 'Fictional demonstration mapping. Confirm member eligibility at reception.',
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      facilityId: horizonHospital._id,
      insuranceProviderId: pid('RADIANT'),
      schemeName: 'Radiant Gold (Demo)',
      networkStatus: 'participating',
      coveredServiceIds: [
        sid('general-consultation'),
        sid('complete-blood-count'),
        sid('ultrasound'),
        sid('pediatric-consultation'),
      ],
      estimatedCopayPercent: 10,
      priorAuthorisationRequired: false,
      coverageNotes: 'Fictional demonstration mapping. Present active policy card to confirm.',
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      facilityId: nyarugengeHospital._id,
      insuranceProviderId: pid('MUTUELLE'),
      schemeName: 'CBHI Standard (Demo)',
      networkStatus: 'participating',
      coveredServiceIds: [
        sid('general-consultation'),
        sid('complete-blood-count'),
        sid('malaria-test'),
        sid('maternal-prenatal-care'),
      ],
      estimatedCopayPercent: 10,
      priorAuthorisationRequired: true,
      authorisationInformation: 'Demo note: Referral transfer from primary health center may be required.',
      coverageNotes: 'Fictional demonstration mapping.',
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      facilityId: nyarugengeHospital._id,
      insuranceProviderId: pid('RSSB'),
      schemeName: 'RAMA Standard (Demo)',
      networkStatus: 'participating',
      coveredServiceIds: [
        sid('general-consultation'),
        sid('complete-blood-count'),
        sid('malaria-test'),
      ],
      estimatedCopayPercent: 15,
      priorAuthorisationRequired: false,
      coverageNotes: 'Fictional demonstration mapping.',
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      facilityId: centralLab._id,
      insuranceProviderId: pid('RSSB'),
      schemeName: 'RAMA Standard (Demo)',
      networkStatus: 'participating',
      coveredServiceIds: [
        sid('complete-blood-count'),
        sid('malaria-test'),
        sid('fasting-blood-glucose'),
      ],
      estimatedCopayPercent: 15,
      priorAuthorisationRequired: false,
      authorisationInformation: 'Demo note: Lab request form from a licensed clinician typically required.',
      coverageNotes: 'Fictional demonstration mapping.',
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      facilityId: centralLab._id,
      insuranceProviderId: pid('SANLAM'),
      schemeName: 'Sanlam Essential (Demo)',
      networkStatus: 'partial',
      coveredServiceIds: [sid('complete-blood-count'), sid('fasting-blood-glucose')],
      estimatedCopayPercent: 20,
      priorAuthorisationRequired: false,
      coverageNotes: 'Fictional demonstration mapping — partial laboratory panel coverage.',
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      facilityId: kicukiroClinic._id,
      insuranceProviderId: pid('RADIANT'),
      schemeName: 'Radiant Silver (Demo)',
      networkStatus: 'participating',
      coveredServiceIds: [
        sid('general-consultation'),
        sid('malaria-test'),
        sid('pediatric-consultation'),
      ],
      estimatedCopayPercent: 15,
      priorAuthorisationRequired: false,
      coverageNotes: 'Fictional demonstration mapping — dental checkups may require separate dental rider.',
      verificationStatus: 'demo',
      isDemo: true,
    },
    {
      facilityId: kicukiroClinic._id,
      insuranceProviderId: pid('SANLAM'),
      schemeName: 'Sanlam Executive (Demo)',
      networkStatus: 'participating',
      coveredServiceIds: [
        sid('general-consultation'),
        sid('dental-checkup'),
        sid('pediatric-consultation'),
      ],
      estimatedCopayPercent: 10,
      priorAuthorisationRequired: false,
      coverageNotes: 'Fictional demonstration mapping.',
      verificationStatus: 'demo',
      isDemo: true,
    },
  ]);

  // 6. Pharmacies, Medicines & Sample Inventory
  const [greenLeafPharmacy, amahoroPharmacy] = await PharmacyModel.insertMany([
    {
      facilityId: greenLeafFac._id,
      deliveryAvailable: true,
      deliveryAreas: ['Kimihurura', 'Kacyiru', 'Remera', 'Nyarutarama', 'Kicukiro'],
      deliveryFeeRwf: 2000,
      acceptsElectronicPrescription: true,
      operatingHours: STANDARD_HOURS,
      isDemo: true,
    },
    {
      facilityId: amahoroFac._id,
      deliveryAvailable: false,
      deliveryAreas: [],
      acceptsElectronicPrescription: false,
      operatingHours: STANDARD_HOURS,
      isDemo: true,
    },
  ]);

  const medicines = await MedicineModel.insertMany([
    {
      medicineName: 'Paracetamol 500mg Tablets (Demo)',
      activeIngredient: 'Paracetamol (Acetaminophen)',
      strength: '500mg',
      dosageForm: 'Tablet',
      packSize: '20 tablets',
      manufacturer: 'Demo Pharma Ltd',
      prescriptionRequired: false,
      pickupOnly: false,
      category: 'Pain relief',
      description: 'Common over-the-counter analgesic and antipyretic (fictional demo catalog item).',
      isDemo: true,
    },
    {
      medicineName: 'Amoxicillin 500mg Capsules (Demo)',
      activeIngredient: 'Amoxicillin',
      strength: '500mg',
      dosageForm: 'Capsule',
      packSize: '15 capsules',
      manufacturer: 'Demo Pharma Ltd',
      prescriptionRequired: true,
      pickupOnly: false,
      category: 'Antibiotics',
      description: 'Prescription-only antibiotic. Valid prescription verification required before dispensing.',
      isDemo: true,
    },
    {
      medicineName: 'Ibuprofen 400mg Tablets (Demo)',
      activeIngredient: 'Ibuprofen',
      strength: '400mg',
      dosageForm: 'Tablet',
      packSize: '20 tablets',
      manufacturer: 'Kigali Demo Generics',
      prescriptionRequired: false,
      pickupOnly: false,
      category: 'Pain relief',
      description: 'Over-the-counter anti-inflammatory tablet (fictional demo catalog item).',
      isDemo: true,
    },
    {
      medicineName: 'Metformin 500mg Tablets (Demo)',
      activeIngredient: 'Metformin Hydrochloride',
      strength: '500mg',
      dosageForm: 'Tablet',
      packSize: '30 tablets',
      manufacturer: 'East Africa Demo Meds',
      prescriptionRequired: true,
      pickupOnly: false,
      category: 'Diabetes',
      description: 'Prescription-only medicine requiring valid clinician prescription.',
      isDemo: true,
    },
    {
      medicineName: 'Cetirizine 10mg Tablets (Demo)',
      activeIngredient: 'Cetirizine',
      strength: '10mg',
      dosageForm: 'Tablet',
      packSize: '10 tablets',
      manufacturer: 'Demo Pharma Ltd',
      prescriptionRequired: false,
      pickupOnly: false,
      category: 'Allergy',
      description: 'Over-the-counter antihistamine (fictional demo catalog item).',
      isDemo: true,
    },
    {
      medicineName: 'Omeprazole 20mg Capsules (Demo)',
      activeIngredient: 'Omeprazole',
      strength: '20mg',
      dosageForm: 'Capsule',
      packSize: '14 capsules',
      manufacturer: 'Kigali Demo Generics',
      prescriptionRequired: true,
      pickupOnly: false,
      category: 'Stomach',
      description: 'Prescription acid-reflux medication (fictional demo catalog item).',
      isDemo: true,
    },
    {
      medicineName: 'Cold-chain Insulin Vial (Demo)',
      activeIngredient: 'Insulin (fictional demo item)',
      strength: '100 units/ml',
      dosageForm: 'Vial',
      packSize: '1 vial',
      manufacturer: 'Demo Cold Chain Ltd',
      prescriptionRequired: true,
      pickupOnly: true,
      category: 'Cold chain',
      description: 'Fictional cold-chain item. Pickup only, because it is not sent by delivery.',
      isDemo: true,
    },
  ]);

  const [paracetamol, amoxicillin, ibuprofen, metformin, cetirizine, omeprazole, insulin] = medicines;

  await PharmacyInventoryModel.insertMany([
    { pharmacyId: greenLeafPharmacy._id, medicineId: paracetamol._id, price: 1500, stockStatus: 'in_stock', quantity: 40, packDetails: 'Box of 20 tablets (Demo)', isDemo: true },
    { pharmacyId: greenLeafPharmacy._id, medicineId: amoxicillin._id, price: 4200, stockStatus: 'in_stock', quantity: 18, packDetails: 'Pack of 15 capsules (Demo)', isDemo: true },
    { pharmacyId: greenLeafPharmacy._id, medicineId: ibuprofen._id, price: 2200, stockStatus: 'in_stock', quantity: 25, packDetails: 'Box of 20 tablets (Demo)', isDemo: true },
    { pharmacyId: greenLeafPharmacy._id, medicineId: metformin._id, price: 5500, stockStatus: 'low_stock', quantity: 4, packDetails: 'Pack of 30 tablets (Demo)', isDemo: true },
    { pharmacyId: greenLeafPharmacy._id, medicineId: cetirizine._id, price: 2000, stockStatus: 'in_stock', quantity: 30, packDetails: 'Pack of 10 tablets (Demo)', isDemo: true },
    { pharmacyId: greenLeafPharmacy._id, medicineId: omeprazole._id, price: 3800, stockStatus: 'call_to_confirm', packDetails: 'Pack of 14 capsules (Demo)', isDemo: true },

    { pharmacyId: amahoroPharmacy._id, medicineId: paracetamol._id, price: 1200, stockStatus: 'in_stock', quantity: 60, packDetails: 'Box of 20 tablets (Demo)', isDemo: true },
    { pharmacyId: amahoroPharmacy._id, medicineId: amoxicillin._id, price: 3900, stockStatus: 'low_stock', quantity: 5, packDetails: 'Pack of 15 capsules (Demo)', isDemo: true },
    { pharmacyId: amahoroPharmacy._id, medicineId: ibuprofen._id, price: 2000, stockStatus: 'in_stock', quantity: 22, packDetails: 'Box of 20 tablets (Demo)', isDemo: true },
    { pharmacyId: amahoroPharmacy._id, medicineId: metformin._id, price: 5200, stockStatus: 'in_stock', quantity: 15, packDetails: 'Pack of 30 tablets (Demo)', isDemo: true },
    { pharmacyId: amahoroPharmacy._id, medicineId: cetirizine._id, price: 1800, stockStatus: 'out_of_stock', quantity: 0, packDetails: 'Pack of 10 tablets (Demo)', isDemo: true },
    { pharmacyId: greenLeafPharmacy._id, medicineId: insulin._id, price: 12500, stockStatus: 'in_stock', quantity: 6, packDetails: '1 vial (Demo, pickup only)', isDemo: true },
  ]);

  await DeliveryZoneModel.insertMany([
    { pharmacyId: greenLeafPharmacy._id, maxDistanceKm: 3, fee: 1500, currency: 'RWF', isDemo: true },
    { pharmacyId: greenLeafPharmacy._id, maxDistanceKm: 8, fee: 2500, currency: 'RWF', isDemo: true },
  ]);

  // 7. Demo User Accounts (all roles from Part 5)
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const users = await UserModel.insertMany([
    {
      fullName: 'Aline Uwimana (Demo Patient)',
      email: 'patient@demo.mobicare.rw',
      passwordHash,
      phone: '+250 788 000 301',
      role: 'patient',
      preferredLanguage: 'en',
      location: { city: 'Kigali', district: 'Gasabo' },
      savedFacilities: [horizonHospital._id, centralLab._id],
      privacyConsent: { medicalReportProcessing: true, consentUpdatedAt: new Date() },
      isEmailVerified: true,
    },
    {
      fullName: 'Dr. Jean Bosco (Demo Facility Admin)',
      email: 'facility@demo.mobicare.rw',
      passwordHash,
      phone: '+250 788 000 302',
      role: 'facility_admin',
      managedFacilityId: horizonHospital._id,
      isEmailVerified: true,
    },
    {
      fullName: 'Claudine Mukamana (Demo Pharmacy Admin)',
      email: 'pharmacy@demo.mobicare.rw',
      passwordHash,
      phone: '+250 788 000 303',
      role: 'pharmacy_admin',
      managedPharmacyId: greenLeafPharmacy._id,
      isEmailVerified: true,
    },
    {
      fullName: 'MobiCare Platform Admin (Demo)',
      email: 'admin@demo.mobicare.rw',
      passwordHash,
      phone: '+250 788 000 304',
      role: 'admin',
      isEmailVerified: true,
    },
    {
      fullName: 'Eric Habimana (Demo Rider)',
      email: 'rider@demo.mobicare.rw',
      passwordHash,
      phone: '+250 788 000 305',
      role: 'rider',
      isEmailVerified: true,
    },
  ]);

  const demoPatient = users[0];
  const demoRider = users[4];

  await RiderModel.create({
    userId: demoRider._id,
    pharmacyId: greenLeafPharmacy._id,
    name: 'Eric',
    phone: '+250 788 000 305',
    active: true,
    isDemo: true,
  });

  // Save demo patient's primary insurance preference
  await UserInsuranceModel.create({
    userId: demoPatient._id,
    insuranceProviderId: pid('RSSB'),
    schemeName: 'RAMA Standard (Demo)',
    isPrimary: true,
    verificationStatus: 'demo',
  });

  const demoDay = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  await AppointmentModel.insertMany([
    {
      userId: demoPatient._id,
      facilityId: horizonHospital._id,
      serviceId: sid('general-consultation'),
      insuranceProviderId: pid('RSSB'),
      preferredDate: demoDay(2),
      preferredTime: '09:30',
      contactPhone: '+250 788 000 301',
      notes: 'Fictional demo request. Not a real booking.',
      requestStatus: 'pending',
    },
    {
      userId: demoPatient._id,
      facilityId: horizonHospital._id,
      serviceId: sid('chest-x-ray'),
      insuranceProviderId: pid('RSSB'),
      preferredDate: demoDay(4),
      preferredTime: '14:00',
      contactPhone: '+250 788 000 301',
      notes: 'Fictional demo request for imaging. Not a real booking.',
      requestStatus: 'pending',
    },
    {
      userId: demoPatient._id,
      facilityId: horizonHospital._id,
      serviceId: sid('complete-blood-count'),
      preferredDate: demoDay(-3),
      preferredTime: '08:15',
      contactPhone: '+250 788 000 301',
      notes: 'Fictional demo request already marked confirmed.',
      requestStatus: 'confirmed',
      facilityResponseNote: 'Demo confirmation. This is not a real appointment.',
    },
    {
      userId: demoPatient._id,
      facilityId: nyarugengeHospital._id,
      serviceId: sid('general-consultation'),
      preferredDate: demoDay(1),
      preferredTime: '11:00',
      contactPhone: '+250 788 000 301',
      notes: 'Fictional demo request at a second hospital, so the admin board is not limited to one facility.',
      requestStatus: 'pending',
    },
  ]);

  console.log('[seed] Successfully seeded MobiCare AI fictional demonstration data!');
  console.log('[seed] Demo credentials (password: Password123!):');
  console.log('       - Patient:        patient@demo.mobicare.rw');
  console.log('       - Facility Admin: facility@demo.mobicare.rw');
  console.log('       - Pharmacy Admin: pharmacy@demo.mobicare.rw');
  console.log('       - Rider:          rider@demo.mobicare.rw');
  console.log('       - Platform Admin: admin@demo.mobicare.rw');

  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
