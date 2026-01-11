import os
import random
import time
import logging
from fastapi import FastAPI, Request
from opentelemetry import trace
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.instrumentation.logging import LoggingInstrumentor

# Logging setup
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Environment Variables
SERVICE_NAME = os.getenv("SERVICE_NAME", "api-loyalty")
OTEL_EXPORTER_OTLP_ENDPOINT = os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://otel-collector:4318/v1/traces")
ENABLE_MEMORY_LEAK = os.getenv("ENABLE_MEMORY_LEAK", "false").lower() == "true"

# OpenTelemetry Setup
resource = Resource.create({"service.name": SERVICE_NAME})
trace.set_tracer_provider(TracerProvider(resource=resource))
tracer = trace.get_tracer(__name__)

otlp_exporter = OTLPSpanExporter(endpoint=OTEL_EXPORTER_OTLP_ENDPOINT)
span_processor = BatchSpanProcessor(otlp_exporter)
trace.get_tracer_provider().add_span_processor(span_processor)

# Instrument Logging (Correlates logs with traces)
LoggingInstrumentor().instrument(set_logging_format=True)

# App Setup
app = FastAPI()
FastAPIInstrumentor.instrument_app(app)

# Memory Leak Storage
leak_storage = []

def perform_memory_leak():
    if ENABLE_MEMORY_LEAK:
        current_span = trace.get_current_span()
        msg = "Memory leak active: Simulating latency and memory growth."
        logger.warning(msg)
        
        # Add Span Event (Visible in Jaeger Logs section)
        current_span.add_event(
            "incident_triggered",
            attributes={
                "message": msg,
                "leak_status": "active",
                "simulated_delay_ms": 2000
            }
        )
        
        # Simulate Latency
        time.sleep(2)  # 2 seconds delay
        # Simulate Memory Leak
        # Append 1MB of data to the global list
        leak_storage.append(" " * 1024 * 1024)

@app.get("/health")
def health_check():
    return {"status": "ok", "service": SERVICE_NAME}

@app.get("/loyalty/{user_id}")
def get_loyalty_info(user_id: str):
    with tracer.start_as_current_span("loyalty.check_points") as span:
        span.set_attribute("user.id", user_id)
        
        # Check for kill switch
        perform_memory_leak()
        
        points = random.randint(0, 5000)
        
        if points < 1000:
            tier = "Silver"
        elif points < 3000:
            tier = "Gold"
        else:
            tier = "Platinum"
            
        span.set_attribute("loyalty.points", points)
        span.set_attribute("loyalty.tier", tier)
        
        return {
            "user_id": user_id,
            "points": points,
            "tier": tier
        }
