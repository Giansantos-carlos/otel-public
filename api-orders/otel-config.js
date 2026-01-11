const { initOpenTelemetry } = require('./shared/otel-config');

initOpenTelemetry({
  serviceName: 'api-orders',
  serviceVersion: '1.0.0',
});

