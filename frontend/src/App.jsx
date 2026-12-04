import { useEffect, useState } from 'react';
import axios from 'axios';
import { gatewayUrl } from './otel-tracing';

const emptyOrderForm = { productId: '', quantity: 1, customerName: '' };

function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [orderForm, setOrderForm] = useState(emptyOrderForm);

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, []);

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const response = await axios.get(`${gatewayUrl}/api/products`);
      setProducts(response.data);
    } catch (err) {
      setError(`Error loading products: ${err.message}`);
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadOrders = async () => {
    try {
      setLoadingOrders(true);
      const response = await axios.get(`${gatewayUrl}/api/orders`);
      setOrders(response.data);
    } catch (err) {
      setError(`Error loading orders: ${err.message}`);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const response = await axios.post(`${gatewayUrl}/api/orders`, orderForm);

      setSuccess(`Order created successfully! ID: ${response.data.id}`);
      setOrderForm(emptyOrderForm);
      await loadOrders();
    } catch (err) {
      setError(`Error creating order: ${err.response?.data?.message || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>🛰️ OpenTelemetry Demo</h1>
        <p>Distributed System with Traces and Observability</p>
      </div>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="section">
        <h2>🏷️ Products</h2>
        {loadingProducts ? (
          <div className="loading">Loading products...</div>
        ) : (
          <div className="products-grid">
            {products.map((product) => (
              <div key={product.id} className="product-card">
                <h3>{product.name}</h3>
                <div className="price">R$ {product.price.toFixed(2)}</div>
                <div className="stock">Stock: {product.stock} units</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="section">
        <h2>🧾 Create New Order</h2>
        <form onSubmit={handleCreateOrder}>
          <div className="form-group">
            <label>Product:</label>
            <select
              value={orderForm.productId}
              onChange={(e) => setOrderForm({ ...orderForm, productId: e.target.value })}
              required
            >
              <option value="">Select a product</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} - R$ {product.price.toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Quantity:</label>
            <input
              type="number"
              min="1"
              value={orderForm.quantity}
              onChange={(e) => setOrderForm({ ...orderForm, quantity: parseInt(e.target.value, 10) || 1 })}
              required
            />
          </div>

          <div className="form-group">
            <label>Customer Name:</label>
            <input
              type="text"
              value={orderForm.customerName}
              onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
              required
            />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Order'}
          </button>
        </form>
      </div>

      <div className="section">
        <h2>📊 Orders</h2>
        {loadingOrders ? (
          <div className="loading">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="loading">No orders found</div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <div key={order.id} className="order-card">
                <h3>Order #{order.id}</h3>
                <div className="order-info">
                  <span><strong>Customer:</strong> {order.customerName}</span>
                  <span><strong>Product ID:</strong> {order.productId}</span>
                  <span><strong>Quantity:</strong> {order.quantity}</span>
                  <span><strong>Total:</strong> ${order.total.toFixed(2)}</span>
                  <span className={`status ${order.status}`}>{order.status}</span>
                </div>
                <div style={{ marginTop: '10px', color: '#666', fontSize: '0.9em' }}>
                  Created at: {new Date(order.createdAt).toLocaleString('en-US')}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="actions">
          <button onClick={loadOrders} className="btn-secondary">
            Refresh Orders
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
