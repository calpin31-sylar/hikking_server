const db = require('../db');

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function hasColumn(table, column) {
  const cols = await all(`PRAGMA table_info(${table})`);
  return cols.some((c) => c.name === column);
}

async function tableExists(name) {
  const row = await get(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    [name]
  );
  return !!row;
}

/**
 * Distingue randonnées et séjours dans participants (itemType),
 * remappe les inscriptions encore liées à activite.id, puis supprime la table.
 */
async function migrate() {
  console.log('Migration: retrait de la table activite...');

  const hasItemType = await hasColumn('participants', 'itemType');
  if (!hasItemType) {
    await run('PRAGMA foreign_keys = OFF');
    await run(`
      CREATE TABLE participants_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId INTEGER NOT NULL,
        eventId INTEGER NOT NULL,
        itemType TEXT NOT NULL DEFAULT 'event',
        status TEXT NOT NULL,
        registeredAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id),
        UNIQUE(userId, eventId, itemType)
      )
    `);
    await run(`
      INSERT INTO participants_new (id, userId, eventId, itemType, status, registeredAt)
      SELECT id, userId, eventId, 'event', status, registeredAt FROM participants
    `);
    await run('DROP TABLE participants');
    await run('ALTER TABLE participants_new RENAME TO participants');
    await run('PRAGMA foreign_keys = ON');
    console.log('Colonne itemType ajoutée sur participants.');
  }

  if (!(await tableExists('activite'))) {
    console.log('Table activite déjà absente.');
    return;
  }

  await run(`
    DELETE FROM participants
    WHERE eventId IN (SELECT id FROM activite WHERE type = 'Randonnée')
      AND EXISTS (
        SELECT 1 FROM participants p2
        JOIN activite a ON a.id = participants.eventId AND a.type = 'Randonnée'
        WHERE p2.userId = participants.userId
          AND p2.eventId = a.id_reference
          AND COALESCE(p2.itemType, 'event') = 'event'
      )
  `);
  await run(`
    UPDATE participants
    SET eventId = (
      SELECT a.id_reference FROM activite a
      WHERE a.id = participants.eventId AND a.type = 'Randonnée'
    ),
    itemType = 'event'
    WHERE eventId IN (SELECT id FROM activite WHERE type = 'Randonnée')
  `);

  await run(`
    DELETE FROM participants
    WHERE eventId IN (SELECT id FROM activite WHERE type = 'Séjour')
      AND EXISTS (
        SELECT 1 FROM participants p2
        JOIN activite a ON a.id = participants.eventId AND a.type = 'Séjour'
        WHERE p2.userId = participants.userId
          AND p2.eventId = a.id_reference
          AND p2.itemType = 'sejour'
      )
  `);
  await run(`
    UPDATE participants
    SET eventId = (
      SELECT a.id_reference FROM activite a
      WHERE a.id = participants.eventId AND a.type = 'Séjour'
    ),
    itemType = 'sejour'
    WHERE eventId IN (SELECT id FROM activite WHERE type = 'Séjour')
  `);

  await run(`
    DELETE FROM participants
    WHERE eventId IN (
      SELECT id FROM activite WHERE type NOT IN ('Randonnée', 'Séjour')
    )
  `);

  await run('DROP TABLE IF EXISTS activite');
  console.log('Table activite supprimée.');
}

module.exports = { migrate };
