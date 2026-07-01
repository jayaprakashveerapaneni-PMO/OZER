import request from "supertest";
import { createDispatchApp } from "../src/app";
import { seedWorkerRegistry } from "@ozer/dispatch-core";

describe("dispatch-service HTTP API (Jira OZER-54)", () => {
  const app = createDispatchApp(seedWorkerRegistry());

  test("POST /v1/dispatch/match returns a matched worker for an in-range request", async () => {
    const res = await request(app)
      .post("/v1/dispatch/match")
      .send({ pickup: { lat: 12.936, lng: 77.615 }, requiredSkillIds: ["dishwashing"] });

    expect(res.status).toBe(200);
    expect(res.body.matched).toBe(true);
    expect(res.body.workerId).toBe("worker-meena");
  });

  test("POST /v1/dispatch/match returns matched:false instead of a fake worker when none is eligible", async () => {
    const res = await request(app)
      .post("/v1/dispatch/match")
      .send({ pickup: { lat: 28.6139, lng: 77.209 }, requiredSkillIds: ["house-help"] });

    expect(res.status).toBe(200);
    expect(res.body.matched).toBe(false);
  });

  test("POST /v1/dispatch/match validates required fields", async () => {
    const res = await request(app).post("/v1/dispatch/match").send({});
    expect(res.status).toBe(400);
  });

  test("POST /v1/dispatch/backup excludes the late worker from the search", async () => {
    const res = await request(app)
      .post("/v1/dispatch/backup")
      .send({
        pickup: { lat: 12.9352, lng: 77.6146 },
        requiredSkillIds: ["house-help"],
        lateWorkerId: "worker-meena",
      });

    expect(res.status).toBe(200);
    expect(res.body.matched).toBe(true);
    expect(res.body.workerId).not.toBe("worker-meena");
  });
});
