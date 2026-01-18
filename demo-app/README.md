# SigNoz Demo Application

A Node.js application with **zero-code instrumentation** using OpenTelemetry - just like Datadog APM!

## 🎯 Key Point: Auto-Instrumentation

**You don't need to manually add spans to every endpoint!** OpenTelemetry's auto-instrumentation handles everything:

```javascript
// This is ALL the code you need to add to your app:
require('./instrumentation');

// That's it! Everything below is your normal Express app
const express = require('express');
const app = express();

app.get('/api/users', async (req, res) => {
  // This endpoint is automatically traced - no manual spans needed!
  const users = await db.query('SELECT * FROM users'); // DB query also traced!
  res.json(users);
});
```

## ✅ What's Automatically Instrumented

| Library/Framework | Auto-Traced |
|-------------------|-------------|
| Express routes | ✅ All incoming HTTP requests |
| HTTP clients (axios, fetch) | ✅ All outgoing HTTP calls |
| PostgreSQL (pg) | ✅ All database queries |
| MySQL (mysql2) | ✅ All database queries |
| MongoDB | ✅ All database operations |
| Redis | ✅ All cache operations |
| gRPC | ✅ All gRPC calls |
| GraphQL | ✅ All GraphQL queries |
| AWS SDK | ✅ All AWS service calls |
| Winston/Pino logs | ✅ Auto-correlated with trace IDs |

## 📊 Telemetry Data Sent to SigNoz

| Type | How It's Captured |
|------|-------------------|
| **Traces** | Automatic - every HTTP request gets a trace |
| **Logs** | Automatic - Winston logs correlated with traces |
| **Metrics** | Custom business metrics (optional) |

## 🚀 Quick Start

### Prerequisites

- Kind cluster running with SigNoz installed
- Docker installed
- kubectl configured

### Deploy

```bash
# 1. Build Docker image
docker build -t signoz-demo-app:latest .

# 2. Load image into Kind cluster
kind load docker-image signoz-demo-app:latest --name signoz-cluster

# 3. Deploy to Kubernetes
kubectl apply -f k8s-manifest.yaml

# 4. Wait for pods
kubectl wait --for=condition=ready pod -l app=signoz-demo-app -n demo-app --timeout=120s
```

## 🧪 Testing

### Test Endpoints

```bash
# Health check
curl http://localhost:30080/health

# Simple endpoint
curl http://localhost:30080/api/hello

# Slow endpoint (variable latency)
curl http://localhost:30080/api/slow

# Unstable endpoint (30% errors for testing error rates)
curl http://localhost:30080/api/unstable

# Simulated database query
curl http://localhost:30080/api/users

# Simulated external API call
curl http://localhost:30080/api/external

# Multi-step checkout (multiple simulated operations)
curl http://localhost:30080/api/checkout

# Create an item
curl -X POST http://localhost:30080/api/items \
  -H "Content-Type: application/json" \
  -d '{"name": "test-item", "value": "hello"}'
```

### Generate Load for RED Metrics

```bash
# Generate 60 seconds of traffic
./load-generator.sh http://localhost:30080 60 5
```

## 📈 View in SigNoz

Open **<http://localhost:8080>** and explore:

### Services Tab

- See `signoz-demo-app` with automatic RED metrics:
  - **Rate**: Requests per second
  - **Errors**: Error rate percentage  
  - **Duration**: P50, P90, P99 latencies

### Traces Tab

- View distributed traces for each request
- See HTTP span attributes (method, route, status code)
- Child spans appear automatically for DB/HTTP calls

### Logs Tab

- View structured JSON logs
- Logs are automatically correlated with trace IDs
- Click on a log to jump to its trace

## 🔧 Configuration

### Environment Variables (like Datadog)

| Variable | Default | Description |
|----------|---------|-------------|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://localhost:4317` | OTLP gRPC endpoint |
| `OTEL_SERVICE_NAME` | `my-service` | Service name in SigNoz |
| `OTEL_DEPLOYMENT_ENVIRONMENT` | `development` | Environment tag |

### Comparison with Datadog

| Feature | Datadog | OpenTelemetry + SigNoz |
|---------|---------|------------------------|
| Setup | `DD_AGENT_HOST`, `DD_SERVICE` | `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_SERVICE_NAME` |
| Auto-trace HTTP | ✅ Automatic | ✅ Automatic |
| Auto-trace DB | ✅ Automatic | ✅ Automatic |
| Auto-trace Redis | ✅ Automatic | ✅ Automatic |
| Manual spans | `tracer.trace()` | Not needed (but available) |
| Logs correlation | Automatic | Automatic |

## 📁 Files

```
demo-app/
├── package.json          # Dependencies
├── instrumentation.js    # One-time OTEL setup (like dd-trace init)
├── server.js             # Normal Express app - no manual tracing code!
├── Dockerfile            # Container image
├── k8s-manifest.yaml     # Kubernetes deployment
├── load-generator.sh     # Traffic generator
└── README.md             # This file
```

## 🧹 Cleanup

```bash
kubectl delete namespace demo-app
```
