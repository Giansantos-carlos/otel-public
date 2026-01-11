import { WebTracerProvider } from '@opentelemetry/sdk-trace-web';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ZoneContextManager } from '@opentelemetry/context-zone';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { FetchInstrumentation } from '@opentelemetry/instrumentation-fetch';
import { XMLHttpRequestInstrumentation } from '@opentelemetry/instrumentation-xml-http-request';

const resource = new Resource({
  [SemanticResourceAttributes.SERVICE_NAME]: 'frontend',
  [SemanticResourceAttributes.SERVICE_VERSION]: '1.0.0',
});

const traceExporter = new OTLPTraceExporter({
  // When running the frontend in the browser (localhost), send traces to the API Gateway
  // proxy I added at /otel-collector/v1/traces to avoid CORS issues.
  url: (typeof window !== 'undefined' && window.location.hostname === 'localhost')
    ? 'http://localhost:3000/otel-collector/v1/traces'
    : (process.env.REACT_APP_OTEL_EXPORTER_OTLP_ENDPOINT || 'http://otel-collector:4318/v1/traces'),
});

const provider = new WebTracerProvider({
  resource: resource,
});

provider.addSpanProcessor(new BatchSpanProcessor(traceExporter));

// Get the gateway URL to configure trace propagation
const getGatewayUrl = () => {
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return 'http://localhost:3000';
  }
  return process.env.REACT_APP_API_GATEWAY_URL || 'http://api-gateway:3000';
};

const gatewayUrl = getGatewayUrl();

// Register instrumentations for fetch and XHR (axios uses XHR)
// This ensures all HTTP requests from the frontend are traced and propagate trace context
registerInstrumentations({
  instrumentations: [
    new FetchInstrumentation({
      // Propagate trace headers to the API Gateway (and any other services)
      propagateTraceHeaderCorsUrls: [
        new RegExp(`^${gatewayUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
        /http:\/\/localhost:3000/,
        /http:\/\/api-gateway/,
        /http:\/\/api-gateway:3000/,
      ],
      // Clear timings to avoid conflicts
      clearTimingResources: true,
    }),
    new XMLHttpRequestInstrumentation({
      // Propagate trace headers for XHR requests (used by axios)
      propagateTraceHeaderCorsUrls: [
        new RegExp(`^${gatewayUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
        /http:\/\/localhost:3000/,
        /http:\/\/api-gateway/,
        /http:\/\/api-gateway:3000/,
      ],
      // Clear timings to avoid conflicts
      clearTimingResources: true,
    }),
  ],
});

provider.register({
  contextManager: new ZoneContextManager(),
});

console.log('OpenTelemetry SDK initialized for Frontend');
console.log(`Gateway URL configured for trace propagation: ${gatewayUrl}`);

export default provider;

