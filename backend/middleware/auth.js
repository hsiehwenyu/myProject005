const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'family3c_secret_2024';

function signAccess(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '1h' });
}

function signRefresh(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未提供認證 Token' });
  }
  try {
    req.user = jwt.verify(header.slice(7), SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token 無效或已過期' });
  }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: '需要管理者權限' });
    }
    next();
  });
}

module.exports = { signAccess, signRefresh, requireAuth, requireAdmin };
