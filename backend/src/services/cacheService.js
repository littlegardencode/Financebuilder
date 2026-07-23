import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const memoryCache = new Map();
let redisClient = null;
let redisAvailable = false;

if (process.env.REDIS_URL) {
  try {
    redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.on('error', (err) => {
      console.error('Redis client error:', err.message);
      redisAvailable = false;
      redisClient = null;
    });
    await redisClient.connect();
    redisAvailable = true;
    console.log('Connected to Redis');
  } catch (err) {
    console.error('Redis connection failed:', err.message);
    redisClient = null;
    redisAvailable = false;
  }
}

const fallbackSet = async (key, value, ttlSeconds) => {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  memoryCache.set(key, { value, expiresAt });
};

const fallbackGet = async (key) => {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
};

export const cacheSet = async (key, value, ttlSeconds) => {
  if (redisAvailable && redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
      return;
    } catch (err) {
      console.error('Redis set failed, falling back to memory cache', err.message);
    }
  }
  await fallbackSet(key, value, ttlSeconds);
};

export const cacheGet = async (key) => {
  if (redisAvailable && redisClient) {
    try {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    } catch (err) {
      console.error('Redis get failed, falling back to memory cache', err.message);
    }
  }
  return fallbackGet(key);
};

export const cacheDel = async (key) => {
  if (redisAvailable && redisClient) {
    try {
      await redisClient.del(key);
      return;
    } catch (err) {
      console.error('Redis delete failed, falling back to memory cache', err.message);
    }
  }
  memoryCache.delete(key);
};
