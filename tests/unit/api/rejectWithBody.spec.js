// A rejected response: an object body is rejected with its status attached, any other body (an HTML error page)
// rejects the axios error itself, so the status stays readable either way.
import { describe, it, expect } from "vitest";
import { isConflict, isNotFound, rejectWithBody } from "@/api/createClient";

const axiosError = (status, data) => ({ isAxiosError: true, response: { status, data } });

describe("rejectWithBody", () => {
  it("rejects a JSON body with its status", async () => {
    const body = await rejectWithBody(axiosError(409, { detail: "taken" })).catch((e) => e);
    expect(body).toEqual({ detail: "taken" });
    expect(body.httpStatus).toBe(409);
    expect(isConflict(body)).toBe(true);
  });

  it("rejects the axios error for an HTML or empty body", async () => {
    for (const data of ["<html>404</html>", "", null]) {
      const err = axiosError(404, data);
      const rejected = await rejectWithBody(err).catch((e) => e);
      expect(rejected).toBe(err);
      expect(isNotFound(rejected)).toBe(true);
    }
  });
});
