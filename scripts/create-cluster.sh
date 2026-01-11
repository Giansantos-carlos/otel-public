#!/bin/bash

set -e

echo "🚀 Creating Kind cluster..."

# Create Kind cluster
kind create cluster --name otel-demo --config kind-config.yaml

echo "✅ Cluster created successfully!"
echo ""

