import { GeoPoint } from "@ozer/shared-types";
import { matchNearestWorker, MatchResult } from "./matching";
import { WorkerRegistry } from "./workerRegistry";

const DEFAULT_LATE_THRESHOLD_MINUTES = 5;

/**
 * FR-07: a worker is considered late enough to trigger backup dispatch once
 * their live ETA exceeds the originally promised ETA by more than the
 * configured threshold (default 5 minutes — configurable per FR-31).
 */
export function isLateEnoughForBackup(
  promisedEtaMinutes: number,
  currentEtaMinutes: number,
  thresholdMinutes: number = DEFAULT_LATE_THRESHOLD_MINUTES
): boolean {
  return currentEtaMinutes - promisedEtaMinutes > thresholdMinutes;
}

export interface BackupDispatchResult {
  triggered: true;
  match: MatchResult | null; // null => fall through to rebook/refund/credit (FR-16)
}

/**
 * FR-07: attempt to find a backup worker, excluding the original (late)
 * worker. Returns match: null when no backup exists so the caller can fall
 * back to the automatic rebook/refund/credit path (FR-16) rather than
 * leaving the customer stuck — this directly remediates Gap G2.
 *
 * Jira: OZER-59 (backup dispatch trigger), OZER-60 (no-backup fallback),
 * OZER-18 (story).
 */
export function triggerBackupDispatch(
  registry: WorkerRegistry,
  pickup: GeoPoint,
  requiredSkillIds: string[],
  lateWorkerId: string
): BackupDispatchResult {
  const match = matchNearestWorker(registry, {
    pickup,
    requiredSkillIds,
    excludeWorkerIds: [lateWorkerId],
  });

  return { triggered: true, match };
}
