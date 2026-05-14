const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db/init');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/resources
router.get('/', requireAuth, async (req, res) => {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM resources WHERE is_active = 1 ORDER BY resource_name');
  res.json(rows);
});

// GET /api/resources/all  (admin sees inactive too)
router.get('/all', requireAdmin, async (req, res) => {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM resources ORDER BY resource_name');
  res.json(rows);
});

// POST /api/resources  (admin only)
router.post('/', requireAdmin, async (req, res) => {
  const { resource_name, resource_type, max_hours_per_day = 4, available_from = '06:00', available_to = '22:00' } = req.body;
  if (!resource_name || !resource_type) return res.status(400).json({ error: '請填寫設備名稱與類型' });
  const db = await getDb();
  const id = uuidv4();
  await db.run(
    'INSERT INTO resources (resource_id, resource_name, resource_type, max_hours_per_day, available_from, available_to) VALUES (?,?,?,?,?,?)',
    [id, resource_name, resource_type, max_hours_per_day, available_from, available_to]
  );
  res.status(201).json({ resource_id: id, resource_name, resource_type, max_hours_per_day, available_from, available_to, is_active: 1 });
});

// PUT /api/resources/:id  (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
  const { resource_name, resource_type, max_hours_per_day, available_from, available_to, is_active } = req.body;
  const db = await getDb();
  const r = await db.get('SELECT * FROM resources WHERE resource_id = ?', [req.params.id]);
  if (!r) return res.status(404).json({ error: '資源不存在' });
  await db.run(
    `UPDATE resources SET
      resource_name = ?, resource_type = ?, max_hours_per_day = ?,
      available_from = ?, available_to = ?, is_active = ?
     WHERE resource_id = ?`,
    [
      resource_name ?? r.resource_name,
      resource_type ?? r.resource_type,
      max_hours_per_day ?? r.max_hours_per_day,
      available_from ?? r.available_from,
      available_to ?? r.available_to,
      is_active ?? r.is_active,
      req.params.id,
    ]
  );
  res.json({ message: '更新成功' });
});

// DELETE /api/resources/:id  (admin only - soft delete)
router.delete('/:id', requireAdmin, async (req, res) => {
  const db = await getDb();
  await db.run('UPDATE resources SET is_active = 0 WHERE resource_id = ?', [req.params.id]);
  res.json({ message: '已停用資源' });
});

module.exports = router;
