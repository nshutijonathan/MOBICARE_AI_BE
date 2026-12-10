import { OrderStatus } from '../models/order.model';
import { BadRequestError } from '../utils/errors';

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  requested: ['quoted', 'declined', 'cancelled'],
  verifying_prescription: ['quoted', 'declined', 'cancelled'],
  quoted: ['confirmed', 'declined', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['out_for_delivery', 'picked_up'],
  out_for_delivery: ['delivered', 'failed_delivery'],
  delivered: [],
  picked_up: [],
  declined: [],
  cancelled: [],
  failed_delivery: [],
};

export const PATIENT_CANCEL_STATUSES: OrderStatus[] = [
  'requested',
  'verifying_prescription',
  'quoted',
  'confirmed',
];

export function assertTransition(from: OrderStatus, to: OrderStatus) {
  if (!NEXT[from].includes(to)) {
    throw new BadRequestError(`This order cannot move from ${from.replaceAll('_', ' ')} to ${to.replaceAll('_', ' ')}.`);
  }
}
