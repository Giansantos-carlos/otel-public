#!/bin/bash

set -e

echo "🚀 Deploying to Kubernetes..."

# Create namespace
kubectl create namespace otel-demo --dry-run=client -o yaml | kubectl apply -f -

# Deploy Jaeger first (for local demonstration)
echo "Deploying Jaeger..."
kubectl apply -f k8s/jaeger/

# Deploy New Relic Operator (Persistence)
if kubectl get deployment -n otel-demo nri-bundle-k8s-agents-operator >/dev/null 2>&1; then
  echo "✅ New Relic Operator already installed, skipping installation..."
else
  echo "Installing New Relic Operator..."
  curl -Ls https://download.newrelic.com/install/newrelic-cli/scripts/install.sh | bash && NEW_RELIC_CLI_SKIP_CORE=1 NR_CLI_CLUSTERNAME=otel-demo NR_CLI_NAMESPACE=otel-demo NR_CLI_LOW_DATA_MODE=true NR_CLI_KSM=true NR_CLI_KUBE_EVENTS=true NR_CLI_GKE_AUTOPILOT=false NR_CLI_OPEN_SHIFT=false NR_CLI_PRIVILEGED=true NR_CLI_PROMETHEUS_AGENT=true NR_CLI_PROMETHEUS_AGENT_LOW_DATA_MODE=true NR_CLI_CURATED=false NR_CLI_AGENT_OPERATOR=true NR_CLI_LOGGING=true NR_CLI_LOGGING_LOW_DATA_MODE=true NEW_RELIC_API_KEY=your-api-key-here NEW_RELIC_ACCOUNT_ID=your-account-id-here /usr/local/bin/newrelic install -n kubernetes-open-source-integration -y
fi

# Deploy New Relic Secret
echo "Deploying New Relic Secret and Instrumentation..."
kubectl apply -f k8s/newrelic/

# Deploy OTEL Collector
echo "Deploying OTEL Collector..."
kubectl apply -f k8s/otel-collector/

# Wait for collector to be ready
echo "Waiting for OTEL Collector..."
kubectl wait --for=condition=ready pod -l app=otel-collector -n otel-demo --timeout=60s || true

# Deploy APIs
echo "Deploying APIs..."
kubectl apply -f k8s/api-products/
kubectl apply -f k8s/api-orders/
kubectl apply -f k8s/api-loyalty/
kubectl apply -f k8s/api-gateway/

# Deploy Frontend
echo "Deploying Frontend..."
kubectl apply -f k8s/frontend/

# Wait for all pods to be ready
echo "Waiting for pods to be ready..."
kubectl wait --for=condition=ready pod -l app=api-products -n otel-demo --timeout=120s
kubectl wait --for=condition=ready pod -l app=api-orders -n otel-demo --timeout=120s
kubectl wait --for=condition=ready pod -l app=api-loyalty -n otel-demo --timeout=120s
kubectl wait --for=condition=ready pod -l app=api-gateway -n otel-demo --timeout=120s
kubectl wait --for=condition=ready pod -l app=frontend -n otel-demo --timeout=120s

echo ""
echo "✅ Deploy complete!"
echo ""
echo "📊 Pod status:"
kubectl get pods -n otel-demo
echo ""
echo "🌐 To access the frontend:"
echo "kubectl port-forward -n otel-demo svc/frontend 3003:3003"
echo ""
echo "📈 To view traces in Jaeger (local):"
echo "kubectl port-forward -n otel-demo svc/jaeger-query 16686:16686"

