const Redis = require('ioredis');
if (!process.env.REDIS_URL) throw new Error('REDIS_URL is not set');
const redis = new Redis(process.env.REDIS_URL);
redis.on('error', err => console.error('[Redis singleton]', err.message));
module.exports = redis;