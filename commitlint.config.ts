import type { UserConfig } from "@commitlint/types";

const aiAttribution =
  /^co-authored-by:.*\b(claude|anthropic|copilot|codex|openai|gemini|cursor)\b|generated (with|by) (claude|copilot|codex)/im;

const config: UserConfig = {
  extends: ["@commitlint/config-conventional"],
  plugins: [
    {
      rules: {
        "no-ai-attribution": ({ raw }) => [
          !aiAttribution.test(raw ?? ""),
          "remove the AI co-author or attribution line"
        ]
      }
    }
  ],
  rules: {
    "no-ai-attribution": [2, "always"],
    // Git and GitHub wrap long lines. The 100 character limit only rejected good commits, whose files then slipped into the next one.
    "body-max-line-length": [0],
    "footer-max-line-length": [0]
  }
};

export default config;
