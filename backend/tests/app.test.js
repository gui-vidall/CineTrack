import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("API CineTrack", () => {
  it("deve responder que a API está funcionando", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "API CineTrack está funcionando!",
    });
  });
});
