import { WebTracerProvider } from '@opentelemetry/sdk-trace-web';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ZoneContextManager } from '@opentelemetry/context-zone';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { FetchInstrumentation } from '@opentelemetry/instrumentation-fetch';
import { XMLHttpRequestInstrumentation } from '@opentelemetry/instrumentation-xml-http-request';

// The browser can't reach the OTEL Collector directly (different port = CORS),
// so traces go through the API Gateway proxy at /otel-collector/v1/traces instead.
const isLocalhost = typeof window !== 'undefined' && window.location.hostname === 'localhost';

export const gatewayUrl = isLocalhost
  ? 'http://localhost:3000'
  : import.meta.env.VITE_API_GATEWAY_URL || 'http://api-gateway:3000';

const traceExporter = new OTLPTraceExporter({
  url: isLocalhost
    ? `${gatewayUrl}/otel-collector/v1/traces`
    : import.meta.env.VITE_OTEL_EXPORTER_OTLP_ENDPOINT || 'http://otel-collector:4318/v1/traces',
});

const provider = new WebTracerProvider({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: 'frontend',
    [SemanticResourceAttributes.SERVICE_VERSION]: '1.0.0',
  }),
});

provider.addSpanProcessor(new BatchSpanProcessor(traceExporter));

const propagateTraceHeaderCorsUrls = [
  new RegExp(`^${gatewayUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
];

registerInstrumentations({
  instrumentations: [
    new FetchInstrumentation({ propagateTraceHeaderCorsUrls, clearTimingResources: true }),
    new XMLHttpRequestInstrumentation({ propagateTraceHeaderCorsUrls, clearTimingResources: true }),
  ],
});

provider.register({
  contextManager: new ZoneContextManager(),
});

console.log(`OpenTelemetry initialized for frontend — Gateway: ${gatewayUrl}`);

export default provider;
