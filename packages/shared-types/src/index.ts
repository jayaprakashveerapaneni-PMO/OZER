/**
 * @ozer/shared-types
 *
 * Core data model shared across services, mirroring the ERD in Confluence
 * page "10. Data Model (ERD)" and the entities referenced throughout the
 * Functional Requirements (FR-01 .. FR-45).
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Backs SERVICE_CATALOG_ITEM (FR-35). */
export interface ServiceCatalogItem {
  catalogItemId: string;
  name: string;
  /** Base rate per hour, in minor currency units (paise) to avoid float issues. */
  baseRatePerHourPaise: number;
  active: boolean;
  /**
   * FR-34: business-rule exclusions enforced at booking time, not after
   * payment (e.g. Home Cook excludes non-veg / specialized-equipment prep).
   */
  exclusionTags: string[];
}

/** Backs SERVICE_AREA (FR-36). */
export interface ServiceArea {
  city: string;
  areaName: string;
  enabled: boolean;
  /** Simple bounding circle for the dev-mode geofence check. */
  center: GeoPoint;
  radiusKm: number;
}

export type WorkerStatus = "active" | "suspended";

/** Backs WORKER + VERIFICATION_RECORD (FR-10, FR-11, FR-12). */
export interface Worker {
  workerId: string;
  name: string;
  status: WorkerStatus;
  verification: {
    idVerified: boolean;
    backgroundCheckPassed: boolean;
    backgroundCheckExpiresAt: string; // ISO date
    trainingCompletedAt: string; // ISO date
  };
  ratingScore: number; // 0-5
  location: GeoPoint;
  /** FR-22: worker-controlled working radius. */
  workingRadiusKm: number;
  available: boolean;
  skillCatalogItemIds: string[];
}

/** Derived, read-only eligibility check result used across dispatch-core. */
export function isWorkerEligible(worker: Worker): boolean {
  const now = new Date();
  const bgExpires = new Date(worker.verification.backgroundCheckExpiresAt);
  return (
    worker.status === "active" &&
    worker.verification.idVerified &&
    worker.verification.backgroundCheckPassed &&
    bgExpires > now &&
    worker.available
  );
}

export type BookingStatus =
  | "PENDING_MATCH"
  | "CONFIRMED"
  | "EN_ROUTE"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SLOT_AVAILABLE";

/** Backs BOOKING_TASK (FR-33). */
export interface BookingTaskRequest {
  catalogItemId: string;
  /**
   * Sub-options selected for this task (e.g. "non-veg" for Home Cook).
   * Checked against ServiceCatalogItem.exclusionTags at booking time (FR-34).
   */
  options?: string[];
}

export interface QuoteBreakdown {
  baseAmountPaise: number;
  feesPaise: number;
  taxPaise: number;
  totalPaise: number;
}

export interface CancellationLogEntry {
  timestamp: string;
  initiatedBy: "customer" | "worker" | "platform";
  reasonCode: string;
}

/** Backs BOOKING (FR-01 .. FR-09). */
export interface Booking {
  bookingId: string;
  customerId: string;
  pickup: GeoPoint;
  city: string;
  areaName: string;
  instant: boolean;
  scheduledAt?: string;
  durationMinutes: number;
  tasks: BookingTaskRequest[];
  quote: QuoteBreakdown;
  status: BookingStatus;
  assignedWorkerId?: string;
  etaMinutes?: number;
  etaUpdatedAt?: string;
  nextAvailableSlot?: string;
  cancellationLog: CancellationLogEntry[];
  createdAt: string;
}
