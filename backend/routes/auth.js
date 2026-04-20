const express = require('express');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'project-manager-dev-secret-change-in-production';
const JWT_EXPIRES = '7d';

function validateUsername(username) {
  if (typeof username !== 'string') return '用户名格式不正确';
  const s = username.trim();
  if (s.length < 1 || s.length > 6) return '用户名为1～6个字符';
  if (!/^[\u4e00-\u9fa5a-zA-Z]+$/.test(s)) return '用户名仅支持中文或英文字母';
  return null;
}

function validatePasswordPlain(password) {
  if (typeof password !== 'string') return '密码格式不正确';
  if (password.length < 1 || password.length > 10) return '密码为1～10位';
  if (!/^[a-zA-Z0-9]+$/.test(password)) return '密码仅支持数字与英文字母';
  const onlyDigits = /^[0-9]+$/.test(password);
  const onlyLetters = /^[a-zA-Z]+$/.test(password);
  const mixed = /[0-9]/.test(password) && /[a-zA-Z]/.test(password);
  if (!onlyDigits && !onlyLetters && !mixed) {
    return '密码需为纯数字、纯英文，或英文与数字组合';
  }
  return null;
}

function signToken(user) {
  return jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function authMiddleware(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未登录或令牌无效' });
  }
  const token = h.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.sub, username: payload.username };
    next();
  } catch {
    return res.status(401).json({ error: '登录已过期，请重新登录' });
  }
}

router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    const uErr = validateUsername(username);
    if (uErr) return res.status(400).json({ error: uErr });
    const pErr = validatePasswordPlain(password);
    if (pErr) return res.status(400).json({ error: pErr });

    const name = username.trim();
    const [exists] = await query('SELECT id FROM users WHERE username = ?', [name]);
    if (exists.length > 0) {
      return res.status(409).json({ error: '该用户名已被注册' });
    }

    const [result] = await query('INSERT INTO users (username, password) VALUES (?, ?) RETURNING id', [name, password]);

    const user = { id: result[0].id, username: name };
    const token = signToken(user);
    res.status(201).json({ token, user: { id: user.id, username: user.username } });
  } catch (error) {
    if (error.code === '23505') { // PostgreSQL unique violation
      return res.status(409).json({ error: '该用户名已被注册' });
    }
    res.status(500).json({ error: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const uErr = validateUsername(username);
    if (uErr) return res.status(400).json({ error: uErr });
    const pErr = validatePasswordPlain(password);
    if (pErr) return res.status(400).json({ error: pErr });

    const name = username.trim();
    const [rows] = await query('SELECT id, username, password FROM users WHERE username = ?', [name]);
    if (rows.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }
    const row = rows[0];
    if (row.password !== password) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const user = { id: row.id, username: row.username };
    const token = signToken(user);
    res.json({ token, user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await query('SELECT id, username, created_at FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/users', authMiddleware, async (req, res) => {
  try {
    const [rows] = await query(
      'SELECT id, username, created_at FROM users ORDER BY created_at DESC, id DESC'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
module.exports.authMiddleware = authMiddleware;
