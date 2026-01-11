// Import OpenTelemetry first
require('./otel-config');

const express = require('express');
const { trace } = require('@opentelemetry/api');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3002;
const LOYALTY_SERVICE = process.env.LOYALTY_SERVICE || 'http://api-loyalty:3004';

app.use(express.json());

// Mock database
let orders = [];
let orderCounter = 1;

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-orders' });
});

// List all orders
app.get('/orders', (req, res) => {
  const tracer = trace.getTracer('api-orders');
  const span = tracer.startSpan('orders.list');
  
  try {
    span.setAttribute('orders.count', orders.length);
    span.setStatus({ code: 1 });
    span.end();
    
    res.json(orders);
  } catch (error) {
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    span.end();
    res.status(500).json({ error: error.message });
  }
});

// Get order by ID
app.get('/orders/:id', (req, res) => {
  const tracer = trace.getTracer('api-orders');
  const span = tracer.startSpan('orders.get-by-id');
  
  try {
    const { id } = req.params;
    span.setAttribute('order.id', id);
    
    const order = orders.find(o => o.id === id);
    
    if (!order) {
      span.setStatus({ code: 2, message: 'Order not found' });
      span.setAttribute('http.status_code', 404);
      span.end();
      return res.status(404).json({ error: 'Order not found' });
    }
    
    span.setAttribute('order.total', order.total);
    span.setAttribute('order.status', order.status);
    span.setStatus({ code: 1 });
    span.end();
    
    res.json(order);
  } catch (error) {
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    span.end();
    res.status(500).json({ error: error.message });
  }
});

// Create order
app.post('/orders', async (req, res) => {
  const tracer = trace.getTracer('api-orders');
  const span = tracer.startSpan('orders.create');
  
  try {
    const { productId, quantity, customerName } = req.body;
    
    span.setAttribute('order.product_id', productId);
    span.setAttribute('order.quantity', quantity);
    span.setAttribute('order.quantity', quantity);
    span.setAttribute('order.customer_name', customerName);

    // Simulate error for specific customer
    if (customerName === 'daniel') {
        const error = new Error('Banned user tried to checkout');
        span.recordException(error);
        span.setStatus({ code: 2, message: error.message });
        
        // Add custom event as requested
        span.addEvent('incident_triggered', {
            'error.type': 'business_logic',
            'customer.name': customerName,
            'action': 'blocked'
        });
        
        // Structured Log for Security Incident
        console.error(JSON.stringify({
            level: 'error',
            event: 'incident_triggered',
            message: 'Banned user tried to checkout',
            error_type: 'business_logic',
            customer_name: customerName,
            action: 'blocked',
            timestamp: new Date().toISOString()
        }));
        
        throw error;
    }

    // Call Loyalty Service
    const loyaltySpan = tracer.startSpan('orders.check-loyalty', {
      parent: span
    });
    
    try {
        const loyaltyResponse = await axios.get(`${LOYALTY_SERVICE}/loyalty/${customerName}`);
        const { tier, points } = loyaltyResponse.data;
        
        loyaltySpan.setAttribute('loyalty.tier', tier);
        loyaltySpan.setAttribute('loyalty.points', points);
        span.setAttribute('order.customer_tier', tier);
        
        loyaltySpan.setStatus({ code: 1 });
    } catch (error) {
        loyaltySpan.setStatus({ code: 2, message: error.message });
        loyaltySpan.recordException(error);
        console.error('Loyalty check failed', error.message);
        // We continue even if loyalty fails, check requirement? 
        // "Integration: Modify the api-orders to call this api-loyalty synchronously"
        // It does not say "fail if loyalty fails", but for latency propagation, the await is key.
    } finally {
        loyaltySpan.end();
    }
    
    // Simulate order processing
    const processSpan = tracer.startSpan('orders.process', {
      parent: span
    });
    
    // Simulate total calculation (mock)
    const total = quantity * 100; // Mock price
    
    processSpan.setAttribute('order.total', total);
    processSpan.setStatus({ code: 1 });
    processSpan.end();
    
    const newOrder = {
      id: String(orderCounter++),
      productId,
      quantity,
      customerName,
      total,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    
    orders.push(newOrder);
    
    span.setAttribute('order.id', newOrder.id);
    span.setAttribute('order.total', newOrder.total);
    span.setStatus({ code: 1 });
    span.end();
    
    // Structured Log for Successful Order
    console.log(JSON.stringify({
        level: 'info',
        event: 'order_created',
        order_id: newOrder.id,
        customer_name: customerName,
        product_id: productId,
        quantity: quantity,
        total: total,
        timestamp: new Date().toISOString()
    }));
    
    res.status(201).json(newOrder);
  } catch (error) {
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    
    // Structured Log for General Error
    console.error(JSON.stringify({
        level: 'error',
        event: 'order_processing_failed',
        message: error.message,
        path: '/orders',
        method: 'POST',
        timestamp: new Date().toISOString()
    }));
    
    span.end();
    res.status(500).json({ error: error.message });
  }
});

// Update order status
app.patch('/orders/:id/status', (req, res) => {
  const tracer = trace.getTracer('api-orders');
  const span = tracer.startSpan('orders.update-status');
  
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    span.setAttribute('order.id', id);
    span.setAttribute('order.new_status', status);
    
    const order = orders.find(o => o.id === id);
    
    if (!order) {
      span.setStatus({ code: 2, message: 'Order not found' });
      span.end();
      return res.status(404).json({ error: 'Order not found' });
    }
    
    order.status = status;
    
    span.setStatus({ code: 1 });
    span.end();
    
    res.json(order);
  } catch (error) {
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    span.end();
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 API Orders running on port ${PORT}`);
});

