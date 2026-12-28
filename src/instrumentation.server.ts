import dc from "node:diagnostics_channel";
import { context, propagation, SpanKind, SpanStatusCode, trace, type Span } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { W3CTraceContextPropagator } from "@opentelemetry/core";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { registerInstrumentations } from "@opentelemetry/instrumentation";
import { UndiciInstrumentation } from "@opentelemetry/instrumentation-undici";
import {
  defaultResource,
  detectResources,
  envDetector,
  hostDetector,
  osDetector,
  processDetector,
  resourceFromAttributes,
  serviceInstanceIdDetector
} from "@opentelemetry/resources";
import {
  BatchSpanProcessor,
  ParentBasedSampler,
  TraceIdRatioBasedSampler,
  TracerProvider
} from "@opentelemetry/sdk-trace";

// Loaded before the app, so `$app/env` isn't available yet. Traces go to HyperDX alongside the evlog drain.
const endpoint = process.env.HYPERDX_OTLP_ENDPOINT;

type QueryMessage = {
  database: string;
  query?: string;
  command?: string;
  count?: number;
  host?: string;
  port?: number;
  error?: Error & { code?: string; severity?: string };
};

if (endpoint) {
  // Not NodeSDK, which also installs every gRPC, metrics, logs, Zipkin and Prometheus exporter.
  const contextManager = new AsyncLocalStorageContextManager();
  contextManager.enable();
  context.setGlobalContextManager(contextManager);
  propagation.setGlobalPropagator(new W3CTraceContextPropagator());

  const detectors = [serviceInstanceIdDetector, processDetector, hostDetector, osDetector, envDetector];
  const provider = new TracerProvider({
    resource: defaultResource()
      .merge(detectResources({ detectors }))
      .merge(resourceFromAttributes({ "service.name": "skycrypt-frontend" })),
    // TracerProvider ignores this variable.
    sampler: new ParentBasedSampler({
      root: new TraceIdRatioBasedSampler(Number(process.env.OTEL_TRACES_SAMPLER_ARG || 1))
    }),
    spanProcessors: [
      new BatchSpanProcessor({
        exporter: new OTLPTraceExporter({
          url: `${endpoint}/v1/traces`,
          headers: { authorization: process.env.HYPERDX_API_KEY ?? "" }
        })
      })
    ]
  });
  trace.setGlobalTracerProvider(provider);
  registerInstrumentations({ instrumentations: [new UndiciInstrumentation()] });
  process.on("sveltekit:shutdown", () => provider.shutdown());

  const tracer = trace.getTracer("postgres.js");
  const spans = new WeakMap<object, Span>();

  dc.tracingChannel<QueryMessage>("postgres:query").subscribe({
    start(x) {
      spans.set(
        x,
        tracer.startSpan(x.database, {
          kind: SpanKind.CLIENT,
          attributes: { "db.system.name": "postgresql", "db.namespace": x.database, "db.query.text": x.query }
        })
      );
    },
    error(x) {
      const span = spans.get(x);
      if (!span || !x.error) return;
      span.recordException(x.error);
      span.setStatus({ code: SpanStatusCode.ERROR, message: x.error.message });
      span.setAttribute("error.type", x.error.code ?? x.error.name);
      if (x.error.severity && x.error.code) span.setAttribute("db.response.status_code", x.error.code);
    },
    asyncEnd(x) {
      const span = spans.get(x);
      if (!span) return;
      span.setAttributes({
        "db.query.text": x.query,
        "db.operation.name": x.command,
        "db.response.returned_rows": x.count,
        "server.address": x.host,
        "server.port": x.port
      });
      if (x.command) span.updateName(`${x.command} ${x.database}`);
      span.end();
    },
    end() {},
    asyncStart() {}
  });
}
