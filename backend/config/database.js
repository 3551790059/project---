const { Pool } = require('pg');

const poolConfig = process.env.DATABASE_URL ? 
  { 
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('render.com') ? { rejectUnauthorized: false } : false
  } : 
  {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'project_manager',
    port: parseInt(process.env.DB_PORT || '5432'),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
    ssl: process.env.DB_HOST && process.env.DB_HOST.includes('render.com') ? { rejectUnauthorized: false } : false
  };

const pool = new Pool(poolConfig);

// 占位符转换函数
function convertPlaceholders(sql) {
  let pgSql = sql;
  let paramIndex = 1;
  while (pgSql.includes('?')) {
    pgSql = pgSql.replace('?', `$${paramIndex}`);
    paramIndex++;
  }
  return pgSql;
}

// 兼容 mysql2 的 query 接口
const query = async (sql, params = []) => {
  const pgSql = convertPlaceholders(sql);
  const result = await pool.query(pgSql, params);
  
  // 模拟 mysql2 的返回格式
  return [result.rows, result.rowCount];
};

// 兼容 mysql2 的 execute 接口（和 query 一样）
const execute = query;

// 兼容 mysql2 的 getConnection 接口
const getConnection = async () => {
  const client = await pool.connect();
  
  // 返回一个模拟的 connection 对象
  return {
    query: async (sql, params = []) => {
      const pgSql = convertPlaceholders(sql);
      const result = await client.query(pgSql, params);
      return [result.rows, result.rowCount];
    },
    execute: async (sql, params = []) => {
      const pgSql = convertPlaceholders(sql);
      const result = await client.query(pgSql, params);
      return [result.rows, result.rowCount];
    },
    beginTransaction: async () => {
      await client.query('BEGIN');
    },
    commit: async () => {
      await client.query('COMMIT');
    },
    rollback: async () => {
      await client.query('ROLLBACK');
    },
    release: () => {
      client.release();
    }
  };
};

module.exports = {
  query,
  execute,
  getConnection,
  pool
};
