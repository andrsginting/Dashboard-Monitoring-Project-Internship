import NodeCache from 'node-cache';

class RequestManager {
  constructor() {
    this.cache = new NodeCache({ stdTTL: 60 }); // 60 seconds cache
    this.requestQueue = new Map();
    this.inFlightRequests = new Map();
    this.rateLimitWindow = 1000; // 1 second window
    this.maxRequestsPerWindow = 10;
    this.requestCounts = new Map();
  }

  async batchRequest(key, fetchFn) {
    // Check cache first
    const cachedData = this.cache.get(key);
    if (cachedData) {
      return cachedData;
    }

    // Check if request is already in flight
    if (this.inFlightRequests.has(key)) {
      return this.inFlightRequests.get(key);
    }

    // Check rate limit
    if (this.isRateLimited(key)) {
      throw new Error('Rate limit exceeded');
    }

    // Create new request promise
    const promise = (async () => {
      try {
        const data = await fetchFn();
        this.cache.set(key, data);
        return data;
      } finally {
        this.inFlightRequests.delete(key);
      }
    })();

    this.inFlightRequests.set(key, promise);
    return promise;
  }

  isRateLimited(key) {
    const now = Date.now();
    const windowKey = `${key}_${Math.floor(now / this.rateLimitWindow)}`;
    const currentCount = this.requestCounts.get(windowKey) || 0;

    if (currentCount >= this.maxRequestsPerWindow) {
      return true;
    }

    this.requestCounts.set(windowKey, currentCount + 1);
    setTimeout(() => this.requestCounts.delete(windowKey), this.rateLimitWindow);
    
    return false;
  }

  clearCache() {
    this.cache.flushAll();
    this.inFlightRequests.clear();
    this.requestCounts.clear();
  }
}

export const requestManager = new RequestManager();
