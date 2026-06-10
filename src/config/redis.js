const Redis = require('ioredis');
require('dotenv').config();

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

const redisClient = new Redis(redisConfig);

redisClient.on('connect', () => {
  console.log('Redis connected successfully.');
});

redisClient.on('error', (err) => {
  console.error(`Redis connection error: ${err.message}`);
});

module.exports = { redisClient, redisConfig };
