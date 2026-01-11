#!/bin/bash

set -e

echo "🌐 Setting up port-forwards..."
echo ""
echo "Press Ctrl+C to stop all port-forwards"
echo ""

# Port-forward in background
kubectl port-forward -n otel-demo svc/frontend 3003:3003 &
FRONTEND_PID=$!

kubectl port-forward -n otel-demo svc/api-gateway 3000:3000 &
GATEWAY_PID=$!

kubectl port-forward -n otel-demo svc/api-loyalty 3004:3004 &
LOYALTY_PID=$!

kubectl port-forward -n otel-demo svc/jaeger-query 16686:16686 &
JAEGER_PID=$!

kubectl port-forward -n otel-demo svc/otel-collector 4318:4318 &
COLLECTOR_PID=$!

echo "✅ Port-forwards configured:"
echo "   Frontend: http://localhost:3003"
echo "   API Gateway: http://localhost:3000"
echo "   API Loyalty: http://localhost:3004"
echo "   Jaeger: http://localhost:16686"
echo "   OTEL Collector: http://localhost:4318"
echo ""
echo "PIDs: Frontend=$FRONTEND_PID, Gateway=$GATEWAY_PID, Jaeger=$JAEGER_PID, Collector=$COLLECTOR_PID, Loyalty=$LOYALTY_PID"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🧹 Stopping port-forwards..."
    kill $FRONTEND_PID $GATEWAY_PID $JAEGER_PID $COLLECTOR_PID $LOYALTY_PID 2>/dev/null || true
    exit 0
}

trap cleanup SIGINT SIGTERM

# Wait
wait
