export type UserRole = 'patient' | 'facility_admin' | 'pharmacy_admin' | 'rider' | 'admin';

export type VerificationStatus = 'verified' | 'pending' | 'unverified' | 'demo';

export type FacilityType =
  | 'hospital'
  | 'clinic'
  | 'laboratory'
  | 'pharmacy'
  | 'specialist_center'
  | 'maternity'
  | 'other';

export type ServiceCategory =
  | 'consultation'
  | 'laboratory'
  | 'imaging'
  | 'maternity'
  | 'dental'
  | 'pharmacy'
  | 'specialist'
  | 'emergency'
  | 'preventive'
  | 'other';

export type RequestStatus =
  | 'pending'
  | 'confirmed'
  | 'declined'
  | 'rescheduled'
  | 'cancelled'
  | 'completed';

export type MedicineRequestStatus =
  | 'pending'
  | 'prescription_review'
  | 'confirmed'
  | 'ready_for_collection'
  | 'out_for_delivery'
  | 'completed'
  | 'declined'
  | 'cancelled';

export interface AuthUserPayload {
  userId: string;
  email: string;
  role: UserRole;
  managedFacilityId?: string;
  managedPharmacyId?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
