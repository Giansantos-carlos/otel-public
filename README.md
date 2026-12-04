# OpenTelemetry Microservices Demo

This project serves as a comprehensive showcase of **Cloud Native Observability** using **OpenTelemetry (OTel)** and **New Relic**. It simulates a real-world e-commerce distributed system running on Kubernetes, designed to demonstrate instrumention, distributed tracing, error tracking, and log management best practices.

## 🏗 Architecture

The system is composed of polyglot microservices communicating via REST/HTTP, fully instrumented with OpenTelemetry SDKs.

```mermaid
graph TD
    %% User Flow
    User((User)) -->|HTTP/React| Frontend[Frontend Service]
    Frontend -->|REST| Gateway[API Gateway]
    Gateway -->|REST| Orders[API Orders]
    Gateway -->|REST| Products[API Products]
    Orders -->|REST| Loyalty[API Loyalty]
    
    %% Observability Pipeline
    subgraph Observability_Pipeline [Observability Pipeline]
        OTEL[OpenTelemetry Collector]
        NR[New Relic Platform]
    end
    
    Gateway -.->|OTLP| OTEL
    Orders -.->|OTLP| OTEL
    Products -.->|OTLP| OTEL
    Loyalty -.->|OTLP| OTEL
    OTEL -->|Export| NR
```

*(Diagram: The flow showing requests moving from User to Microservices, and Telemetry data flowing to the OpenTelemetry Collector and then to New Relic)*

## 🚀 Technology Stack

*   **Orchestration**: Kubernetes (Kind)
*   **Frontend**: React + Nginx (Alpine) - *Uses OpenTelemetry Web SDK*
*   **Backend Services**:
    *   **API Gateway**: Node.js / Express
    *   **API Orders**: Node.js / Express
    *   **API Products**: Node.js / Express
    *   **API Loyalty**: Python / FastAPI
*   **Observability Strategy**:
    *   **Hybrid Instrumentation**:
        *   **Auto-instrumentation Libraries**: Used middleware (Express, FastAPI) to automatically capture HTTP requests and Database calls.
        *   **Manual/Programmatic SDK**: Initialized the OTel SDK in code (`otel-config.js`, `main.py`) to give us full control over configuration and sampling.
        *   **Custom Spans**: Added business-specific traces (e.g., `incident_triggered`, `order_processing_failed`) for deeper insights.
    *   **Export**: All data is sent via OTLP (OpenTelemetry Protocol) to New Relic.

## 💡 Key Features Demonstrated

1.  **Distributed Tracing**: End-to-end visibility of requests as they traverse multiple services.
2.  **Context Propagation**: Passing trace IDs and baggage between Node.js and Python services.
3.  **Error Tracking**: Structured logging and exception capturing for business logic failures.
4.  **Performance Analysis**: Simulation of latency and memory leaks to demonstrate APM capabilities.
5.  **Cost Optimization**: Strategic filtering of health-check noise and log aggregation tuning.

## 🛠 Getting Started

### Prerequisites

*   **Docker**
*   **Kubernetes** (CLI `kubectl`)
*   **Kind** (Kubernetes in Docker)
*   **New Relic Account** (License Key & User API Key)

### ⚙️ Configuration (Required)

Before running the deployment, you **must** configure your New Relic credentials to enable telemetry export.

1.  **Configure API Keys in Deployment Script**
    Open `scripts/deploy.sh` and replace the placeholders with your actual New Relic User API Key and Account ID:
    ```bash
    # scripts/deploy.sh
    NEW_RELIC_API_KEY=your-api-key-here
    NEW_RELIC_ACCOUNT_ID=your-account-id-here
    ```

2.  **Configure License Key in Kubernetes Secret**
    Open `k8s/newrelic/secret.yaml` and replace the placeholder with your Ingest License Key:
    ```yaml
    # k8s/newrelic/secret.yaml
    stringData:
      license-key: "your-license-key-here"
    ```

### 🚀 Quick Deployment

Run the following scripts in order to spin up the environment:

```bash
# 1. Create local Kubernetes cluster (uses kind-config.yaml)
./scripts/create-cluster.sh

# 2. Build microservices and load images into Kind
./scripts/build-images.sh

# 3. Deploy applications and New Relic integration
./scripts/deploy.sh

# 4. Access the Application & Dashboard
./scripts/port-forward.sh
```

## 🐳 Alternative: Local Deployment with Docker Compose

A `docker-compose.yml` is included for running the whole stack locally **without Kind/kubectl and without a New Relic account** — useful for quick testing or when you just want to see traces in Jaeger.

### Context

The original deployment target is Kubernetes (Kind) with traces exported to New Relic. This Compose setup reuses the exact same Dockerfiles and service code, but:

- Runs every service as a plain Docker container on a single Compose network instead of a Kind cluster.
- Points the OTel Collector only at the bundled **Jaeger** exporter (`otel-collector-config.local.yaml`) — the New Relic exporter was removed from this local config since it requires a license key (`NEW_RELIC_LICENSE_KEY`) that isn't needed for local testing.
- Keeps service-to-service env vars (`PRODUCTS_SERVICE`, `ORDERS_SERVICE`, `LOYALTY_SERVICE`, `OTEL_EXPORTER_OTLP_ENDPOINT`) aligned with the Compose service names, so no code changes were required.

### Files added for this setup

- `docker-compose.yml` — defines `jaeger`, `otel-collector`, `api-products`, `api-orders`, `api-loyalty`, `api-gateway`, and `frontend` services.
- `otel-collector-config.local.yaml` — Collector pipeline config exporting only to Jaeger (receivers → `memory_limiter`/`filter/health`/`batch` → `otlp/jaeger`).
- `frontend/package-lock.json` — generated by `npm install` for reproducible frontend builds.

No application code (`server.js`, `main.py`, `otel-config.js`, etc.) was modified — the frontend already auto-detects `localhost` and points at `http://localhost:3000` for both the API Gateway and trace export, so it works unchanged whether served by `npm start` or the Nginx container.

### How to test

```bash
# From the repo root
docker compose up -d --build

# Check everything is healthy
docker compose ps
curl http://localhost:3000/health
curl http://localhost:3000/api/products

# Follow logs for all services
docker compose logs -f
```

Then open:

- **Frontend**: http://localhost:3003 (or run `npm --prefix frontend start` for a hot-reload dev server on port 3000 of your choice)
- **API Gateway**: http://localhost:3000
- **Jaeger UI** (distributed traces): http://localhost:16686

Create an order through the UI (or `POST /api/orders`) and confirm the trace shows up in Jaeger under the `api-gateway`, `api-orders`, and `api-products` services, with the `orders.check-loyalty` span nested inside it.

To simulate the built-in error scenario, submit an order with `customerName: "daniel"` — it raises a deliberate `incident_triggered` exception, visible as an error span in Jaeger.

Tear down with:

```bash
docker compose down
```