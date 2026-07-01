import { computeEtaMinutes, recomputeEta } from "../src/eta";

describe("ETA computation (FR-06, Jira OZER-17 / OZER-56)", () => {
  test("computeEtaMinutes scales with distance at the default average speed", () => {
    // 25 km/h default => 10km takes 24 minutes.
    expect(computeEtaMinutes(10)).toBe(24);
  });

  test("computeEtaMinutes never returns less than 1 minute", () => {
    expect(computeEtaMinutes(0.01)).toBeGreaterThanOrEqual(1);
  });

  test("recomputeEta reflects the worker's current location, not a stale one", () => {
    const pickup = { lat: 12.9352, lng: 77.6146 };
    const nearWorker = { lat: 12.9355, lng: 77.615 };
    const farWorker = { lat: 12.99, lng: 77.65 };

    const near = recomputeEta(pickup, nearWorker);
    const far = recomputeEta(pickup, farWorker);

    expect(near.etaMinutes).toBeLessThan(far.etaMinutes);
    expect(new Date(near.computedAt).getTime()).not.toBeNaN();
  });
});
