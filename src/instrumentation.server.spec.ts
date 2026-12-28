import { trace } from "@opentelemetry/api";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  trace.disable();
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.for([
  ["0", false],
  ["1", true],
  [undefined, true]
] as const)("with OTEL_TRACES_SAMPLER_ARG=%s records a request: %s", async ([ratio, recorded]) => {
  vi.stubEnv("HYPERDX_OTLP_ENDPOINT", "http://localhost:1");
  vi.stubEnv("OTEL_TRACES_SAMPLER_ARG", ratio);
  await import("./instrumentation.server");

  expect(trace.getTracer("test").startSpan("request").isRecording()).toBe(recorded);
});
