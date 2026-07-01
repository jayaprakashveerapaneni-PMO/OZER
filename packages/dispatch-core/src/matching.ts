import { GeoPoint, Worker, isWorkerEligible } from "@ozer/shared-types";
import { distanceKm } from "./geo";
import { WorkerRegistry } from "./workerRegistry";

export interface MatchRequest {
  pickup: GeoPoint;
  requiredSkillIds: string[];
  /** Worker IDs to exclude — used by backup dispatch to avoid re-matching the late worker. */
  excludeWorkerIds?: string[];
}

export interface MatchResult {
  worker: Worker;
  distanceKm: number;
}

/**
 * FR-05: match a booking to the nearest eligible, available, verified
 * worker within their configured working radius, sorted by proximity then
 * rating. Returns null (never a false match) if no eligible worker exists —
 * this is what lets the Booking service honor FR-04 (show next available
 * slot instead of a false confirmation).
 *
 * Jira: OZER-53 (geospatial index + matching query), OZER-16 (story).
 */
export function matchNearestWorker(
  registry: WorkerRegistry,
  request: MatchRequest
): MatchResult | null {
  const excluded = new Set(request.excludeWorkerIds ?? []);

  const candidates: MatchResult[] = registry
    .all()
    .filter((w) => !excluded.has(w.workerId))
    .filter(isWorkerEligible)
    .filter((w) =>
      request.requiredSkillIds.every((skill) =>
        w.skillCatalogItemIds.includes(skill)
      )
    )
    .map((w) => ({ worker: w, distanceKm: distanceKm(request.pickup, w.location) }))
    .filter((c) => c.distanceKm <= c.worker.workingRadiusKm);

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => {
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return b.worker.ratingScore - a.worker.ratingScore;
  });

  return candidates[0];
}
