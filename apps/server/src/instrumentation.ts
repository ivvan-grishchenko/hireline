import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} from '@opentelemetry/core';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { B3Propagator } from '@opentelemetry/propagator-b3';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_SERVICE_NAME,
} from '@opentelemetry/semantic-conventions';

const serviceName = process.env['OTEL_SERVICE_NAME'] ?? '@hireline/server';
const otlpEndpoint = process.env['OTEL_EXPORTER_OTLP_ENDPOINT'] ?? 'http://localhost:4318';

const otelSdk = new NodeSDK({
  instrumentations: [getNodeAutoInstrumentations()],
  metricReaders: [
    new PeriodicExportingMetricReader({
      exportIntervalMillis: 10_000,
      exporter: new OTLPMetricExporter({ url: `${otlpEndpoint}/v1/metrics` }),
    }),
  ],
  resource: resourceFromAttributes({
    [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]: process.env['NODE_ENV'] ?? 'development',
    [ATTR_SERVICE_NAME]: serviceName,
  }),
  textMapPropagator: new CompositePropagator({
    propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator(), new B3Propagator()],
  }),
  traceExporter: new OTLPTraceExporter({ url: `${otlpEndpoint}/v1/traces` }),
});

process.on('SIGTERM', () => {
  otelSdk
    .shutdown()
    // oxlint-disable-next-line no-console
    .then(() => console.log('SDK shut down successfully'))
    // oxlint-disable-next-line no-console
    .catch((err) => console.error('Error shutting down SDK', err))
    .finally(() => process.exit(0));
});

export { otelSdk };
