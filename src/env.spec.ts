import { expect, it } from "vitest";
import { variables } from "./env";

it.for(["PUBLIC_PATREON_COLORED_HEART_CENTS", "PUBLIC_PATREON_ANY_EMOJI_CENTS"] as const)(
  "%s must be a positive whole number, because 0 would unlock the perk for everyone",
  (name) => {
    const validate = (value: string | undefined) => variables[name].schema["~standard"].validate(value);
    expect(validate("500")).toEqual({ value: 500 });
    for (const value of [undefined, "", "0", "-1", "4.99", "five"]) {
      expect(validate(value), String(value)).toHaveProperty("issues");
    }
  }
);
