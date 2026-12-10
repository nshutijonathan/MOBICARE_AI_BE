import { Types } from 'mongoose';
import { medicineRepo, pharmacyRepo } from '../repos';
import { AuthUserPayload, MedicineRequestStatus } from '../types/common';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';

export const pharmacyService = {
  async listPharmacies(deliveryAvailable?: boolean) {
    const filter =
      typeof deliveryAvailable === 'boolean' ? { deliveryAvailable } : {};
    const pharmacies = await pharmacyRepo.list(filter);
    return {
      pharmacies,
      notice:
        'Pharmacy stock and pricing shown for demo listings are fictional sample data. Availability must always be confirmed directly with the pharmacy.',
    };
  },

  async getPharmacyDetails(pharmacyId: string) {
    const pharmacy = await pharmacyRepo.findById(pharmacyId);
    if (!pharmacy) {
      throw new NotFoundError('Pharmacy not found');
    }
    const inventory = await pharmacyRepo.findInventoryByPharmacy(pharmacyId);
    return {
      pharmacy,
      inventory,
      notice:
        'Reported stock availability is timestamped and requires pharmacy confirmation before relying on it.',
    };
  },

  async searchMedicines(params: {
    q?: string;
    prescriptionRequired?: boolean;
    inStockOnly?: boolean;
    deliveryOnly?: boolean;
  }) {
    const medicines = await medicineRepo.search(params.q, params.prescriptionRequired);
    if (medicines.length === 0) {
      return {
        medicines: [],
        notice: 'No medicines matched your query in the participating pharmacy directory.',
      };
    }

    const medicineIds = medicines.map((m) => m._id as Types.ObjectId);
    const inventoryItems = await pharmacyRepo.findInventoryByMedicineIds(
      medicineIds,
      params.inStockOnly
    );

    const grouped = new Map<string, typeof inventoryItems>();
    for (const item of inventoryItems) {
      const pharmacy = item.pharmacyId as any;
      if (params.deliveryOnly && !pharmacy?.deliveryAvailable) {
        continue;
      }
      const medId = (item.medicineId as any)?._id?.toString() ?? item.medicineId.toString();
      const list = grouped.get(medId) ?? [];
      list.push(item);
      grouped.set(medId, list);
    }

    const results = medicines.map((med) => {
      const listings = (grouped.get(med._id.toString()) ?? []).map((inv) => {
        const pharmacy = inv.pharmacyId as any;
        const facility = pharmacy?.facilityId;
        return {
          inventoryId: inv._id,
          pharmacyId: pharmacy?._id,
          pharmacyName: facility?.facilityName ?? 'Participating Pharmacy',
          address: facility?.address,
          city: facility?.city,
          district: facility?.district,
          phone: facility?.phone,
          deliveryAvailable: pharmacy?.deliveryAvailable ?? false,
          deliveryFeeRwf: pharmacy?.deliveryFeeRwf,
          price: inv.price,
          currency: inv.currency,
          stockStatus: inv.stockStatus,
          quantity: inv.quantity,
          packDetails: inv.packDetails,
          lastUpdatedAt: inv.lastUpdatedAt,
          isDemo: inv.isDemo,
        };
      });

      const prices = listings.map((l) => l.price).filter((p) => typeof p === 'number');
      return {
        medicine: med,
        lowestPriceRwf: prices.length > 0 ? Math.min(...prices) : null,
        highestPriceRwf: prices.length > 0 ? Math.max(...prices) : null,
        pharmacyListings: listings,
      };
    });

    return {
      medicines: results,
      safetyNotice:
        'MobiCare does not recommend medicine substitutions or prescribe medication. Prescription medicines require valid prescription verification by an authorised pharmacy.',
    };
  },

  async createMedicineRequest(
    userId: string,
    input: {
      pharmacyId: string;
      medicineId: string;
      quantity: number;
      fulfillmentMethod: 'collection' | 'delivery';
      deliveryAddress?: string;
      contactPhone: string;
      prescriptionFileRef?: string;
      notes?: string;
    }
  ) {
    const [pharmacy, medicine, inventory] = await Promise.all([
      pharmacyRepo.findById(input.pharmacyId),
      medicineRepo.findById(input.medicineId),
      pharmacyRepo.findInventoryItem(input.pharmacyId, input.medicineId),
    ]);

    if (!pharmacy) throw new NotFoundError('Pharmacy not found');
    if (!medicine) throw new NotFoundError('Medicine not found');

    if (input.fulfillmentMethod === 'delivery') {
      if (!pharmacy.deliveryAvailable) {
        throw new BadRequestError('This pharmacy does not currently offer delivery');
      }
      if (!input.deliveryAddress || !input.deliveryAddress.trim()) {
        throw new BadRequestError('Delivery address is required for delivery requests');
      }
    }

    // Per Part 3.4: Prescription medicines must follow prescription verification
    const initialStatus: MedicineRequestStatus = medicine.prescriptionRequired
      ? 'prescription_review'
      : 'pending';

    const estimatedTotalRwf = inventory
      ? inventory.price * input.quantity +
        (input.fulfillmentMethod === 'delivery' ? pharmacy.deliveryFeeRwf ?? 0 : 0)
      : undefined;

    const request = await medicineRepo.createRequest({
      userId: new Types.ObjectId(userId),
      pharmacyId: new Types.ObjectId(input.pharmacyId),
      medicineId: new Types.ObjectId(input.medicineId),
      quantity: input.quantity,
      fulfillmentMethod: input.fulfillmentMethod,
      deliveryAddress: input.deliveryAddress,
      contactPhone: input.contactPhone,
      prescriptionFileRef: input.prescriptionFileRef,
      prescriptionVerified: false,
      notes: input.notes,
      requestStatus: initialStatus,
      estimatedTotalRwf,
    });

    await auditService.log({
      actorId: userId,
      actorRole: 'patient',
      action: 'MEDICINE_REQUEST_CREATED',
      resourceType: 'MedicineRequest',
      resourceId: request._id.toString(),
      metadata: {
        prescriptionRequired: medicine.prescriptionRequired,
        fulfillmentMethod: input.fulfillmentMethod,
      },
    });

    return {
      request,
      statusNotice: medicine.prescriptionRequired
        ? 'Request submitted for prescription verification by the pharmacy. Dispensing requires a valid prescription.'
        : 'Request submitted with status "pending". The pharmacy will review and confirm availability.',
    };
  },

  async listMedicineRequests(actor: AuthUserPayload, page = 1, limit = 20, status?: string) {
    const filter: Record<string, unknown> = {};
    if (status) filter.requestStatus = status;

    if (actor.role === 'patient') {
      filter.userId = new Types.ObjectId(actor.userId);
    } else if (actor.role === 'pharmacy_admin') {
      if (!actor.managedPharmacyId) {
        throw new ForbiddenError('No pharmacy assigned to this administrator account');
      }
      filter.pharmacyId = new Types.ObjectId(actor.managedPharmacyId);
    }
    // admin can view all

    return medicineRepo.listRequests(filter, page, limit);
  },

  async updateMedicineRequestStatus(
    requestId: string,
    input: {
      requestStatus: MedicineRequestStatus;
      prescriptionVerified?: boolean;
      pharmacyResponseNote?: string;
    },
    actor: AuthUserPayload
  ) {
    const existing = await medicineRepo.findRequestById(requestId);
    if (!existing) {
      throw new NotFoundError('Medicine request not found');
    }

    const ownerId = (existing.userId as any)?._id?.toString() ?? existing.userId.toString();
    const pharmId = (existing.pharmacyId as any)?._id?.toString() ?? existing.pharmacyId.toString();

    if (actor.role === 'patient') {
      if (ownerId !== actor.userId) {
        throw new ForbiddenError('You can only cancel your own medicine requests');
      }
      if (input.requestStatus !== 'cancelled') {
        throw new ForbiddenError('Patients can only cancel a medicine request');
      }
    } else if (actor.role === 'pharmacy_admin') {
      if (actor.managedPharmacyId !== pharmId) {
        throw new ForbiddenError('You can only manage requests for your assigned pharmacy');
      }
    } else if (actor.role !== 'admin') {
      throw new ForbiddenError();
    }

    const updated = await medicineRepo.updateRequestById(requestId, {
      requestStatus: input.requestStatus,
      ...(typeof input.prescriptionVerified === 'boolean'
        ? { prescriptionVerified: input.prescriptionVerified }
        : {}),
      ...(input.pharmacyResponseNote !== undefined
        ? { pharmacyResponseNote: input.pharmacyResponseNote }
        : {}),
    });

    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'MEDICINE_REQUEST_STATUS_UPDATED',
      resourceType: 'MedicineRequest',
      resourceId: requestId,
      metadata: { requestStatus: input.requestStatus },
    });

    return updated;
  },

  async upsertInventory(
    pharmacyId: string,
    medicineId: string,
    data: {
      price: number;
      stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'call_to_confirm';
      quantity?: number;
      packDetails?: string;
    },
    actor: AuthUserPayload
  ) {
    if (actor.role === 'pharmacy_admin' && actor.managedPharmacyId !== pharmacyId) {
      throw new ForbiddenError('You can only update inventory for your assigned pharmacy');
    }

    const record = await pharmacyRepo.upsertInventory(pharmacyId, medicineId, data);

    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'PHARMACY_INVENTORY_UPDATED',
      resourceType: 'PharmacyInventory',
      resourceId: record._id.toString(),
    });

    return record;
  },
};
