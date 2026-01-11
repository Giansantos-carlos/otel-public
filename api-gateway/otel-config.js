const { initOpenTelemetry } = require('./shared/otel-config');

initOpenTelemetry({
  serviceName: 'api-gateway',
  serviceVersion: '1.0.0',
});

