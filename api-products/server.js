// Import OpenTelemetry first
require('./otel-config');

const express = require('express');
const { trace } = require('@opentelemetry/api');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// Mock database
let products = [
  { id: '1', name: 'Dell Notebook', price: 3500.00, stock: 10 },
  { id: '2', name: 'Logitech Mouse', price: 89.90, stock: 50 },
  { id: '3', name: 'Mechanical Keyboard', price: 450.00, stock: 25 },
  { id: '4', name: 'LG 27" Monitor', price: 1200.00, stock: 15 },
];

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-products' });
});

// List all products
app.get('/products', (req, res) => {
  const tracer = trace.getTracer('api-products');
  const span = tracer.startSpan('products.list');
  
  try {
    span.setAttribute('products.count', products.length);
    
    // Simulate processing delay
    setTimeout(() => {
      span.setStatus({ code: 1 });
      res.json(products);
      span.end();
    }, 50);
  } catch (error) {
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    span.end();
    res.status(500).json({ error: error.message });
  }
});

// Get product by ID
app.get('/products/:id', (req, res) => {
  const tracer = trace.getTracer('api-products');
  const span = tracer.startSpan('products.get-by-id');
  
  try {
    const { id } = req.params;
    span.setAttribute('product.id', id);
    
    const product = products.find(p => p.id === id);
    
    if (!product) {
      span.setStatus({ code: 2, message: 'Product not found' });
      span.setAttribute('http.status_code', 404);
      span.end();
      return res.status(404).json({ error: 'Product not found' });
    }
    
    span.setAttribute('product.name', product.name);
    span.setAttribute('product.price', product.price);
    span.setStatus({ code: 1 });
    span.end();
    
    res.json(product);
  } catch (error) {
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    span.end();
    res.status(500).json({ error: error.message });
  }
});

// Create product
app.post('/products', (req, res) => {
  const tracer = trace.getTracer('api-products');
  const span = tracer.startSpan('products.create');
  
  try {
    const { name, price, stock } = req.body;
    
    span.setAttribute('product.name', name);
    span.setAttribute('product.price', price);
    span.setAttribute('product.stock', stock);
    
    const newProduct = {
      id: String(products.length + 1),
      name,
      price: parseFloat(price),
      stock: parseInt(stock),
    };
    
    products.push(newProduct);
    
    span.setAttribute('product.id', newProduct.id);
    span.setStatus({ code: 1 });
    span.end();
    
    res.status(201).json(newProduct);
  } catch (error) {
    span.setStatus({ code: 2, message: error.message });
    span.recordException(error);
    span.end();
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 API Products running on port ${PORT}`);
  console.log(`📦 Total products: ${products.length}`);
});

