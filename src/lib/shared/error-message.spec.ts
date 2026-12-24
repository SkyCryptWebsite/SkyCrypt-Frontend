import { error } from "@sveltejs/kit";
import { describe, expect, it } from "vitest";
import { errorMessage, SESSION_EXPIRED } from "./error-message";

const thrown = (run: () => never) => {
  try {
    return run();
  } catch (cause) {
    return cause;
  }
};

describe("errorMessage", () => {
  it("shows what the server said, but not internal failures", () => {
    const conflict = thrown(() => error(409, "Already reviewed."));
    const crash = thrown(() => error(500, "Internal Error"));
    expect(errorMessage(conflict, "Fallback")).toBe("Already reviewed.");
    expect(errorMessage(crash, "Fallback")).toBe("Fallback");
    expect(errorMessage(new TypeError("Failed to fetch"), "Fallback")).toBe("Fallback");
  });

  it("explains errors from hooks, which reach the client without their message", () => {
    expect(
      errorMessage(
        thrown(() => error(401, "")),
        "Fallback"
      )
    ).toBe(SESSION_EXPIRED);
    expect(
      errorMessage(
        thrown(() => error(403, "")),
        "Fallback"
      )
    ).toBe("Fallback");
  });
});
