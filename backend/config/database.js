const { Pool } = require('pg');

console.log('=== 数据库配置调试 ===');
console.log('DATABASE_URL:', process.env.DATABASE_URL ? '已设置' : '未设置');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_PORT:', process.env.DB_PORT);
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_NAME:', process.env.DB_NAME);
console.log('========================');

let poolConfig;

if (process.env.DATABASE_URL) {
  console.log('使用 DATABASE_URL 连接');
  poolConfig = { 
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('render.com') ? { rejectUnauthorized: false } : false
  };
} else {
  console.log('使用分离的环境变量连接');
  poolConfig = {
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
}

console.log('最终 poolConfig:', {
  ...poolConfig,
  password: poolConfig.password ? '***' : undefined,
  connectionString: poolConfig.connectionString ? '***' : undefined
});

const pool = new Pool(poolConfig);

// 测试连接
pool.on('connect', () => {
  console.log('数据库连接成功！');
});

pool.on('error', (err) => {
  console.error('数据库连接错误:', err);
});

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
  try {
    const pgSql = convertPlaceholders(sql);
    console.log('执行 SQL:', pgSql);
    console.log('参数:', params);
    const result = await pool.query(pgSql, params);
    console.log('SQL 执行成功，影响行数:', result.rowCount);
    
    // 模拟 mysql2 的返回格式
    return [result.rows, result.rowCount];
  } catch (error) {
    console.error('SQL 执行错误:', error);
    throw error;
  }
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
