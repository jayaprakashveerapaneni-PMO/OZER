import { Worker } from "@ozer/shared-types";

/**
 * In-memory worker registry standing in for the geospatial index described
 * in the Technical & Non-Functional Requirements page. A production
 * implementation replaces this with a Postgres/PostGIS (or Redis geo) index
 * behind the same interface (Jira: OZER-53).
 */
export class WorkerRegistry {
  private workers: Map<string, Worker> = new Map();

  upsert(worker: Worker): void {
    this.workers.set(worker.workerId, worker);
  }

  get(workerId: string): Worker | undefined {
    return this.workers.get(workerId);
  }

  all(): Worker[] {
    return Array.from(this.workers.values());
  }
}

/** Seed data used for local dev/testing. Not shipped to production. */
export function seedWorkerRegistry(): WorkerRegistry {
  const registry = new WorkerRegistry();
  const future = new Date(Date.now() + 1000 * 60 * 60 * 24 * 200).toISOString();
  const past = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();

  registry.upsert({
    workerId: "worker-meena",
    name: "Meena",
    status: "active",
    verification: {
      idVerified: true,
      backgroundCheckPassed: true,
      backgroundCheckExpiresAt: future,
      trainingCompletedAt: past,
    },
    ratingScore: 4.8,
    location: { lat: 12.9352, lng: 77.6146 }, // Koramangala, Bangalore
    workingRadiusKm: 8,
    available: true,
    skillCatalogItemIds: ["house-help", "dishwashing", "kitchen-cleaning"],
  });

  registry.upsert({
    workerId: "worker-anjali",
    name: "Anjali",
    status: "active",
    verification: {
      idVerified: true,
      backgroundCheckPassed: true,
      backgroundCheckExpiresAt: future,
      trainingCompletedAt: past,
    },
    ratingScore: 4.6,
    location: { lat: 12.9784, lng: 77.6408 }, // Indiranagar, Bangalore
    workingRadiusKm: 6,
    available: true,
    skillCatalogItemIds: ["house-help", "laundry-help", "bathroom-cleaning"],
  });

  // Unverified worker — must never be matched (FR-10, Gap G5).
  registry.upsert({
    workerId: "worker-unverified",
    name: "Pending Verification",
    status: "active",
    verification: {
      idVerified: false,
      backgroundCheckPassed: false,
      backgroundCheckExpiresAt: past,
      trainingCompletedAt: past,
    },
    ratingScore: 0,
    location: { lat: 12.934, lng: 77.615 },
    workingRadiusKm: 10,
    available: true,
    skillCatalogItemIds: ["house-help"],
  });

  return registry;
}
