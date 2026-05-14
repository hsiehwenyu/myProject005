const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/init');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function toMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

async function checkConflict(db, resourceId, date, startTime, endTime, excludeId = null) {
  let sql = `
    SELECT booking_id FROM bookings
    WHERE resource_id = ? AND booking_date = ?
      AND status IN ('PENDING','APPROVED')
      AND start_time < ? AND end_time > ?
  `;
  const params = [resourceId, date, endTime, startTime];
  if (excludeId) { sql += ' AND booking_id != ?'; params.push(excludeId); }
  return db.get(sql, params);
}

async function checkDailyHours(db, resourceId, date, startTime, endTime, applicantId, excludeId = null) {
  const resource = await db.get('SELECT max_hours_per_day FROM resources WHERE resource_id = ?', [resourceId]);
  if (!resource) return false;
  let sql = `
    SELECT start_time, end_time FROM bookings
    WHERE resource_id = ? AND booking_date = ? AND applicant_id = ?
      AND status IN ('PENDING','APPROVED')
  `;
  const params = [resourceId, date, applicantId];
  if (excludeId) { sql += ' AND booking_id != ?'; params.push(excludeId); }
  const existing = await db.all(sql, params);
  const newMins = toMinutes(endTime) - toMinutes(startTime);
  const usedMins = existing.reduce((sum, b) => sum + toMinutes(b.end_time) - toMinutes(b.start_time), 0);
  return (usedMins + newMins) / 60 > resource.max_hours_per_day;
}

// GET /api/bookings/timeline?date=YYYY-MM-DD
router.get('/timeline', requireAuth, async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: '請提供日期參數' });
  const db = await getDb();

  const resources = await db.all('SELECT * FROM resources WHERE is_active = 1 ORDER BY resource_name');
  const isAdmin = req.user.role === 'ADMIN';

  const bookings = await db.all(
    `SELECT b.*, u.username FROM bookings b
     JOIN users u ON b.applicant_id = u.user_id
     WHERE b.booking_date = ? AND b.status IN ('PENDING','APPROVED','COMPLETED')
     ORDER BY b.start_time`,
    [date]
  );

  const filtered = bookings.filter(b => {
    if (isAdmin) return true;
    if (b.status === 'APPROVED' || b.status === 'COMPLETED') return true;
    return b.applicant_id === req.user.userId;
  });

  res.json({ resources, bookings: filtered, date });
});

// GET /api/bookings  (my bookings or all for admin)
router.get('/', requireAuth, async (req, res) => {
  const db = await getDb();
  const { status, date } = req.query;
  const isAdmin = req.user.role === 'ADMIN';

  let sql = `SELECT b.*, u.username, r.resource_name, r.resource_type
             FROM bookings b
             JOIN users u ON b.applicant_id = u.user_id
             JOIN resources r ON b.resource_id = r.resource_id`;
  const params = [];
  const where = [];

  if (!isAdmin) { where.push('b.applicant_id = ?'); params.push(req.user.userId); }
  if (status) { where.push('b.status = ?'); params.push(status); }
  if (date) { where.push('b.booking_date = ?'); params.push(date); }

  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY b.booking_date DESC, b.start_time DESC';

  const rows = await db.all(sql, params);
  res.json(rows);
});

// POST /api/bookings
router.post('/', requireAuth, async (req, res) => {
  const { resource_id, booking_date, start_time, end_time } = req.body;
  if (!resource_id || !booking_date || !start_time || !end_time) {
    return res.status(400).json({ error: '請填寫完整預約資訊' });
  }
  if (toMinutes(start_time) >= toMinutes(end_time)) {
    return res.status(400).json({ error: '結束時間必須晚於開始時間' });
  }
  const db = await getDb();
  const resource = await db.get('SELECT * FROM resources WHERE resource_id = ? AND is_active = 1', [resource_id]);
  if (!resource) return res.status(404).json({ error: '資源不存在或已停用' });

  if (toMinutes(start_time) < toMinutes(resource.available_from) ||
      toMinutes(end_time) > toMinutes(resource.available_to)) {
    return res.status(400).json({ error: `借用時間需在 ${resource.available_from}~${resource.available_to} 之間` });
  }

  const conflict = await checkConflict(db, resource_id, booking_date, start_time, end_time);
  if (conflict) return res.status(409).json({ error: '該時段已有衝突預約' });

  const exceeded = await checkDailyHours(db, resource_id, booking_date, start_time, end_time, req.user.userId);
  if (exceeded) return res.status(400).json({ error: `超過每日最長借用時數（${resource.max_hours_per_day} 小時）` });

  const id = uuidv4();
  await db.run(
    'INSERT INTO bookings (booking_id, resource_id, applicant_id, booking_date, start_time, end_time) VALUES (?,?,?,?,?,?)',
    [id, resource_id, req.user.userId, booking_date, start_time, end_time]
  );
  res.status(201).json({ booking_id: id, status: 'PENDING' });
});

// PUT /api/bookings/:id/approve  (admin only)
router.put('/:id/approve', requireAdmin, async (req, res) => {
  const db = await getDb();
  const booking = await db.get('SELECT * FROM bookings WHERE booking_id = ?', [req.params.id]);
  if (!booking) return res.status(404).json({ error: '預約不存在' });
  if (booking.status !== 'PENDING') return res.status(400).json({ error: '僅可核准待審核預約' });

  const conflict = await checkConflict(db, booking.resource_id, booking.booking_date, booking.start_time, booking.end_time, booking.booking_id);
  if (conflict) return res.status(409).json({ error: '核准失敗：時段衝突' });

  await db.run('UPDATE bookings SET status = ? WHERE booking_id = ?', ['APPROVED', req.params.id]);
  res.json({ message: '已核准', booking_id: req.params.id });
});

// PUT /api/bookings/:id/reject  (admin only)
router.put('/:id/reject', requireAdmin, async (req, res) => {
  const db = await getDb();
  const booking = await db.get('SELECT * FROM bookings WHERE booking_id = ?', [req.params.id]);
  if (!booking) return res.status(404).json({ error: '預約不存在' });
  if (booking.status !== 'PENDING') return res.status(400).json({ error: '僅可拒絕待審核預約' });
  await db.run('UPDATE bookings SET status = ? WHERE booking_id = ?', ['REJECTED', req.params.id]);
  res.json({ message: '已拒絕', booking_id: req.params.id });
});

// PUT /api/bookings/:id/cancel  (owner or admin)
router.put('/:id/cancel', requireAuth, async (req, res) => {
  const db = await getDb();
  const booking = await db.get('SELECT * FROM bookings WHERE booking_id = ?', [req.params.id]);
  if (!booking) return res.status(404).json({ error: '預約不存在' });
  if (req.user.role !== 'ADMIN' && booking.applicant_id !== req.user.userId) {
    return res.status(403).json({ error: '無權取消此預約' });
  }
  if (!['PENDING', 'APPROVED'].includes(booking.status)) {
    return res.status(400).json({ error: '此預約狀態無法取消' });
  }
  await db.run('UPDATE bookings SET status = ? WHERE booking_id = ?', ['CANCELLED', req.params.id]);
  res.json({ message: '已取消', booking_id: req.params.id });
});

// Auto-complete: mark past approved bookings as COMPLETED
router.post('/complete-past', requireAdmin, async (req, res) => {
  const db = await getDb();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const currentTime = now.toTimeString().slice(0, 5);
  const result = await db.run(
    `UPDATE bookings SET status = 'COMPLETED'
     WHERE status = 'APPROVED'
       AND (booking_date < ? OR (booking_date = ? AND end_time <= ?))`,
    [today, today, currentTime]
  );
  res.json({ updated: result.changes });
});

module.exports = router;
