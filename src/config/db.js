const { Pool } = require('pg');

const databaseUrl = new URL(process.env.DATABASE_URL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: databaseUrl.hostname.includes('supabase.com')
    ? { rejectUnauthorized: false }
    : false,
});

pool.on('error', (error) => {
  console.error('PostgreSQL pool error:', error.message);
});

module.exports = pool;