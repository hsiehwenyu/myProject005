const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/init');
const { signAccess, signRefresh, requireAuth } = require('../middleware/auth');
const jwt = require('jsonwebtoken');

const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'family3c_secret_2024';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: '請輸入帳號與密碼' });
  }
  const db = await getDb();
  const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: '帳號或密碼錯誤' });
  }
  const payload = { userId: user.user_id, username: user.username, role: user.role };
  res.json({
    accessToken: signAccess(payload),
    refreshToken: signRefresh(payload),
    user: { userId: user.user_id, username: user.username, role: user.role },
  });
});

// POST /api/auth/refresh
router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: '缺少 refreshToken' });
  try {
    const payload = jwt.verify(refreshToken, SECRET);
    const { userId, username, role } = payload;
    res.json({ accessToken: signAccess({ userId, username, role }) });
  } catch {
    res.status(401).json({ error: 'refreshToken 無效或已過期' });
  }
});

// POST /api/auth/register  (admin only in production; open for initial setup)
router.post('/register', requireAuth, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: '需要管理者權限' });
  const { username, password, role = 'MEMBER' } = req.body;
  if (!username || !password) return res.status(400).json({ error: '請輸入帳號與密碼' });
  const db = await getDb();
  const exists = await db.get('SELECT 1 FROM users WHERE username = ?', [username]);
  if (exists) return res.status(409).json({ error: '帳號已存在' });
  const hash = await bcrypt.hash(password, 10);
  const userId = uuidv4();
  await db.run('INSERT INTO users (user_id, username, password, role) VALUES (?,?,?,?)', [userId, username, hash, role]);
  res.status(201).json({ userId, username, role });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const db = await getDb();
  const user = await db.get('SELECT user_id, username, role, created_at FROM users WHERE user_id = ?', [req.user.userId]);
  res.json(user);
});

// GET /api/auth/users  (admin only)
router.get('/users', requireAuth, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: '需要管理者權限' });
  const db = await getDb();
  const users = await db.all('SELECT user_id, username, role, created_at FROM users ORDER BY created_at');
  res.json(users);
});

// PUT /api/auth/users/:id  (admin only)
router.put('/users/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: '需要管理者權限' });
  const { username, password, role } = req.body;
  const db = await getDb();
  const target = await db.get('SELECT * FROM users WHERE user_id = ?', [req.params.id]);
  if (!target) return res.status(404).json({ error: '使用者不存在' });

  // 不允許修改最後一位管理者的角色為 MEMBER
  if (target.role === 'ADMIN' && role === 'MEMBER') {
    const adminCount = await db.get("SELECT COUNT(*) as cnt FROM users WHERE role='ADMIN'");
    if (adminCount.cnt <= 1) return res.status(400).json({ error: '系統至少需保留一位管理者' });
  }

  if (username && username !== target.username) {
    const exists = await db.get('SELECT 1 FROM users WHERE username = ? AND user_id != ?', [username, req.params.id]);
    if (exists) return res.status(409).json({ error: '帳號名稱已被使用' });
  }

  const newUsername = username || target.username;
  const newRole = role || target.role;
  const newPassword = password ? await bcrypt.hash(password, 10) : target.password;

  await db.run(
    'UPDATE users SET username = ?, role = ?, password = ? WHERE user_id = ?',
    [newUsername, newRole, newPassword, req.params.id]
  );
  res.json({ user_id: req.params.id, username: newUsername, role: newRole });
});

// DELETE /api/auth/users/:id  (admin only)
router.delete('/users/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: '需要管理者權限' });
  if (req.user.userId === req.params.id) return res.status(400).json({ error: '不能刪除自己的帳號' });
  const db = await getDb();
  const target = await db.get('SELECT * FROM users WHERE user_id = ?', [req.params.id]);
  if (!target) return res.status(404).json({ error: '使用者不存在' });

  if (target.role === 'ADMIN') {
    const adminCount = await db.get("SELECT COUNT(*) as cnt FROM users WHERE role='ADMIN'");
    if (adminCount.cnt <= 1) return res.status(400).json({ error: '系統至少需保留一位管理者' });
  }

  await db.run('DELETE FROM users WHERE user_id = ?', [req.params.id]);
  res.json({ message: '已刪除使用者' });
});

module.exports = router;
