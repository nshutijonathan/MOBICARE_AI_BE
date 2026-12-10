/**
 * Adds delivery demo records without wiping existing data.
 * Medicines, pharmacies, riders, and prices here are fictional.
 */
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import {
  DeliveryZoneModel,
  FacilityModel,
  MedicineModel,
  PharmacyInventoryModel,
  PharmacyModel,
  RiderModel,
  UserModel,
} from '../models';

const categories: Record<string, { category: string; pickupOnly?: boolean }> = {
  'Paracetamol 500mg Tablets (Demo)': { category: 'Pain relief' },
  'Amoxicillin 500mg Capsules (Demo)': { category: 'Antibiotics' },
  'Ibuprofen 400mg Tablets (Demo)': { category: 'Pain relief' },
  'Metformin 500mg Tablets (Demo)': { category: 'Diabetes' },
  'Cetirizine 10mg Tablets (Demo)': { category: 'Allergy' },
  'Omeprazole 20mg Capsules (Demo)': { category: 'Stomach' },
};

async function ensure() {
  await connectDatabase();
  for (const [medicineName, patch] of Object.entries(categories)) {
    await MedicineModel.updateOne({ medicineName }, { $set: { ...patch, pickupOnly: false } });
  }

  const insulin = await MedicineModel.findOneAndUpdate(
    { medicineName: 'Cold-chain Insulin Vial (Demo)' },
    {
      $setOnInsert: {
        medicineName: 'Cold-chain Insulin Vial (Demo)',
        activeIngredient: 'Insulin (fictional demo item)',
        strength: '100 units/ml',
        dosageForm: 'Vial',
        packSize: '1 vial',
        manufacturer: 'Demo Cold Chain Ltd',
        description: 'Fictional cold-chain item. Pickup only, because it is not sent by delivery.',
        isDemo: true,
      },
      $set: {
        prescriptionRequired: true,
        pickupOnly: true,
        category: 'Cold chain',
      },
    },
    { upsert: true, new: true }
  );

  const facility = await FacilityModel.findOne({ facilityName: /GreenLeaf/i });
  const pharmacy = facility ? await PharmacyModel.findOne({ facilityId: facility._id }) : null;
  if (!pharmacy) throw new Error('GreenLeaf pharmacy was not found');

  await PharmacyInventoryModel.updateOne(
    { pharmacyId: pharmacy._id, medicineId: insulin._id },
    {
      $set: {
        price: 12500,
        currency: 'RWF',
        stockStatus: 'in_stock',
        quantity: 6,
        packDetails: '1 vial (Demo, pickup only)',
        lastUpdatedAt: new Date(),
        isDemo: true,
      },
    },
    { upsert: true }
  );

  const zones = [
    { maxDistanceKm: 3, fee: 1500 },
    { maxDistanceKm: 8, fee: 2500 },
  ];
  for (const zone of zones) {
    await DeliveryZoneModel.updateOne(
      { pharmacyId: pharmacy._id, maxDistanceKm: zone.maxDistanceKm },
      { $set: { fee: zone.fee, currency: 'RWF', isDemo: true } },
      { upsert: true }
    );
  }

  const passwordHash = await bcrypt.hash('Password123!', 10);
  const riderUser = await UserModel.findOneAndUpdate(
    { email: 'rider@demo.mobicare.rw' },
    {
      $setOnInsert: {
        email: 'rider@demo.mobicare.rw',
        passwordHash,
        role: 'rider',
        isEmailVerified: true,
      },
      $set: {
        fullName: 'Eric Habimana (Demo Rider)',
        phone: '+250 788 000 305',
      },
    },
    { upsert: true, new: true }
  );

  await RiderModel.updateOne(
    { userId: riderUser._id },
    {
      $set: {
        pharmacyId: pharmacy._id,
        name: 'Eric',
        phone: '+250 788 000 305',
        active: true,
        isDemo: true,
      },
    },
    { upsert: true }
  );

  console.log('[delivery-demo] Categories, pickup-only insulin, delivery zones, and rider are ready.');
  await disconnectDatabase();
}

ensure().catch((err) => {
  console.error('[delivery-demo] Failed:', err);
  process.exit(1);
});
