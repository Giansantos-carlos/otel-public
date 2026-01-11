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