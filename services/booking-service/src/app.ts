import express, { Express } from "express";
import cors from "cors";
import { v4 as uuid } from "uuid";
import { Booking, BookingTaskRequest, GeoPoint } from "@ozer/shared-types";
import { WorkerRegistry, seedWorkerRegistry, matchNearestWorker, recomputeEta } from "@ozer/dispatch-core";
import { validateTasksAgainstCatalog } from "./catalog";
import { checkServiceableArea } from "./serviceAreas";
import { calculateQuote } from "./quote";
import { BookingStore } from "./store";

export interface CreateBookingRequest {
  customerId: string;
  pickup: GeoPoint;
  instant: boolean;
  scheduledAt?: string;
  durationMinutes: number;
  tasks: BookingTaskRequest[];
}

const NEXT_SLOT_OFFSET_MINUTES = 30;

/**
 * Booking Service — implements POST /v1/bookings and friends per the API
 * Specification (Jira: OZER-50, OZER-51, OZER-52 / stories OZER-11, OZER-12,
 * OZER-19).
 *
 * NOTE on the dispatch call: in production, this service calls
 * dispatch-service over HTTP (POST /v1/dispatch/match) per the API
 * Specification and ADR-004's service-boundary decision. This dev-mode
 * scaffold calls @ozer/dispatch-core's matching function directly against a
 * shared in-memory WorkerRegistry to keep the demo runnable without
 * standing up two servers — the contract (pickup + requiredSkillIds in,
 * matched worker or null out) is identical either way.
 */
export function createBookingApp(registry: WorkerRegistry = seedWorkerRegistry()): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());
  const store = new BookingStore();

  app.get("/healthz", (_req, res) => res.json({ status: "ok" }));

  app.post("/v1/bookings", (req, res) => {
    const body = req.body as Partial<CreateBookingRequest>;

    if (!body.customerId || !body.pickup || !body.durationMinutes || !body.tasks) {
      return res.status(400).json({
        error: "customerId, pickup, durationMinutes, and tasks are required",
      });
    }

    // FR-36: reject bookings outside enabled service areas.
    const areaCheck = checkServiceableArea(body.pickup);
    if (!areaCheck.serviceable) {
      return res.status(422).json({ error: "This address is not in a serviceable area yet." });
    }

    // FR-34: enforce catalog exclusion rules at booking time.
    const catalogValidation = validateTasksAgainstCatalog(body.tasks);
    if (!catalogValidation.valid) {
      return res.status(422).json({ error: catalogValidation.violation });
    }

    // FR-02 / FR-33: single itemized quote for the whole (multi-task) session.
    const quote = calculateQuote(catalogValidation.catalogItems, body.durationMinutes);

    const booking: Booking = {
      bookingId: uuid(),
      customerId: body.customerId,
      pickup: body.pickup,
      city: areaCheck.area!.city,
      areaName: areaCheck.area!.areaName,
      instant: body.instant ?? true,
      scheduledAt: body.scheduledAt,
      durationMinutes: body.durationMinutes,
      tasks: body.tasks,
      quote,
      status: "PENDING_MATCH",
      cancellationLog: [],
      createdAt: new Date().toISOString(),
    };

    if (booking.instant) {
      // FR-05: attempt to match nearest eligible worker at confirmation time.
      const requiredSkillIds = body.tasks.map((t) => t.catalogItemId);
      const match = matchNearestWorker(registry, { pickup: body.pickup, requiredSkillIds });

      if (match) {
        booking.status = "CONFIRMED";
        booking.assignedWorkerId = match.worker.workerId;
        const eta = recomputeEta(body.pickup, match.worker.location);
        booking.etaMinutes = eta.etaMinutes;
        booking.etaUpdatedAt = eta.computedAt;
      } else {
        // FR-04: never fake-confirm — show a next available slot instead.
        booking.status = "NO_SLOT_AVAILABLE";
        booking.nextAvailableSlot = new Date(
          Date.now() + NEXT_SLOT_OFFSET_MINUTES * 60 * 1000
        ).toISOString();
      }
    } else {
      // Scheduled booking: matching happens closer to the scheduled time in
      // production (out of scope for this dev-mode scaffold).
      booking.status = "CONFIRMED";
    }

    store.save(booking);
    return res.status(201).json(booking);
  });

  app.get("/v1/bookings/:id", (req, res) => {
    const booking = store.get(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    return res.json(booking);
  });

  app.post("/v1/bookings/:id/cancel", (req, res) => {
    const { initiatedBy, reasonCode } = req.body ?? {};
    if (!initiatedBy || !reasonCode) {
      return res.status(400).json({ error: "initiatedBy and reasonCode are required" });
    }

    // FR-08: allowed at any point before service start, no agent required.
    const booking = store.cancel(req.params.id, { initiatedBy, reasonCode });
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    return res.json(booking);
  });

  return app;
}
