import { RedisClientType } from 'redis';
export interface RedisConfig {
    host: string;
    port: number;
    password?: string;
    db?: number;
    retryDelayOnFailover: number;
    maxRetriesPerRequest: number;
    connectTimeout: number;
}
export declare const getRedisConfig: () => RedisConfig;
declare class RedisClient {
    private client;
    private config;
    private isConnecting;
    private reconnectAttempts;
    private maxReconnectAttempts;
    constructor();
    connect(): Promise<RedisClientType>;
    disconnect(): Promise<void>;
    getClient(): RedisClientType | null;
    isConnected(): boolean;
    ping(): Promise<string>;
}
export declare const redisClient: RedisClient;
export declare const getRedisClient: () => Promise<RedisClientType>;
export declare const closeRedisConnection: () => Promise<void>;
export {};
//# sourceMappingURL=redis.d.ts.map