import { isLateEnoughForBackup, triggerBackupDispatch } from "../src/backupDispatch";
import { seedWorkerRegistry, WorkerRegistry } from "../src/workerRegistry";

describe("Backup dispatch (FR-07, Jira OZER-18 / OZER-59 / OZER-60)", () => {
  test("Given ETA exceeds promised window by more than the threshold, when checked, then it is flagged late", () => {
    expect(isLateEnoughForBackup(10, 16)).toBe(true); // 6 min over default 5-min threshold
  });

  test("Given ETA exceeds promised window by exactly the threshold, when checked, then it is NOT flagged late", () => {
    expect(isLateEnoughForBackup(10, 15)).toBe(false); // exactly 5 min over
  });

  describe("triggerBackupDispatch", () => {
    let registry: WorkerRegistry;

    beforeEach(() => {
      registry = seedWorkerRegistry();
    });

    test("Given the original worker is late, when backup dispatch runs, then a different eligible worker is found and the original is excluded", () => {
      const result = triggerBackupDispatch(
        registry,
        { lat: 12.9352, lng: 77.6146 },
        ["house-help"],
        "worker-meena"
      );

      expect(result.triggered).toBe(true);
      expect(result.match).not.toBeNull();
      expect(result.match!.worker.workerId).not.toBe("worker-meena");
    });

    test("Given no backup worker is available, when backup dispatch runs, then match is null so the caller can fall back to rebook/refund/credit (FR-16)", () => {
      // Exclude both real eligible workers by picking a location + skill
      // combination only Meena satisfies, then exclude Meena herself.
      const result = triggerBackupDispatch(
        registry,
        { lat: 12.9352, lng: 77.6146 },
        ["kitchen-cleaning"],
        "worker-meena"
      );

      expect(result.triggered).toBe(true);
      expect(result.match).toBeNull();
    });
  });
});
