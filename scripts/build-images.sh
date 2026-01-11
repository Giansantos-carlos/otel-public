#!/bin/bash

set -e

echo "🔨 Building Docker images..."

# Build API Gateway
echo "Building API Gateway..."
docker build -f api-gateway/Dockerfile -t api-gateway:latest .
kind load docker-image api-gateway:latest --name otel-demo

# Build API Products
echo "Building API Products..."
docker build -f api-products/Dockerfile -t api-products:latest .
kind load docker-image api-products:latest --name otel-demo

# Build API Orders
echo "Building API Orders..."
docker build -f api-orders/Dockerfile -t api-orders:latest .
kind load docker-image api-orders:latest --name otel-demo

# Build API Loyalty
echo "Building API Loyalty..."
docker build -f api-loyalty/Dockerfile -t api-loyalty:latest .
kind load docker-image api-loyalty:latest --name otel-demo

# Build Frontend
echo "Building Frontend..."
docker build -f frontend/Dockerfile -t frontend:latest .
kind load docker-image frontend:latest --name otel-demo

echo "✅ All images have been built and loaded into Kind!"
