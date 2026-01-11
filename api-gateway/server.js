// Import OpenTelemetry first (must be the first import)
require('./otel-config');

const express = require('express');
const axios = require('axios');
const { trace, context } = require('@opentelemetry/api');

const app = express();
const PORT = process.env.PORT || 3000;

const PRODUCTS_SERVICE = process.env.PRODUCTS_SERVICE || 'http://api-products:3001';
const ORDERS_SERVICE = process.env.ORDERS_SERVICE || 'http://api-orders:3002';

app.use(express.json());

// CORS middleware - MUST be before all routes
app.use((req, res, next) => {
  const origin = req.get('Origin') || req.get('origin') || '*';
  // If the request includes credentials, the Access-Control-Allow-Origin must be explicit (not '*')
  res.header('Access-Control-Allow-Origin', origin);
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, traceparent, tracestate');
  res.header('Access-Control-Allow-Credentials', 'true');

  if (req.method === 'OPTIONS') {
    // Preflight response must include the same CORS headers
    return res.status(200).end();
  }

  next();
});

// Proxy endpoint for browser-based OTLP HTTP exporter.
// The browser cannot call the OTEL Collector directly due to CORS on different ports,
// so the frontend will POST traces to this path (on the API Gateway), which forwards
// them to the in-cluster collector.

// Handle OPTIONS preflight for traces endpoint
app.options('/otel-collector/v1/traces', (req, res) => {
  const origin = req.get('Origin') || req.get('origin') || '*';
  res.header('Access-Control-Allow-Origin', origin);
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, traceparent, tracestate');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Max-Age', '86400');
  res.status(200).end();
});

app.post('/otel-collector/v1/traces', express.raw({ type: '*/*', limit: '10mb' }), async (req, res) => {
  try {
    // Ensure CORS headers are set on the response
    const origin = req.get('Origin') || req.get('origin') || '*';
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, traceparent, tracestate');
    res.header('Access-Control-Allow-Credentials', 'true');

    // Forward raw body and content-type header to OTEL Collector inside the cluster.
    await require('axios')({
      method: 'post',
      url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT_INTERNAL || 'http://otel-collector:4318/v1/traces',
      data: req.body,
      headers: {
        'Content-Type': req.get('Content-Type') || 'application/octet-stream',
      },
      responseType: 'arraybuffer',
      timeout: 10000,
    });

    res.status(200).send('OK');
  } catch (err) {
    // Ensure CORS headers are set even on error
    const origin = req.get('Origin') || req.get('origin') || '*';
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, traceparent, tracestate');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    console.error('Trace proxy error:', err?.message || err);
    res.status(502).send('Bad Gateway');
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway' });
});

// Route to list products
app.get('/api/products', async (req, res) => {
  const tracer = trace.getTracer('api-gateway');
  const span = tracer.startSpan('gateway.get-products');
  
  try {
    span.setAttribute('http.method', 'GET');
    span.setAttribute('http.route', '/api/products');
    
    const response = await axios.get(`${PRODUCTS_SERVICE}/products`);
    
    span.setAttribute('http.status_code', response.status);
    span.setStatus({ code: 1 }); // OK
    
    res.json(response.data);
  } catch (error) {
    span.setAttribute('http.status_code', error.response?.status || 500);
    span.setStatus({ code: 2, message: error.message }); // ERROR
    span.recordException(error);
    
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch products',
      message: error.message
    });
  } finally {
    span.end();
  }
});

// Route to create order
app.post('/api/orders', async (req, res) => {
  const tracer = trace.getTracer('api-gateway');
  const span = tracer.startSpan('gateway.create-order');
  
  try {
    span.setAttribute('http.method', 'POST');
    span.setAttribute('http.route', '/api/orders');
    span.setAttribute('order.items_count', req.body.items?.length || 0);
    
    // Validate product before creating order
    if (req.body.productId) {
      const productSpan = tracer.startSpan('gateway.validate-product', {
        parent: span
      });
      
      try {
        await axios.get(`${PRODUCTS_SERVICE}/products/${req.body.productId}`);
        productSpan.setStatus({ code: 1 });
      } catch (error) {
        productSpan.setStatus({ code: 2, message: 'Product not found' });
        productSpan.recordException(error);
        throw new Error('Product not found');
      } finally {
        productSpan.end();
      }
    }
    
    const response = await axios.post(`${ORDERS_SERVICE}/orders`, req.body);
    
    span.setAttribute('http.status_code', response.status);
    span.setAttribute('order.id', response.data.id);
    span.setStatus({ code: 1 });
    
    res.status(201).json(response.data);
  } catch (error) {
    span.setAttribute('http.status_code', error.response?.status || 500);
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    
    res.status(error.response?.status || 500).json({
      error: 'Failed to create order',
      message: error.message
    });
  } finally {
    span.end();
  }
});

// Route to list orders
app.get('/api/orders', async (req, res) => {
  const tracer = trace.getTracer('api-gateway');
  const span = tracer.startSpan('gateway.get-orders');
  
  try {
    span.setAttribute('http.method', 'GET');
    span.setAttribute('http.route', '/api/orders');
    
    const response = await axios.get(`${ORDERS_SERVICE}/orders`);
    
    span.setAttribute('http.status_code', response.status);
    span.setAttribute('orders.count', response.data.length);
    span.setStatus({ code: 1 });
    
    res.json(response.data);
  } catch (error) {
    span.setAttribute('http.status_code', error.response?.status || 500);
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    
    res.status(error.response?.status || 500).json({
      error: 'Failed to fetch orders',
      message: error.message
    });
  } finally {
    span.end();
  }
});

app.listen(PORT, () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log(`📡 Products Service: ${PRODUCTS_SERVICE}`);
  console.log(`📡 Orders Service: ${ORDERS_SERVICE}`);
});

