import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Types } from 'mongoose';
import { env } from '../config/env';
import {
  DeliveryZoneModel,
  FacilityInsuranceModel,
  IOrder,
  MedicineModel,
  OrderEventModel,
  OrderItemModel,
  OrderModel,
  RiderLocationModel,
  RiderModel,
} from '../models';
import { OrderStatus } from '../models/order.model';
import { medicineRepo, pharmacyRepo } from '../repos';
import { AuthUserPayload } from '../types/common';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { assertTransition, PATIENT_CANCEL_STATUSES } from './orderMachine';

function handoverCode(orderId: string) {
  const digest = crypto.createHmac('sha256', env.JWT_SECRET).update(`handover:${orderId}`).digest();
  return (digest.readUInt16BE(0) % 10000).toString().padStart(4, '0');
}

function hashCode(code: string) {
  return crypto.createHash('sha256').update(`${env.JWT_SECRET}:${code}`).digest('hex');
}

function haversineKm(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earth = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;
  return earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function idOf(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && '_id' in (value as object)) {
    return String((value as { _id: unknown })._id);
  }
  return String(value);
}

function firstName(fullName?: string) {
  const name = (fullName || '').trim();
  return name ? name.split(/\s+/)[0] : 'Patient';
}

async function riderFor(actor: AuthUserPayload) {
  const rider = await RiderModel.findOne({ userId: actor.userId, active: true });
  if (!rider) throw new ForbiddenError('No active rider profile is linked to this account');
  return rider;
}

function assertPharmacy(actor: AuthUserPayload, pharmacyId: string) {
  if (actor.role === 'admin') return;
  if (actor.role !== 'pharmacy_admin' || actor.managedPharmacyId !== pharmacyId) {
    throw new ForbiddenError('You can only manage orders for your pharmacy');
  }
}

async function assertReader(order: IOrder, actor: AuthUserPayload) {
  if (actor.role === 'admin') return;
  if (actor.role === 'patient' && idOf(order.userId) === actor.userId) return;
  if (actor.role === 'pharmacy_admin' && actor.managedPharmacyId === idOf(order.pharmacyId)) return;
  if (actor.role === 'rider') {
    const rider = await riderFor(actor);
    if (idOf(order.riderId) === rider._id.toString()) return;
  }
  throw new ForbiddenError('You cannot view this order');
}

async function loadOrder(orderId: string) {
  const order = await OrderModel.findById(orderId)
    .select('+handoverCodeHash')
    .populate({
      path: 'pharmacyId',
      populate: {
        path: 'facilityId',
        select: 'facilityName address city district phone location operatingHours is24Hours isDemo verificationStatus',
      },
    })
    .populate('userId', 'fullName phone email')
    .populate('riderId', 'name phone');
  if (!order) throw new NotFoundError('Order not found');
  return order;
}

async function loadItems(orderId: Types.ObjectId) {
  return OrderItemModel.find({ orderId })
    .populate('medicineId', 'medicineName activeIngredient strength dosageForm prescriptionRequired pickupOnly isDemo category')
    .populate('substitutionMedicineId', 'medicineName strength dosageForm')
    .populate('substitutionOfMedicineId', 'medicineName strength dosageForm');
}

async function recordEvent(order: IOrder, from: OrderStatus | undefined, to: OrderStatus, actor: AuthUserPayload, note?: string) {
  await OrderEventModel.create({
    orderId: order._id,
    fromStatus: from,
    toStatus: to,
    actorId: Types.ObjectId.isValid(actor.userId) ? actor.userId : undefined,
    actorRole: actor.role,
    note,
  });
}

async function move(order: IOrder, to: OrderStatus, actor: AuthUserPayload, note?: string) {
  const from = order.status;
  assertTransition(from, to);
  if (to === 'quoted' && order.prescriptionStatus === 'pending') {
    throw new BadRequestError('Approve the prescription before sending a quote.');
  }
  if (to === 'quoted' && order.prescriptionStatus === 'rejected') {
    throw new BadRequestError('This prescription was rejected, so a quote cannot be sent.');
  }
  order.status = to;
  await order.save();
  await recordEvent(order, from, to, actor, note);
}

function codesMatch(order: IOrder, submitted?: string) {
  const code = (submitted || '').trim();
  if (!/^\d{4}$/.test(code)) return false;
  return hashCode(code) === order.handoverCodeHash;
}

async function present(order: IOrder, actor: AuthUserPayload) {
  await assertReader(order, actor);
  const [items, events, location] = await Promise.all([
    loadItems(order._id as Types.ObjectId),
    OrderEventModel.find({ orderId: order._id }).sort({ createdAt: 1 }),
    RiderLocationModel.findOne({ orderId: order._id }),
  ]);
  const riderLocation = location
    ? { lat: location.lat, lng: location.lng, updatedAt: location.updatedAt }
    : null;

  if (actor.role === 'rider') {
    const pharmacy = order.pharmacyId as unknown as {
      facilityId?: {
        facilityName?: string;
        address?: string;
        phone?: string;
        location?: { coordinates?: number[] };
      };
    };
    const facility = pharmacy?.facilityId;
    const patient = order.userId as unknown as { fullName?: string };
    return {
      _id: order._id,
      status: order.status,
      fulfillmentMethod: order.fulfillmentMethod,
      deliveryAddress: order.deliveryAddress,
      deliveryNotes: order.deliveryNotes,
      deliveryLat: order.deliveryLat,
      deliveryLng: order.deliveryLng,
      contactPhone: order.contactPhone,
      eta: order.eta,
      pharmacyName: facility?.facilityName,
      pharmacyAddress: facility?.address,
      pharmacyPhone: facility?.phone,
      pharmacyLocation: facility?.location,
      patientFirstName: firstName(patient?.fullName),
      riderLocation,
      events: events.map((event) => ({ toStatus: event.toStatus, createdAt: event.createdAt })),
      isDemo: order.isDemo,
      declineReason: order.status === 'failed_delivery' ? order.declineReason : undefined,
    };
  }

  const plain = order.toObject() as Record<string, unknown>;
  delete plain.handoverCodeHash;
  return {
    ...plain,
    items,
    events,
    riderLocation,
    handoverCode:
      actor.role === 'patient' || actor.role === 'admin' ? handoverCode(order._id.toString()) : undefined,
  };
}

async function quoteDelivery(pharmacyId: string, lat: number, lng: number) {
  const pharmacy = await pharmacyRepo.findById(pharmacyId);
  if (!pharmacy || !pharmacy.deliveryAvailable) {
    return {
      available: false,
      message: "This pharmacy doesn't deliver to this address",
    };
  }
  const facility = pharmacy.facilityId as unknown as { location?: { coordinates?: number[] } };
  const coordinates = facility?.location?.coordinates;
  if (!coordinates || coordinates.length < 2) {
    return { available: false, message: "This pharmacy doesn't deliver to this address" };
  }
  const distanceKm = haversineKm({ lng: coordinates[0], lat: coordinates[1] }, { lat, lng });
  const zones = await DeliveryZoneModel.find({ pharmacyId: pharmacy._id }).sort({ maxDistanceKm: 1 });
  const zone = zones.find((item) => distanceKm <= item.maxDistanceKm);
  if (!zone) {
    return {
      available: false,
      distanceKm,
      message: "This pharmacy doesn't deliver to this address",
    };
  }
  return {
    available: true,
    distanceKm,
    fee: zone.fee,
    currency: zone.currency,
    maxDistanceKm: zone.maxDistanceKm,
  };
}

async function recalc(order: IOrder) {
  const items = await OrderItemModel.find({ orderId: order._id });
  order.subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  order.total = order.subtotal + order.deliveryFee;
  await order.save();
}

export const orderService = {
  quoteDelivery,

  async preview(input: {
    pharmacyId: string;
    medicineId: string;
    quantity: number;
    fulfillmentMethod: 'pickup' | 'delivery';
    lat?: number;
    lng?: number;
  }) {
    const [pharmacy, medicine, inventory] = await Promise.all([
      pharmacyRepo.findById(input.pharmacyId),
      medicineRepo.findById(input.medicineId),
      pharmacyRepo.findInventoryItem(input.pharmacyId, input.medicineId),
    ]);
    if (!pharmacy) throw new NotFoundError('Pharmacy not found');
    if (!medicine) throw new NotFoundError('Medicine not found');
    if (!inventory) throw new NotFoundError('This pharmacy has not listed that medicine');
    if (input.fulfillmentMethod === 'delivery' && medicine.pickupOnly) {
      throw new BadRequestError('Pickup only. This medicine is not sent by delivery.');
    }
    const subtotal = inventory.price * input.quantity;
    if (input.fulfillmentMethod === 'pickup') {
      return {
        subtotal,
        deliveryFee: 0,
        total: subtotal,
        currency: inventory.currency,
        estimated: true,
        deliveryAvailable: false,
      };
    }
    if (input.lat === undefined || input.lng === undefined) {
      throw new BadRequestError('A delivery pin is required to calculate the fee');
    }
    const zone = await quoteDelivery(input.pharmacyId, input.lat, input.lng);
    if (!zone.available) {
      return {
        subtotal,
        deliveryFee: null,
        total: null,
        currency: inventory.currency,
        estimated: true,
        deliveryAvailable: false,
        message: zone.message,
      };
    }
    return {
      subtotal,
      deliveryFee: zone.fee,
      total: subtotal + (zone.fee || 0),
      currency: zone.currency || inventory.currency,
      distanceKm: zone.distanceKm,
      estimated: true,
      deliveryAvailable: true,
    };
  },

  async create(
    actor: AuthUserPayload,
    input: {
      pharmacyId: string;
      medicineId: string;
      quantity: number;
      fulfillmentMethod: 'pickup' | 'delivery';
      deliveryAddress?: string;
      deliveryNotes?: string;
      deliveryLat?: number;
      deliveryLng?: number;
      contactPhone: string;
      consent: boolean;
    },
    file?: Express.Multer.File
  ) {
    if (actor.role !== 'patient' && actor.role !== 'admin') {
      throw new ForbiddenError('Only a patient can send a medicine order');
    }
    if (!input.consent) throw new BadRequestError('Confirm that the pharmacy may review this order');

    const [pharmacy, medicine, inventory] = await Promise.all([
      pharmacyRepo.findById(input.pharmacyId),
      medicineRepo.findById(input.medicineId),
      pharmacyRepo.findInventoryItem(input.pharmacyId, input.medicineId),
    ]);
    if (!pharmacy) throw new NotFoundError('Pharmacy not found');
    if (!medicine) throw new NotFoundError('Medicine not found');
    if (!inventory) throw new NotFoundError('This pharmacy has not listed that medicine');
    if (inventory.stockStatus === 'out_of_stock') {
      throw new BadRequestError('This pharmacy reports the medicine as out of stock');
    }
    if (typeof inventory.quantity === 'number' && input.quantity > inventory.quantity) {
      throw new BadRequestError('The requested quantity is higher than the reported stock');
    }

    let deliveryFee = 0;
    if (input.fulfillmentMethod === 'delivery') {
      if (medicine.pickupOnly) {
        throw new BadRequestError('Pickup only. This medicine is not sent by delivery.');
      }
      if (!pharmacy.deliveryAvailable) {
        throw new BadRequestError("This pharmacy doesn't deliver to this address");
      }
      if (!input.deliveryAddress?.trim()) throw new BadRequestError('Add a delivery address');
      if (input.deliveryLat === undefined || input.deliveryLng === undefined) {
        throw new BadRequestError('Place the delivery pin on the map');
      }
      const zone = await quoteDelivery(input.pharmacyId, input.deliveryLat, input.deliveryLng);
      if (!zone.available || zone.fee === undefined) {
        throw new BadRequestError(zone.message || "This pharmacy doesn't deliver to this address");
      }
      deliveryFee = zone.fee;
    }

    const needsPrescription = medicine.prescriptionRequired;
    if (needsPrescription && !file) {
      throw new BadRequestError('Upload the prescription. Only the pharmacist can see it.');
    }

    const status: OrderStatus = needsPrescription ? 'verifying_prescription' : 'requested';
    const subtotal = inventory.price * input.quantity;
    const order = await OrderModel.create({
      userId: actor.userId,
      pharmacyId: pharmacy._id,
      fulfillmentMethod: input.fulfillmentMethod,
      status,
      deliveryAddress: input.deliveryAddress,
      deliveryNotes: input.deliveryNotes,
      deliveryLat: input.deliveryLat,
      deliveryLng: input.deliveryLng,
      contactPhone: input.contactPhone,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      currency: inventory.currency || 'RWF',
      paymentMethod: 'pay_on_delivery',
      prescriptionStatus: needsPrescription ? 'pending' : 'not_required',
      handoverCodeHash: 'pending',
      isDemo: Boolean(medicine.isDemo || pharmacy.isDemo),
    });
    order.handoverCodeHash = hashCode(handoverCode(order._id.toString()));
    if (file) {
      const destDir = path.join(env.uploadDirAbsolute, 'prescriptions', actor.userId, order._id.toString());
      fs.mkdirSync(destDir, { recursive: true });
      const dest = path.join(destDir, path.basename(file.filename));
      fs.renameSync(file.path, dest);
      order.prescriptionFilePath = path.relative(env.uploadDirAbsolute, dest);
    }
    await order.save();
    await OrderItemModel.create({
      orderId: order._id,
      medicineId: medicine._id,
      quantity: input.quantity,
      unitPrice: inventory.price,
      substitutionStatus: 'none',
    });
    await recordEvent(order, undefined, status, actor, 'Order sent. The pharmacy still needs to confirm it.');

    const loaded = await loadOrder(order._id.toString());
    return present(loaded, actor);
  },

  async list(actor: AuthUserPayload) {
    const filter: Record<string, unknown> = {};
    if (actor.role === 'patient') filter.userId = actor.userId;
    else if (actor.role === 'pharmacy_admin') {
      if (!actor.managedPharmacyId) throw new ForbiddenError('No pharmacy assigned to this account');
      filter.pharmacyId = actor.managedPharmacyId;
    } else if (actor.role === 'rider') {
      const rider = await riderFor(actor);
      filter.riderId = rider._id;
    } else if (actor.role !== 'admin') {
      throw new ForbiddenError();
    }
    const orders = await OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate({ path: 'pharmacyId', populate: { path: 'facilityId', select: 'facilityName phone address isDemo' } })
      .populate('userId', 'fullName phone');
    const ids = orders.map((order) => order._id);
    const items = await OrderItemModel.find({ orderId: { $in: ids } }).populate(
      'medicineId',
      'medicineName strength dosageForm'
    );
    return Promise.all(
      orders.map(async (order) => {
        if (actor.role === 'rider') return present(await loadOrder(order._id.toString()), actor);
        return {
          ...order.toObject(),
          items: items.filter((item) => item.orderId.toString() === order._id.toString()),
        };
      })
    );
  },

  async get(orderId: string, actor: AuthUserPayload) {
    return present(await loadOrder(orderId), actor);
  },

  async cancel(orderId: string, actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    if (actor.role !== 'patient' || idOf(order.userId) !== actor.userId) {
      throw new ForbiddenError('You can only cancel your own order');
    }
    if (!PATIENT_CANCEL_STATUSES.includes(order.status)) {
      throw new BadRequestError('This order can only be cancelled before the pharmacy starts preparing it');
    }
    await move(order, 'cancelled', actor, 'Cancelled by the patient');
    return present(await loadOrder(orderId), actor);
  },

  async acceptQuote(orderId: string, actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    if (idOf(order.userId) !== actor.userId) throw new ForbiddenError('You can only accept your own quote');
    const items = await OrderItemModel.find({ orderId: order._id });
    if (items.some((item) => item.substitutionStatus === 'proposed')) {
      throw new BadRequestError('Accept or decline the pharmacist’s proposed change before accepting the quote');
    }
    await move(order, 'confirmed', actor, 'Patient accepted the quote');
    return present(await loadOrder(orderId), actor);
  },

  async decideSubstitution(orderId: string, itemId: string, decision: 'accepted' | 'declined', actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    if (idOf(order.userId) !== actor.userId) throw new ForbiddenError('You can only respond to your own order');
    if (order.status !== 'quoted') throw new BadRequestError('A change can only be accepted while the quote is open');
    const item = await OrderItemModel.findOne({ _id: itemId, orderId: order._id });
    if (!item || item.substitutionStatus !== 'proposed' || !item.substitutionMedicineId) {
      throw new BadRequestError('There is no proposed change on this item');
    }
    if (decision === 'declined') {
      item.substitutionStatus = 'declined';
      item.substitutionMedicineId = undefined;
      item.substitutionUnitPrice = undefined;
      await item.save();
      await recordEvent(order, order.status, order.status, actor, 'Patient declined the proposed change');
    } else {
      item.substitutionOfMedicineId = item.medicineId;
      item.medicineId = item.substitutionMedicineId;
      item.unitPrice = item.substitutionUnitPrice ?? item.unitPrice;
      item.substitutionStatus = 'accepted';
      await item.save();
      await recalc(order);
      await recordEvent(order, order.status, order.status, actor, 'Patient accepted the proposed change');
    }
    return present(await loadOrder(orderId), actor);
  },

  async rate(orderId: string, rating: number, comment: string | undefined, actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    if (idOf(order.userId) !== actor.userId) throw new ForbiddenError('You can only rate your own order');
    if (order.status !== 'delivered' && order.status !== 'picked_up') {
      throw new BadRequestError('You can rate the order after it is delivered or picked up');
    }
    order.rating = rating;
    order.ratingComment = comment;
    await order.save();
    return present(order, actor);
  },

  async reviewPrescription(orderId: string, decision: 'approved' | 'rejected', reason: string | undefined, actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    assertPharmacy(actor, idOf(order.pharmacyId));
    if (order.status !== 'verifying_prescription') {
      throw new BadRequestError('This order is not waiting on a prescription check');
    }
    if (decision === 'rejected') {
      if (!reason?.trim()) throw new BadRequestError('Add the reason for rejecting the prescription');
      order.prescriptionStatus = 'rejected';
      order.declineReason = reason.trim();
      await order.save();
      await move(order, 'declined', actor, reason.trim());
    } else {
      order.prescriptionStatus = 'approved';
      await order.save();
      await recordEvent(order, order.status, order.status, actor, 'Prescription approved');
    }
    return present(await loadOrder(orderId), actor);
  },

  async sendQuote(
    orderId: string,
    input: {
      items: Array<{ itemId: string; unitPrice: number }>;
      deliveryFee?: number;
      eta?: string;
      substitution?: { itemId: string; medicineId: string; unitPrice: number; reason: string };
    },
    actor: AuthUserPayload
  ) {
    const order = await loadOrder(orderId);
    assertPharmacy(actor, idOf(order.pharmacyId));
    const items = await OrderItemModel.find({ orderId: order._id });
    for (const patch of input.items) {
      const item = items.find((entry) => entry._id.toString() === patch.itemId);
      if (!item) throw new BadRequestError('One of the quoted items is not on this order');
      item.unitPrice = patch.unitPrice;
      await item.save();
    }
    if (input.substitution) {
      if (!input.substitution.reason?.trim()) throw new BadRequestError('A proposed change needs a reason');
      const item = items.find((entry) => entry._id.toString() === input.substitution!.itemId);
      if (!item) throw new BadRequestError('The item for the proposed change was not found');
      const medicine = await medicineRepo.findById(input.substitution.medicineId);
      if (!medicine) throw new NotFoundError('Substitute medicine not found');
      if (order.fulfillmentMethod === 'delivery' && medicine.pickupOnly) {
        throw new BadRequestError('That medicine is pickup only, so it cannot be proposed for delivery');
      }
      item.substitutionMedicineId = medicine._id;
      item.substitutionUnitPrice = input.substitution.unitPrice;
      item.substitutionReason = input.substitution.reason.trim();
      item.substitutionStatus = 'proposed';
      await item.save();
    }
    order.deliveryFee = order.fulfillmentMethod === 'delivery' ? input.deliveryFee ?? order.deliveryFee : 0;
    order.eta = input.eta;
    await order.save();
    await recalc(order);
    await move(order, 'quoted', actor, input.substitution ? 'Quote sent with a proposed change' : 'Quote sent');
    return present(await loadOrder(orderId), actor);
  },

  async decline(orderId: string, reason: string, actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    assertPharmacy(actor, idOf(order.pharmacyId));
    if (!reason?.trim()) throw new BadRequestError('Add the reason for declining the order');
    order.declineReason = reason.trim();
    await order.save();
    await move(order, 'declined', actor, reason.trim());
    return present(await loadOrder(orderId), actor);
  },

  async advance(
    orderId: string,
    action: 'start_preparing' | 'mark_ready' | 'assign_rider' | 'picked_up',
    actor: AuthUserPayload,
    extra?: { riderId?: string; handoverCode?: string }
  ) {
    const order = await loadOrder(orderId);
    assertPharmacy(actor, idOf(order.pharmacyId));
    if (action === 'start_preparing') await move(order, 'preparing', actor, 'Pharmacy started preparing the order');
    else if (action === 'mark_ready') await move(order, 'ready', actor, 'Order is ready');
    else if (action === 'assign_rider') {
      if (order.fulfillmentMethod !== 'delivery') throw new BadRequestError('Pickup orders do not use a rider');
      if (order.status !== 'ready') throw new BadRequestError('Assign a rider once the order is ready');
      const rider = await RiderModel.findById(extra?.riderId);
      if (!rider || !rider.active || rider.pharmacyId.toString() !== idOf(order.pharmacyId)) {
        throw new BadRequestError('Choose an active rider from this pharmacy');
      }
      order.riderId = rider._id;
      await order.save();
      await recordEvent(order, order.status, order.status, actor, `Rider assigned: ${rider.name}`);
    } else if (action === 'picked_up') {
      if (order.fulfillmentMethod !== 'pickup') throw new BadRequestError('This order is for delivery');
      if (!codesMatch(order, extra?.handoverCode)) {
        throw new BadRequestError('The handover code does not match');
      }
      await move(order, 'picked_up', actor, 'Picked up by the patient');
    }
    return present(await loadOrder(orderId), actor);
  },

  async riderAction(
    orderId: string,
    action: 'picked_up' | 'delivered' | 'failed',
    actor: AuthUserPayload,
    extra?: { handoverCode?: string; reason?: string; lat?: number; lng?: number }
  ) {
    const order = await loadOrder(orderId);
    const rider = await riderFor(actor);
    if (idOf(order.riderId) !== rider._id.toString()) {
      throw new ForbiddenError('This delivery is not assigned to you');
    }
    if (action === 'picked_up') {
      await move(order, 'out_for_delivery', actor, 'Rider picked up the sealed package');
      const pharmacy = order.pharmacyId as unknown as { facilityId?: { location?: { coordinates?: number[] } } };
      const coordinates = pharmacy.facilityId?.location?.coordinates;
      if (coordinates) {
        await RiderLocationModel.findOneAndUpdate(
          { orderId: order._id },
          { riderId: rider._id, orderId: order._id, lng: coordinates[0], lat: coordinates[1] },
          { upsert: true, new: true }
        );
      }
    } else if (action === 'delivered') {
      if (!codesMatch(order, extra?.handoverCode)) throw new BadRequestError('The handover code does not match');
      await move(order, 'delivered', actor, 'Delivered to the patient');
    } else {
      if (!extra?.reason?.trim()) throw new BadRequestError('Add the reason the delivery could not be completed');
      order.declineReason = extra.reason.trim();
      await order.save();
      await move(order, 'failed_delivery', actor, extra.reason.trim());
    }
    return present(await loadOrder(orderId), actor);
  },

  async updateLocation(orderId: string, lat: number, lng: number, actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    const rider = await riderFor(actor);
    if (idOf(order.riderId) !== rider._id.toString()) throw new ForbiddenError('This delivery is not assigned to you');
    if (order.status !== 'out_for_delivery') throw new BadRequestError('Location is shared only while the order is out for delivery');
    const location = await RiderLocationModel.findOneAndUpdate(
      { orderId: order._id },
      { riderId: rider._id, lat, lng },
      { upsert: true, new: true }
    );
    return { lat: location.lat, lng: location.lng, updatedAt: location.updatedAt };
  },

  async prescriptionFile(orderId: string, actor: AuthUserPayload) {
    const order = await loadOrder(orderId);
    if (actor.role === 'rider') throw new ForbiddenError('Riders cannot open prescriptions');
    await assertReader(order, actor);
    if (!order.prescriptionFilePath) throw new NotFoundError('No prescription was uploaded');
    const absolute = path.resolve(env.uploadDirAbsolute, order.prescriptionFilePath);
    if (!absolute.startsWith(env.uploadDirAbsolute)) throw new ForbiddenError('Invalid prescription path');
    if (!fs.existsSync(absolute)) throw new NotFoundError('Prescription file is missing');
    return absolute;
  },

  async listRiders(actor: AuthUserPayload) {
    if (actor.role === 'rider') {
      const rider = await riderFor(actor);
      return [rider];
    }
    const pharmacyId = actor.role === 'admin' ? undefined : actor.managedPharmacyId;
    if (!pharmacyId && actor.role !== 'admin') throw new ForbiddenError('No pharmacy assigned to this account');
    return RiderModel.find(pharmacyId ? { pharmacyId, active: true } : { active: true }).sort({ name: 1 });
  },

  async demoStep() {
    if (!env.demoMode) throw new ForbiddenError('Demo controls are turned off');
    const order = await OrderModel.findOne({
      fulfillmentMethod: 'delivery',
      status: { $in: ['ready', 'out_for_delivery'] },
    }).sort({ updatedAt: -1 });
    if (!order) throw new NotFoundError('No delivery is ready to move');
    const loaded = await loadOrder(order._id.toString());
    const actor: AuthUserPayload = { userId: 'demo', email: 'demo', role: 'admin' };
    const pharmacy = loaded.pharmacyId as unknown as { facilityId?: { location?: { coordinates?: number[] } } };
    const origin = pharmacy.facilityId?.location?.coordinates;
    if (loaded.status === 'ready') {
      if (!loaded.riderId) {
        const rider = await RiderModel.findOne({ pharmacyId: idOf(loaded.pharmacyId), active: true });
        if (!rider) throw new NotFoundError('This pharmacy has no demo rider');
        loaded.riderId = rider._id;
        await loaded.save();
      }
      await move(loaded, 'out_for_delivery', actor, 'Demo: rider picked up the sealed package');
      if (origin) {
        await RiderLocationModel.findOneAndUpdate(
          { orderId: loaded._id },
          { riderId: loaded.riderId, lng: origin[0], lat: origin[1] },
          { upsert: true }
        );
      }
    } else if (origin && loaded.deliveryLat !== undefined && loaded.deliveryLng !== undefined) {
      const current = await RiderLocationModel.findOne({ orderId: loaded._id });
      const from = current ? { lng: current.lng, lat: current.lat } : { lng: origin[0], lat: origin[1] };
      const next = {
        lng: from.lng + (loaded.deliveryLng - from.lng) * 0.28,
        lat: from.lat + (loaded.deliveryLat - from.lat) * 0.28,
      };
      await RiderLocationModel.findOneAndUpdate(
        { orderId: loaded._id },
        { riderId: loaded.riderId, ...next },
        { upsert: true }
      );
    }
    return present(await loadOrder(order._id.toString()), { userId: idOf(loaded.userId), email: '', role: 'patient' });
  },

  async medicineOffers(medicineId: string) {
    const medicine = await medicineRepo.findById(medicineId);
    if (!medicine) throw new NotFoundError('Medicine not found');
    const inventory = await pharmacyRepo.findInventoryByMedicineIds([medicine._id as Types.ObjectId]);
    const facilityIds = inventory
      .map((item) => idOf((item.pharmacyId as unknown as { facilityId?: unknown })?.facilityId))
      .filter(Boolean);
    const links = await FacilityInsuranceModel.find({ facilityId: { $in: facilityIds } }).populate(
      'insuranceProviderId',
      'providerName shortCode'
    );
    const namesByFacility = new Map<string, string[]>();
    for (const link of links) {
      const key = link.facilityId.toString();
      const provider = link.insuranceProviderId as unknown as { providerName?: string };
      const list = namesByFacility.get(key) || [];
      if (provider?.providerName) list.push(provider.providerName);
      namesByFacility.set(key, list);
    }
    const offers = inventory.map((item) => {
      const pharmacy = item.pharmacyId as unknown as {
        _id: Types.ObjectId;
        deliveryAvailable?: boolean;
        facilityId?: {
          _id: Types.ObjectId;
          facilityName?: string;
          address?: string;
          city?: string;
          district?: string;
          phone?: string;
          location?: { type?: string; coordinates?: number[] };
          operatingHours?: unknown;
          is24Hours?: boolean;
          isDemo?: boolean;
          verificationStatus?: string;
        };
      };
      const facility = pharmacy.facilityId;
      return {
        pharmacyId: pharmacy._id,
        pharmacyName: facility?.facilityName || 'Pharmacy',
        address: facility?.address,
        city: facility?.city,
        district: facility?.district,
        phone: facility?.phone,
        location: facility?.location,
        operatingHours: facility?.operatingHours,
        is24Hours: facility?.is24Hours,
        deliveryAvailable: Boolean(pharmacy.deliveryAvailable),
        price: item.price,
        currency: item.currency,
        stockStatus: item.stockStatus,
        quantity: item.quantity,
        lastUpdatedAt: item.lastUpdatedAt,
        insuranceNames: namesByFacility.get(facility?._id?.toString() || '') || [],
        isDemo: item.isDemo,
        verificationStatus: facility?.verificationStatus,
      };
    });
    return {
      medicine,
      offers,
      safetyNotice:
        'Prices and stock are reported by the pharmacy and stay estimated until the pharmacy confirms the order. MobiCare does not choose or substitute a medicine.',
    };
  },

  async categories() {
    const values = await MedicineModel.distinct('category');
    return (values as string[]).filter(Boolean).sort();
  },
};
