import express, { Express } from "express";
import {
  WorkerRegistry,
  seedWorkerRegistry,
  matchNearestWorker,
  triggerBackupDispatch,
} from "@ozer/dispatch-core";

/**
 * Dispatch Service — implements the internal API Specification endpoints:
 *   POST /v1/dispatch/match   (FR-05, Jira OZER-54)
 *   POST /v1/dispatch/backup  (FR-07, Jira OZER-59/OZER-60)
 *
 * In this dev-mode scaffold, worker state lives in an in-memory registry.
 * Production replaces WorkerRegistry with the geospatial index described in
 * the Technical & Non-Functional Requirements page, without changing this
 * route layer's contract.
 */
export function createDispatchApp(registry: WorkerRegistry = seedWorkerRegistry()): Express {
  const app = express();
  app.use(express.json());

  app.get("/healthz", (_req, res) => res.json({ status: "ok" }));

  app.post("/v1/dispatch/match", (req, res) => {
    const { pickup, requiredSkillIds } = req.body ?? {};
    if (!pickup || !Array.isArray(requiredSkillIds)) {
      return res.status(400).json({ error: "pickup and requiredSkillIds are required" });
    }

    const match = matchNearestWorker(registry, { pickup, requiredSkillIds });
    if (!match) {
      // FR-04: no false confirmation — caller decides what "no slot" means to the customer.
      return res.status(200).json({ matched: false });
    }

    return res.status(200).json({
      matched: true,
      workerId: match.worker.workerId,
      distanceKm: match.distanceKm,
    });
  });

  app.post("/v1/dispatch/backup", (req, res) => {
    const { pickup, requiredSkillIds, lateWorkerId } = req.body ?? {};
    if (!pickup || !Array.isArray(requiredSkillIds) || !lateWorkerId) {
      return res
        .status(400)
        .json({ error: "pickup, requiredSkillIds, and lateWorkerId are required" });
    }

    const result = triggerBackupDispatch(registry, pickup, requiredSkillIds, lateWorkerId);
    if (!result.match) {
      // FR-16 fallback: booking-service is responsible for issuing a
      // rebook/refund/credit when this comes back with no match.
      return res.status(200).json({ matched: false });
    }

    return res.status(200).json({
      matched: true,
      workerId: result.match.worker.workerId,
      distanceKm: result.match.distanceKm,
    });
  });

  return app;
}
