import { matchNearestWorker } from "../src/matching";
import { seedWorkerRegistry, WorkerRegistry } from "../src/workerRegistry";

describe("matchNearestWorker (FR-05, Jira OZER-16 / OZER-53)", () => {
  let registry: WorkerRegistry;

  beforeEach(() => {
    registry = seedWorkerRegistry();
  });

  test("Given eligible verified workers within radius, when matching, then the nearest eligible worker is returned", () => {
    // Pickup very close to Meena (Koramangala) and skill she offers.
    const result = matchNearestWorker(registry, {
      pickup: { lat: 12.936, lng: 77.615 },
      requiredSkillIds: ["dishwashing"],
    });

    expect(result).not.toBeNull();
    expect(result!.worker.workerId).toBe("worker-meena");
  });

  test("Given an unverified worker is closest, when matching, then they are excluded and never returned", () => {
    // Pickup right next to the unverified worker's location.
    const result = matchNearestWorker(registry, {
      pickup: { lat: 12.934, lng: 77.615 },
      requiredSkillIds: ["house-help"],
    });

    expect(result).not.toBeNull();
    expect(result!.worker.workerId).not.toBe("worker-unverified");
  });

  test("Given no eligible worker exists in range, when matching, then null is returned (no false confirmation, FR-04)", () => {
    const result = matchNearestWorker(registry, {
      // Far outside any seeded worker's working radius.
      pickup: { lat: 28.6139, lng: 77.209 }, // Delhi
      requiredSkillIds: ["house-help"],
    });

    expect(result).toBeNull();
  });

  test("Given a required skill no seeded worker has, when matching, then null is returned", () => {
    const result = matchNearestWorker(registry, {
      pickup: { lat: 12.936, lng: 77.615 },
      requiredSkillIds: ["home-cook"],
    });

    expect(result).toBeNull();
  });
});
