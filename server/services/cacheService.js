import NodeCache from 'node-cache';

class ServerCacheService {
  constructor() {
    this.cache = new NodeCache({
      stdTTL: 300, // 5 minutes
      checkperiod: 60,
      useClones: false
    });
    this.inFlightRequests = new Map();
  }

  async getOrFetch(key, fetchFn) {
    // Check cache first
    const cachedData = this.cache.get(key);
    if (cachedData) {
      console.log('Cache hit:', key);
      return cachedData;
    }

    // Check for in-flight requests
    if (this.inFlightRequests.has(key)) {
      console.log('Using in-flight request:', key);
      return this.inFlightRequests.get(key);
    }

    // Fetch new data
    console.log('Cache miss - fetching:', key);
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

  getData(key) {
    return this.cache.get(key);
  }

  setData(key, data, ttl = 300) {
    return this.cache.set(key, data, ttl);
  }

  clear() {
    this.inFlightRequests.clear();
    return this.cache.flushAll();
  }

  getStats() {
    return {
      hits: this.cache.getStats().hits,
      misses: this.cache.getStats().misses,
      keys: this.cache.keys(),
      inFlightRequests: Array.from(this.inFlightRequests.keys())
    };
  }
}

export const cacheService = new ServerCacheService();
