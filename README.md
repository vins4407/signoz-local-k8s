# SigNoz Local Kubernetes Setup

A complete local setup for running [SigNoz](https://signoz.io/) on Kubernetes using Kind, with a fully instrumented demo application demonstrating OpenTelemetry auto-instrumentation.



I came across [SigNoz](https://signoz.io/) a few days back while I was working on the LGTM stack (Loki, Grafana, Tempo, Mimir) to set up a monitoring and observability solution. The SigNoz UI fascinated me a lot it's clean, intuitive, and brings together traces, logs, and metrics in one unified platform.

I wanted to explore it further and thought others might be interested too. So I put together this repository with everything you need to get SigNoz running locally on Kubernetes in minutes.

**If you're also looking to explore SigNoz, feel free to use this setup it's easy, convenient, and quick to get started!**

## 🎯 What This Repository Provides

- **Local Kubernetes cluster** with Kind (2 nodes: control-plane + worker)
- **SigNoz observability platform** for traces, logs, and metrics
- **Kubernetes infrastructure monitoring** with k8s-infra chart
- **Demo Node.js application** with zero-code OpenTelemetry instrumentation
- **Complete setup scripts** for quick deployment

## 📊 What You'll See in SigNoz

| Feature | Description |
|---------|-------------|
| **Traces** | Distributed traces for every HTTP request (auto-instrumented) |
| **Logs** | Structured logs with automatic trace correlation |
| **Metrics** | RED metrics (Rate, Errors, Duration) + custom business metrics |
| **Infrastructure** | Kubernetes nodes, pods, and container metrics |

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Kind Cluster                                 │
│                                                                     │
│  ┌─────────────────────────┐    ┌─────────────────────────────────┐ │
│  │   Control Plane Node    │    │         Worker Node             │ │
│  │                         │    │                                 │ │
│  │  • k8s-infra-otel-agent │    │  • SigNoz (UI + Backend)        │ │
│  │                         │    │  • ClickHouse                   │ │
│  │                         │    │  • Zookeeper                    │ │
│  │                         │    │  • OTEL Collector               │ │
│  │                         │    │  • k8s-infra agents             │ │
│  │                         │    │  • Demo App (2 replicas)        │ │
│  └─────────────────────────┘    └─────────────────────────────────┘ │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                    ↓                           ↓
              localhost:8080              localhost:30080
              (SigNoz UI)                 (Demo App)
```

## 📋 Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed and running
- [Kind](https://kind.sigs.k8s.io/docs/user/quick-start/#installation) installed
- [kubectl](https://kubernetes.io/docs/tasks/tools/) installed
- [Helm](https://helm.sh/docs/intro/install/) v3+ installed

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/signoz-local-k8s.git
cd signoz-local-k8s
```

### 2. Create the Kind Cluster

```bash
kind create cluster --name signoz-cluster --config signoz-cluster-config.yaml
```

### 3. Add SigNoz Helm Repository

```bash
helm repo add signoz https://charts.signoz.io
helm repo update
```

### 4. Install SigNoz

```bash
kubectl create namespace signoz-ns

helm install signoz signoz/signoz \
  --namespace signoz-ns \
  -f signoz-values.yaml

# Wait for SigNoz to be ready (this can take 3-5 minutes)
kubectl wait --for=condition=ready pod -l app.kubernetes.io/component=signoz -n signoz-ns --timeout=300s
```

### 5. Install K8s Infrastructure Monitoring

```bash
helm install k8s-infra signoz/k8s-infra \
  --namespace signoz-ns \
  -f k8s-infra-values.yaml
```

### 6. Deploy the Demo Application

```bash
cd demo-app

# Build Docker image
docker build -t signoz-demo-app:latest .

# Load image into Kind cluster
kind load docker-image signoz-demo-app:latest --name signoz-cluster

# Deploy to Kubernetes
kubectl apply -f k8s-manifest.yaml

# Wait for pods to be ready
kubectl wait --for=condition=ready pod -l app=signoz-demo-app -n demo-app --timeout=120s
```

### 7. Access the Services

```bash
# Port-forward SigNoz UI
kubectl port-forward svc/signoz -n signoz-ns 8080:8080 &

# Demo app is available via NodePort
# No port-forward needed
```

| Service | URL |
|---------|-----|
| **SigNoz UI** | <http://localhost:8080> |
| **Demo App** | <http://localhost:30080> |

## 🧪 Testing the Demo App

### Available Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/api/hello` | GET | Simple fast endpoint |
| `/api/slow` | GET | Random delay (500-2500ms) |
| `/api/unstable` | GET | 30% error rate (for testing error metrics) |
| `/api/users` | GET | Simulated database query |
| `/api/external` | GET | Simulated external API call |
| `/api/checkout` | GET | Multi-step checkout simulation |
| `/api/items` | POST | Create item (JSON body required) |

### Test Commands

```bash
# Simple requests
curl http://localhost:30080/api/hello
curl http://localhost:30080/api/slow
curl http://localhost:30080/api/unstable
curl http://localhost:30080/api/users
curl http://localhost:30080/api/checkout

# Create an item
curl -X POST http://localhost:30080/api/items \
  -H "Content-Type: application/json" \
  -d '{"name": "test-item", "value": "hello"}'
```

### Generate Load for Metrics

```bash
chmod +x demo-app/load-generator.sh
./demo-app/load-generator.sh http://localhost:30080 60 5
```

## 📈 Exploring SigNoz

### Services Page

Navigate to **Services** to see your `signoz-demo-app` with:

- Request rate (requests/second)
- Error rate (%)
- P50, P90, P99 latency

### Traces Page

- Filter by service: `signoz-demo-app`
- Click on any trace to see the request lifecycle
- All HTTP requests are automatically traced (no manual code required!)

### Logs Page

- View structured JSON logs from the demo app
- Logs include `trace_id` and `span_id` for correlation
- Click on a log to jump directly to its trace

### Infrastructure Page

- View Kubernetes nodes and pods
- Container metrics and resource usage

## 🔧 Configuration Files

| File | Purpose |
|------|---------|
| `signoz-cluster-config.yaml` | Kind cluster configuration (2 nodes) |
| `signoz-values.yaml` | SigNoz Helm chart values |
| `k8s-infra-values.yaml` | K8s infrastructure monitoring values |
| `demo-app/` | Instrumented Node.js demo application |

## 🎓 Key Concept: Zero-Code Instrumentation

The demo app demonstrates **OpenTelemetry auto-instrumentation** :

```javascript
// This is ALL you need to add to your app:
require('./instrumentation');

// Your normal Express app - NO manual span creation needed!
const express = require('express');
const app = express();

app.get('/api/users', async (req, res) => {
  // ✅ This endpoint is automatically traced
  const users = await db.query('SELECT * FROM users'); // ✅ DB query also traced
  res.json(users);
});
```

### What's Automatically Instrumented

| Library/Framework | Status |
|-------------------|--------|
| Express routes | ✅ Auto-traced |
| HTTP clients (axios, fetch) | ✅ Auto-traced |
| PostgreSQL, MySQL, MongoDB | ✅ Auto-traced |
| Redis, Memcached | ✅ Auto-traced |
| gRPC, GraphQL | ✅ Auto-traced |
| Winston/Pino logs | ✅ Auto-correlated with traces |

## 🧹 Cleanup

```bash
# Delete the Kind cluster (removes everything)
kind delete cluster --name signoz-cluster
```

## 📁 Project Structure

```
signoz-local-k8s/
├── README.md                    # This file
├── signoz-cluster-config.yaml   # Kind cluster configuration
├── signoz-values.yaml           # SigNoz Helm values
├── k8s-infra-values.yaml        # K8s infra monitoring values
└── demo-app/
    ├── package.json             # Node.js dependencies
    ├── instrumentation.js       # OpenTelemetry setup (one-time)
    ├── server.js                # Express app (no manual tracing!)
    ├── Dockerfile               # Container image
    ├── k8s-manifest.yaml        # Kubernetes deployment
    ├── setup.sh                 # Automated setup script
    ├── load-generator.sh        # Traffic generator
    └── README.md                # Demo app documentation
```

## 🔗 Resources

- [SigNoz Documentation](https://signoz.io/docs/)
- [SigNoz GitHub](https://github.com/SigNoz/signoz)
- [OpenTelemetry Documentation](https://opentelemetry.io/docs/)
- [Kind Documentation](https://kind.sigs.k8s.io/)
