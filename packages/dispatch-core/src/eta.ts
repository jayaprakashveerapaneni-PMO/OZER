import { GeoPoint } from "@ozer/shared-types";
import { distanceKm } from "./geo";

const DEFAULT_AVG_SPEED_KMH = 25;

/** FR-06: compute an ETA in whole minutes from distance and average speed. */
export function computeEtaMinutes(
  distanceKmValue: number,
  avgSpeedKmh: number = DEFAULT_AVG_SPEED_KMH
): number {
  const hours = distanceKmValue / avgSpeedKmh;
  return Math.max(1, Math.round(hours * 60));
}

export interface EtaSnapshot {
  distanceKm: number;
  etaMinutes: number;
  computedAt: string;
}

/**
 * FR-06: recompute ETA from the worker's current location. Intended to be
 * called on a 60-second cadence by a scheduler (Jira: OZER-56); the
 * scheduler itself is infra-specific (cron/queue) and left to the service
 * layer, but the pure computation lives here so it's independently testable.
 */
export function recomputeEta(
  pickup: GeoPoint,
  workerLocation: GeoPoint,
  avgSpeedKmh?: number
): EtaSnapshot {
  const d = distanceKm(pickup, workerLocation);
  return {
    distanceKm: Math.round(d * 100) / 100,
    etaMinutes: computeEtaMinutes(d, avgSpeedKmh),
    computedAt: new Date().toISOString(),
  };
}
