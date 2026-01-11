const { initOpenTelemetry } = require('./shared/otel-config');

initOpenTelemetry({
  serviceName: 'api-products',
  serviceVersion: '1.0.0',
});

