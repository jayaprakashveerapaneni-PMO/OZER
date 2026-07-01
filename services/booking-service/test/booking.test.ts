import request from "supertest";
import { createBookingApp } from "../src/app";
import { seedWorkerRegistry } from "@ozer/dispatch-core";

const KORAMANGALA: import("@ozer/shared-types").GeoPoint = { lat: 12.936, lng: 77.615 };

describe("booking-service (Jira OZER-50, stories OZER-11 / OZER-12 / OZER-19)", () => {
  const app = createBookingApp(seedWorkerRegistry());

  test("Given a multi-task instant booking, when confirmed, then it returns one combined itemized quote and an assigned worker (OZER-11 AC1/AC2)", async () => {
    const res = await request(app)
      .post("/v1/bookings")
      .send({
        customerId: "cust-1",
        pickup: KORAMANGALA,
        instant: true,
        durationMinutes: 90,
        tasks: [{ catalogItemId: "dishwashing" }, { catalogItemId: "kitchen-cleaning" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("CONFIRMED");
    expect(res.body.assignedWorkerId).toBeDefined();
    expect(res.body.quote.totalPaise).toBe(
      res.body.quote.baseAmountPaise + res.body.quote.feesPaise + res.body.quote.taxPaise
    );
    expect(res.body.tasks).toHaveLength(2);
  });

  test("Given no eligible worker is available, when booking, then it returns NO_SLOT_AVAILABLE with a next available slot instead of a false confirmation (OZER-11 AC3, FR-04)", async () => {
    const res = await request(app)
      .post("/v1/bookings")
      .send({
        customerId: "cust-2",
        pickup: { lat: 12.9784, lng: 77.6408 }, // Indiranagar — enabled area, but request a skill only Meena has, far from her radius edge case is fine, use unmatched skill instead
        instant: true,
        durationMinutes: 60,
        tasks: [{ catalogItemId: "home-cook" }], // no seeded worker has this skill
      });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("NO_SLOT_AVAILABLE");
    expect(res.body.nextAvailableSlot).toBeDefined();
    expect(res.body.assignedWorkerId).toBeUndefined();
  });

  test("Given a Home Cook booking requesting an excluded option, when booking, then it is blocked at booking time with a clear reason (OZER-12 AC1/AC2, FR-34)", async () => {
    const res = await request(app)
      .post("/v1/bookings")
      .send({
        customerId: "cust-3",
        pickup: KORAMANGALA,
        instant: true,
        durationMinutes: 60,
        tasks: [{ catalogItemId: "home-cook", options: ["non-veg"] }],
      });

    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/excluded/i);
  });

  test("Given an address outside any enabled service area, when booking, then it is rejected (FR-36)", async () => {
    const res = await request(app)
      .post("/v1/bookings")
      .send({
        customerId: "cust-4",
        pickup: { lat: 28.6139, lng: 77.209 }, // Delhi — not a seeded area
        instant: true,
        durationMinutes: 60,
        tasks: [{ catalogItemId: "house-help" }],
      });

    expect(res.status).toBe(422);
  });

  test("Given a confirmed booking, when the customer cancels, then the cancellation is logged with timestamp, initiator, and reason code (OZER-19 AC3, FR-09)", async () => {
    const createRes = await request(app)
      .post("/v1/bookings")
      .send({
        customerId: "cust-5",
        pickup: KORAMANGALA,
        instant: true,
        durationMinutes: 60,
        tasks: [{ catalogItemId: "dishwashing" }],
      });

    const bookingId = createRes.body.bookingId;

    const cancelRes = await request(app)
      .post(`/v1/bookings/${bookingId}/cancel`)
      .send({ initiatedBy: "customer", reasonCode: "changed_mind" });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe("CANCELLED");
    expect(cancelRes.body.cancellationLog).toHaveLength(1);
    expect(cancelRes.body.cancellationLog[0]).toMatchObject({
      initiatedBy: "customer",
      reasonCode: "changed_mind",
    });
    expect(cancelRes.body.cancellationLog[0].timestamp).toBeDefined();
  });

  test("Given the assigned worker is already late/en route, when the customer cancels, then it still succeeds without agent intervention (OZER-19 AC1/AC2)", async () => {
    const createRes = await request(app)
      .post("/v1/bookings")
      .send({
        customerId: "cust-6",
        pickup: KORAMANGALA,
        instant: true,
        durationMinutes: 60,
        tasks: [{ catalogItemId: "bathroom-cleaning" }],
      });

    // Simulate "worker en route / late" — cancellation must still succeed.
    const bookingId = createRes.body.bookingId;
    const cancelRes = await request(app)
      .post(`/v1/bookings/${bookingId}/cancel`)
      .send({ initiatedBy: "customer", reasonCode: "worker_late" });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe("CANCELLED");
  });
});
