import NodeCache from "node-cache";

const cache = new NodeCache({ stdTTL: 900, checkperiod: 300 });

class CacheService {
    set(key, value, ttl = 900) {
        return cache.set(key, value, ttl);
    }

    get(key) {
        return cache.get(key);
    }

    del(key) {
        return cache.del(key);
    }

    flush() {
        return cache.flushAll();
    }
}

export default new CacheService();
