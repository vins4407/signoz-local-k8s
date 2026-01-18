// =============================================================================
// OpenTelemetry Auto-Instrumentation Setup
// =============================================================================
// 
// This is ALL you need to set up - just like Datadog APM!
// Once this file is loaded, everything is automatically instrumented:
//
// ✅ HTTP requests (incoming Express routes)
// ✅ HTTP clients (axios, fetch, http/https modules)
// ✅ Database clients (pg, mysql2, mongodb, redis, etc.)
// ✅ Message queues (amqplib, kafkajs, etc.)
// ✅ Logging (winston, bunyan, pino - auto trace correlation)
// ✅ gRPC calls
// ✅ GraphQL queries
// ✅ DNS lookups
// ✅ And many more...
//
// See full list: https://www.npmjs.com/package/@opentelemetry/auto-instrumentations-node
// =============================================================================

'use strict';

const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-grpc');
const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-grpc');
const { OTLPLogExporter } = require('@opentelemetry/exporter-logs-otlp-grpc');
const { PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');
const { BatchLogRecordProcessor, LoggerProvider } = require('@opentelemetry/sdk-logs');
const { logs } = require('@opentelemetry/api-logs');

// =============================================================================
// Configuration - Only these environment variables needed (like Datadog)
// =============================================================================
const OTEL_EXPORTER_OTLP_ENDPOINT = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4317';
const OTEL_SERVICE_NAME = process.env.OTEL_SERVICE_NAME || 'my-service';
const OTEL_DEPLOYMENT_ENVIRONMENT = process.env.OTEL_DEPLOYMENT_ENVIRONMENT || 'development';

// Create resource with service information
const resource = new Resource({
  [SemanticResourceAttributes.SERVICE_NAME]: OTEL_SERVICE_NAME,
  [SemanticResourceAttributes.SERVICE_VERSION]: process.env.npm_package_version || '1.0.0',
  [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: OTEL_DEPLOYMENT_ENVIRONMENT,
});

// Configure exporters
const traceExporter = new OTLPTraceExporter({
  url: OTEL_EXPORTER_OTLP_ENDPOINT,
});

const metricExporter = new OTLPMetricExporter({
  url: OTEL_EXPORTER_OTLP_ENDPOINT,
});

const logExporter = new OTLPLogExporter({
  url: OTEL_EXPORTER_OTLP_ENDPOINT,
});

// Set up logger provider for structured logs
const loggerProvider = new LoggerProvider({ resource });
loggerProvider.addLogRecordProcessor(new BatchLogRecordProcessor(logExporter));
logs.setGlobalLoggerProvider(loggerProvider);

// =============================================================================
// Initialize the SDK - This enables ALL auto-instrumentation
// =============================================================================
const sdk = new NodeSDK({
  resource,
  traceExporter,
  metricReader: new PeriodicExportingMetricReader({
    exporter: metricExporter,
    exportIntervalMillis: 10000, // Export metrics every 10 seconds
  }),
  instrumentations: [
    getNodeAutoInstrumentations({
      // All instrumentations enabled by default!
      // Optionally disable noisy ones:
      '@opentelemetry/instrumentation-fs': {
        enabled: false, // File system operations can be noisy
      },
      // Everything else is auto-enabled:
      // - @opentelemetry/instrumentation-http (all HTTP requests)
      // - @opentelemetry/instrumentation-express (Express routes)
      // - @opentelemetry/instrumentation-pg (PostgreSQL)
      // - @opentelemetry/instrumentation-mysql2 (MySQL)
      // - @opentelemetry/instrumentation-mongodb (MongoDB)
      // - @opentelemetry/instrumentation-redis (Redis)
      // - @opentelemetry/instrumentation-ioredis (ioredis)
      // - @opentelemetry/instrumentation-winston (Winston logging)
      // - @opentelemetry/instrumentation-pino (Pino logging)
      // - @opentelemetry/instrumentation-graphql (GraphQL)
      // - @opentelemetry/instrumentation-grpc (gRPC)
      // - @opentelemetry/instrumentation-aws-sdk (AWS SDK)
      // - ... and many more!
    }),
  ],
});

// Start the SDK
sdk.start();

console.log('═══════════════════════════════════════════════════════════════');
console.log('🔭 OpenTelemetry Auto-Instrumentation ACTIVE');
console.log('═══════════════════════════════════════════════════════════════');
console.log(`   Service Name: ${OTEL_SERVICE_NAME}`);
console.log(`   Environment:  ${OTEL_DEPLOYMENT_ENVIRONMENT}`);
console.log(`   OTLP Endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT}`);
console.log('');
console.log('   ✅ All HTTP requests will be traced automatically');
console.log('   ✅ All database queries will be traced automatically');
console.log('   ✅ All external HTTP calls will be traced automatically');
console.log('   ✅ Logs will be correlated with trace IDs automatically');
console.log('═══════════════════════════════════════════════════════════════');

// Graceful shutdown
process.on('SIGTERM', () => {
  sdk.shutdown()
    .then(() => console.log('OpenTelemetry SDK shut down successfully'))
    .catch((error) => console.error('Error shutting down SDK', error))
    .finally(() => process.exit(0));
});

module.exports = { sdk };
