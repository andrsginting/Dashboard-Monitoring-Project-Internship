import express from 'express';
import cors from 'cors';
import NodeCache from 'node-cache';
import fetch from 'node-fetch';
import https from 'https';

const app = express();
const cache = new NodeCache({ 
  stdTTL: 60, // 60 seconds cache
  checkperiod: 120 // Cleanup every 2 minutes
});

// Track in-flight requests to prevent duplicate API calls
const inFlightRequests = new Map();

app.use(cors());
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Create HTTPS agent that ignores SSL errors
const httpsAgent = new https.Agent({
  rejectUnauthorized: false
});

// API proxy middleware
const proxyHandler = async (req, res) => {
  try {
    const apiKey = process.env.VITE_OPMANAGER_API_KEY;
    const baseUrl = process.env.VITE_API_BASE_URL;
    const cacheKey = req.originalUrl;

    // Check cache first
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      console.log('Cache hit:', cacheKey);
      return res.json(cachedData);
    }

    // Check for in-flight request
    if (inFlightRequests.has(cacheKey)) {
      console.log('Using in-flight request:', cacheKey);
      const response = await inFlightRequests.get(cacheKey);
      return res.json(response);
    }

    // Create new request promise
    const requestPromise = (async () => {
      const url = new URL(req.path, baseUrl);
      Object.entries(req.query).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
      url.searchParams.append('apiKey', apiKey);

      console.log('Fetching from OpManager:', url.toString());
      const response = await fetch(url.toString(), {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        agent: httpsAgent
      });

      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }

      const data = await response.json();
      
      // Cache successful responses
      if (!data.error) {
        cache.set(cacheKey, data);
      }

      return data;
    })();

    // Store the promise
    inFlightRequests.set(cacheKey, requestPromise);

    // Wait for response
    const data = await requestPromise;

    // Clean up
    inFlightRequests.delete(cacheKey);

    res.json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Cache monitoring endpoints
app.get('/api/cache/stats', (_, res) => {
  res.json({
    stats: cache.getStats(),
    keys: cache.keys(),
    inFlightRequests: Array.from(inFlightRequests.keys())
  });
});

app.post('/api/cache/clear', (_, res) => {
  cache.flushAll();
  inFlightRequests.clear();
  res.json({ success: true });
});

// Mount proxy handler for all API routes
app.use('/api/json', proxyHandler);

const PORT = process.env.PROXY_PORT || 5000;
app.listen(PORT, () => {
  console.log(`Proxy server running on port ${PORT}`);
});
