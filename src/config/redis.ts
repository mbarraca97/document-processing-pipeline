import { createClient, RedisClientType } from 'redis';

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  retryDelayOnFailover: number;
  maxRetriesPerRequest: number;
  connectTimeout: number;
}

export const getRedisConfig = (): RedisConfig => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0', 10),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  connectTimeout: 5000,
});

class RedisClient {
  private client: RedisClientType | null = null;
  private config: RedisConfig;
  private isConnecting = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;

  constructor() {
    this.config = getRedisConfig();
  }

  async connect(): Promise<RedisClientType> {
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

      this.client = createClient({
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
    } catch (error) {
      this.isConnecting = false;
      console.error('Failed to connect to Redis:', error);
      throw new Error(`Redis connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async disconnect(): Promise<void> {
    if (this.client && this.client.isOpen) {
      await this.client.disconnect();
      this.client = null;
    }
  }

  getClient(): RedisClientType | null {
    return this.client;
  }

  isConnected(): boolean {
    return this.client?.isOpen || false;
  }

  async ping(): Promise<string> {
    const client = await this.connect();
    return await client.ping();
  }
}

// Singleton instance
export const redisClient = new RedisClient();

// Helper function to get connected client
export const getRedisClient = async (): Promise<RedisClientType> => {
  return await redisClient.connect();
};

// Graceful shutdown handler
export const closeRedisConnection = async (): Promise<void> => {
  await redisClient.disconnect();
};