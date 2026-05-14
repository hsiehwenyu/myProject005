const { open } = require('sqlite');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

let db;

async function getDb() {
  if (db) return db;
  db = await open({
    filename: path.join(__dirname, 'database.sqlite'),
    driver: sqlite3.Database,
  });
  await db.run('PRAGMA journal_mode = WAL');
  return db;
}

async function initDb() {
  const db = await getDb();

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id    TEXT PRIMARY KEY,
      username   TEXT UNIQUE NOT NULL,
      password   TEXT NOT NULL,
      role       TEXT NOT NULL CHECK(role IN ('ADMIN','MEMBER')),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS resources (
      resource_id       TEXT PRIMARY KEY,
      resource_name     TEXT NOT NULL,
      resource_type     TEXT NOT NULL,
      max_hours_per_day INTEGER NOT NULL DEFAULT 4,
      available_from    TEXT NOT NULL DEFAULT '06:00',
      available_to      TEXT NOT NULL DEFAULT '22:00',
      is_active         INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS bookings (
      booking_id   TEXT PRIMARY KEY,
      resource_id  TEXT NOT NULL,
      applicant_id TEXT NOT NULL,
      booking_date TEXT NOT NULL,
      start_time   TEXT NOT NULL,
      end_time     TEXT NOT NULL,
      status       TEXT NOT NULL DEFAULT 'PENDING'
                        CHECK(status IN ('PENDING','APPROVED','REJECTED','CANCELLED','COMPLETED')),
      created_at   TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (resource_id)  REFERENCES resources(resource_id),
      FOREIGN KEY (applicant_id) REFERENCES users(user_id)
    );
  `);

  const existing = await db.get('SELECT 1 FROM users LIMIT 1');
  if (!existing) {
    const { v4: uuidv4 } = require('uuid');
    const adminHash = await bcrypt.hash('admin123', 10);
    const memberHash = await bcrypt.hash('member123', 10);
    await db.run(
      'INSERT INTO users (user_id, username, password, role) VALUES (?,?,?,?)',
      [uuidv4(), 'admin', adminHash, 'ADMIN']
    );
    await db.run(
      'INSERT INTO users (user_id, username, password, role) VALUES (?,?,?,?)',
      [uuidv4(), 'member1', memberHash, 'MEMBER']
    );

    const resources = [
      { name: 'MacBook Pro', type: '筆電', hours: 6 },
      { name: 'iPad Pro', type: '平板', hours: 4 },
      { name: 'Nintendo Switch', type: '遊戲機', hours: 3 },
      { name: '客廳電視', type: '電視', hours: 8 },
    ];
    for (const r of resources) {
      await db.run(
        'INSERT INTO resources (resource_id, resource_name, resource_type, max_hours_per_day) VALUES (?,?,?,?)',
        [uuidv4(), r.name, r.type, r.hours]
      );
    }
  }

  return db;
}

module.exports = { getDb, initDb };
