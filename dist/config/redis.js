"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeRedisConnection = exports.getRedisClient = exports.redisClient = exports.getRedisConfig = void 0;
const redis_1 = require("redis");
const getRedisConfig = () => ({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0', 10),
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    connectTimeout: 5000,
});
exports.getRedisConfig = getRedisConfig;
class RedisClient {
    constructor() {
        this.client = null;
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 10;
        this.config = (0, exports.getRedisConfig)();
    }
    async connect() {
        if (this.client && this.client.isOpen) {
            return this.client;
        }
        if (this.isConnecting) {
            // Wait for existing connection attempt
            while (this.isConnecting) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            if (this.client && this.client.isOpen) {
                return this.client;
            }
        }
        this.isConnecting = true;
        try {
            const url = this.config.password
                ? `redis://:${this.config.password}@${this.config.host}:${this.config.port}/${this.config.db}`
                : `redis://${this.config.host}:${this.config.port}/${this.config.db}`;
            this.client = (0, redis_1.createClient)({
                url,
                socket: {
                    connectTimeout: this.config.connectTimeout,
                    reconnectStrategy: (retries) => {
                        if (retries >= this.maxReconnectAttempts) {
                            console.error(`Redis connection failed after ${retries} attempts`);
                            return false;
                        }
                        const delay = Math.min(retries * 50, 500);
                        console.log(`Redis reconnecting in ${delay}ms (attempt ${retries + 1})`);
                        return delay;
                    }
                }
            });
            // Set up event handlers
            this.client.on('error', (err) => {
                console.error('Redis Client Error:', err);
            });
            this.client.on('connect', () => {
                console.log('Redis client connected');
                this.reconnectAttempts = 0;
            });
            this.client.on('ready', () => {
                console.log('Redis client ready');
            });
            this.client.on('end', () => {
                console.log('Redis client disconnected');
            });
            this.client.on('reconnecting', () => {
                this.reconnectAttempts++;
                console.log(`Redis client reconnecting (attempt ${this.reconnectAttempts})`);
            });
            await this.client.connect();
            this.isConnecting = false;
            return this.client;
        }
        catch (error) {
            this.isConnecting = false;
            console.error('Failed to connect to Redis:', error);
            throw new Error(`Redis connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async disconnect() {
        if (this.client && this.client.isOpen) {
            await this.client.disconnect();
            this.client = null;
        }
    }
    getClient() {
        return this.client;
    }
    isConnected() {
        return this.client?.isOpen || false;
    }
    async ping() {
        const client = await this.connect();
        return await client.ping();
    }
}
// Singleton instance
exports.redisClient = new RedisClient();
// Helper function to get connected client
const getRedisClient = async () => {
    return await exports.redisClient.connect();
};
exports.getRedisClient = getRedisClient;
// Graceful shutdown handler
const closeRedisConnection = async () => {
    await exports.redisClient.disconnect();
};
exports.closeRedisConnection = closeRedisConnection;
//# sourceMappingURL=redis.js.map