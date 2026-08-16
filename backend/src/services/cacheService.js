import NodeCache from "node-cache";

// Khởi tạo cache với TTL mặc định 15 phút, check expired định kỳ mỗi 5 phút
const cache = new NodeCache({ stdTTL: 900, checkperiod: 300 });

class CacheService {
    /**
     * Set cache
     * @param {string} key 
     * @param {any} value 
     * @param {number} ttl TTL tính bằng giây
     */
    set(key, value, ttl = 900) {
        return cache.set(key, value, ttl);
    }

    /**
     * Get cache
     * @param {string} key 
     */
    get(key) {
        return cache.get(key);
    }

    /**
     * Delete cache by key
     * @param {string} key 
     */
    del(key) {
        return cache.del(key);
    }

    /**
     * Flush toàn bộ cache
     */
    flush() {
        return cache.flushAll();
    }
}

export default new CacheService();
