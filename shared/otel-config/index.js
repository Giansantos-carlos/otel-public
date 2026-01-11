const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');

/**
 * Initialize OpenTelemetry SDK for Node.js services
 * @param {Object} options - Configuration options
 * @param {string} options.serviceName - Name of the service
 * @param {string} [options.serviceVersion='1.0.0'] - Version of the service
 * @param {string} [options.otlpEndpoint] - OTLP endpoint URL (defaults to env var or collector)
 * @returns {NodeSDK} Initialized SDK instance
 */
function initOpenTelemetry({ serviceName, serviceVersion = '1.0.0', otlpEndpoint }) {
  const endpoint = otlpEndpoint || 
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 
    'http://otel-collector:4318/v1/traces';

  const sdk = new NodeSDK({
    resource: new Resource({
      [SemanticResourceAttributes.SERVICE_NAME]: serviceName,
      [SemanticResourceAttributes.SERVICE_VERSION]: serviceVersion,
    }),
    traceExporter: new OTLPTraceExporter({
      url: endpoint,
    }),
    instrumentations: [
      getNodeAutoInstrumentations({
        // Disable health check spans to reduce cost
        '@opentelemetry/instrumentation-express': {
          ignoreLayersByPath: ['/health'],
        },
        '@opentelemetry/instrumentation-http': {
          ignoreIncomingPaths: ['/health'],
        },
      }),
    ],
  });

  sdk.start();

  console.log(`OpenTelemetry SDK initialized for service: ${serviceName}`);

  return sdk;
}

module.exports = { initOpenTelemetry };

