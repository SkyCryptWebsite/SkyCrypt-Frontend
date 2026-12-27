import { defineConfig } from "orval";

export default defineConfig({
  skycrypt: {
    input: {
      target: "http://localhost:8080/openapi.json",
      // The browser loads images by URL, so operations ending in "Image" get no client.
      filters: { mode: "exclude", operationIds: [/Image$/] }
    },
    output: {
      target: "./src/lib/shared/api/orval-generated.ts",
      client: "fetch",
      formatter: "oxfmt",
      override: {
        mutator: {
          path: "./src/lib/shared/api/mutator/custom-instance.ts",
          name: "customFetch"
        }
      }
    }
  },
  skycryptZod: {
    input: {
      target: "http://localhost:8080/openapi.json",
      filters: { mode: "exclude", operationIds: [/Image$/] }
    },
    output: {
      target: "./src/lib/shared/api/orval-generated-zod.ts",
      client: "zod",
      formatter: "oxfmt",
      override: { zod: { generate: { response: false } } }
    }
  }
});
