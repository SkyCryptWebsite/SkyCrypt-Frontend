import { formatHex } from "culori";

/** Converts any CSS color to the `#rrggbb` that `<input type="color">` needs. */
export function oklchToHex(color: string): string {
  return formatHex(color) ?? "#000000";
}
