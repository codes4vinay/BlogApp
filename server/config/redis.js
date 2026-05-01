const { createClient } = require('redis');

let redisClient;

async function connectRedis() {
  if (!process.env.REDIS_URL) {
    console.log('Redis disabled: REDIS_URL not configured');
    return null;
  }

  redisClient = createClient({ url: process.env.REDIS_URL });
  redisClient.on('error', (error) => {
    console.error('Redis error:', error.message);
  });
  await redisClient.connect();
  console.log('Redis connected successfully');
  return redisClient;
}

function getRedisClient() {
  return redisClient;
}

async function clearBlogCache() {
  if (!redisClient?.isOpen) return;
  await redisClient.del('blogs:all');
}

module.exports = {
  connectRedis,
  getRedisClient,
  clearBlogCache,
};
