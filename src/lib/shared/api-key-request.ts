import { z } from "zod";
import { API_USE_CASES, MAX_REQUESTED_RATE_LIMIT } from "#lib/shared/constants/developer";

export function parseGitHubLink(link: string) {
  // Not `URL.parse`, which needs Chrome 126 or Safari 18.
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (!["github.com", "www.github.com"].includes(url.hostname)) return null;
  const [owner, repo] = url.pathname.split("/").filter(Boolean);
  return { owner, repo };
}

/** A GitHub link without a repository doesn't show the project itself. */
export function needsProof(link: string) {
  const github = parseGitHubLink(link);
  return !!github && !github.repo;
}

// Shared so the request form can preflight with the same rules the server enforces.
export const apiKeyRequestSchema = z
  .object({
    // Better Auth's default maximum API key name length is 32.
    name: z.string().trim().min(3, "Use at least 3 characters.").max(32, "Use at most 32 characters."),
    useCase: z.enum(
      API_USE_CASES.map(({ value }) => value),
      "Choose what you’re building."
    ),
    url: z
      .url({ protocol: /^https?$/, hostname: z.regexes.domain, error: "Enter a full http(s) link." })
      .max(300, "Use a shorter link."),
    description: z
      .string()
      .trim()
      .min(30, "Tell us a bit more (at least 30 characters).")
      .max(1000, "Keep it under 1000 characters."),
    keyLocation: z.string().trim().max(500, "Keep it under 500 characters.").optional(),
    proof: z.string().trim().max(1000, "Keep it under 1000 characters.").optional(),
    // Unchecked checkboxes aren't submitted, so the field must default before it can be required.
    acceptTerms: z
      .boolean()
      .default(false)
      .refine((accepted) => accepted, "Accept the policies to continue."),
    // Underscore: never echoed back into the form, and tokens are single-use anyway.
    _captchaToken: z.string("Complete the captcha.").min(1, "Complete the captcha.").max(2048)
  })
  .refine(({ useCase, keyLocation }) => useCase !== "mod" || !!keyLocation, {
    path: ["keyLocation"],
    error: "Tell us which server keeps the key."
  })
  .refine(({ url, proof }) => !needsProof(url) || !!proof, {
    path: ["proof"],
    error: "Your link doesn’t show the project, so show us something else."
  });

export const rateLimitRequestSchema = z.object({
  requestedMax: z
    .number("Enter a number of requests.")
    .int("Use a whole number.")
    .positive("Use a positive number.")
    .max(MAX_REQUESTED_RATE_LIMIT, `Ask for at most ${MAX_REQUESTED_RATE_LIMIT.toLocaleString("en-US")} requests.`),
  reason: z
    .string()
    .trim()
    .min(30, "Tell us a bit more (at least 30 characters).")
    .max(1000, "Keep it under 1000 characters.")
});
