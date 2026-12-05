
const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

const port = Number(process.env.PORT) || 3003;

const USER_SERVICE_URL =
  process.env.USER_SERVICE_URL || 'http://user-service:3000';

const PRODUCT_SERVICE_URL =
  process.env.PRODUCT_SERVICE_URL || 'http://product-service:3001';

const ORDER_SERVICE_URL =
  process.env.ORDER_SERVICE_URL || 'http://order-service:3002';

app.get('/health', (req, res) => {
  res.json({ status: 'Gateway Service is healthy' });
});

app.get('/api/users', async (req, res) => {
  try {
    const url = `${USER_SERVICE_URL}/users`;
    const response = await axios.get(url, { timeout: 5000 });

    console.log(`GET ${url} -> HTTP ${response.status}`);

    res.json(response.data);
  } catch (error) {
    console.error('User service request failed:', error.message);
    res.status(500).json({ error: 'Error fetching users' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const url = `${PRODUCT_SERVICE_URL}/products`;
    const response = await axios.get(url, { timeout: 5000 });

    console.log(`GET ${url} -> HTTP ${response.status}`);

    res.json(response.data);
  } catch (error) {
    console.error('Product service request failed:', error.message);
    res.status(500).json({ error: 'Error fetching products' });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const url = `${ORDER_SERVICE_URL}/orders`;
    const response = await axios.get(url, { timeout: 5000 });

    console.log(`GET ${url} -> HTTP ${response.status}`);

    res.json(response.data);
  } catch (error) {
    console.error('Order service request failed:', error.message);
    res.status(500).json({ error: 'Error fetching orders' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const url = `${ORDER_SERVICE_URL}/orders`;

    const response = await axios.post(url, req.body, {
      timeout: 5000
    });

    console.log(`POST ${url} -> HTTP ${response.status}`);

    res.json(response.data);
  } catch (error) {
    console.error('Order creation failed:', error.message);
    res.status(500).json({ error: 'Error creating order' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Gateway service running on port ${port}`);
});
