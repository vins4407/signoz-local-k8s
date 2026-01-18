#!/bin/bash

# Setup script for SigNoz Demo App
# This script builds and deploys the demo app to Kind cluster

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLUSTER_NAME="signoz-cluster"

echo "🔧 SigNoz Demo App Setup"
echo "========================"
echo ""

# Check if Kind cluster exists
if ! kind get clusters 2>/dev/null | grep -q "$CLUSTER_NAME"; then
  echo "❌ Kind cluster '$CLUSTER_NAME' not found!"
  echo "   Please create the cluster first with:"
  echo "   kind create cluster --name $CLUSTER_NAME --config ../signoz-cluster-config.yaml"
  exit 1
fi

echo "✅ Found Kind cluster: $CLUSTER_NAME"
echo ""

# Step 1: Build Docker image
echo "📦 Step 1: Building Docker image..."
docker build -t signoz-demo-app:latest "$SCRIPT_DIR"
echo "   ✅ Image built: signoz-demo-app:latest"
echo ""

# Step 2: Load image into Kind cluster
echo "📤 Step 2: Loading image into Kind cluster..."
kind load docker-image signoz-demo-app:latest --name "$CLUSTER_NAME"
echo "   ✅ Image loaded into cluster"
echo ""

# Step 3: Deploy to Kubernetes
echo "🚀 Step 3: Deploying to Kubernetes..."
kubectl apply -f "$SCRIPT_DIR/k8s-manifest.yaml"
echo "   ✅ Manifests applied"
echo ""

# Step 4: Wait for pods to be ready
echo "⏳ Step 4: Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -l app=signoz-demo-app -n demo-app --timeout=120s
echo "   ✅ Pods are ready"
echo ""

# Step 5: Show status
echo "📊 Deployment Status:"
echo "===================="
kubectl get pods -n demo-app
echo ""
kubectl get svc -n demo-app
echo ""

echo "🎉 Setup Complete!"
echo ""
echo "Access the demo app:"
echo "  - NodePort: http://localhost:30080"
echo "  - Port-forward: kubectl port-forward svc/signoz-demo-app -n demo-app 3000:80"
echo ""
echo "Test endpoints:"
echo "  curl http://localhost:30080/health"
echo "  curl http://localhost:30080/api/hello"
echo "  curl http://localhost:30080/api/slow"
echo "  curl http://localhost:30080/api/unstable"
echo "  curl http://localhost:30080/api/external"
echo ""
echo "Generate load for RED metrics:"
echo "  chmod +x load-generator.sh && ./load-generator.sh"
echo ""
echo "View in SigNoz (http://localhost:8080):"
echo "  - Services → signoz-demo-app"
echo "  - Traces → Filter by signoz-demo-app"
echo "  - Logs → Filter by service"
