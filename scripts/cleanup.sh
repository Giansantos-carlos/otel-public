#!/bin/bash

set -e

echo "🧹 Cleaning up resources..."

# Delete Kubernetes resources
kubectl delete namespace otel-demo --ignore-not-found=true

# Delete Kind cluster
echo "Deleting Kind cluster..."
kind delete cluster --name otel-demo

echo "✅ Cleanup complete!"

