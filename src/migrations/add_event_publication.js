const db = require('../db');

/**
 * Ajoute actif + dateActivation sur events, puis recopie
 * les valeurs depuis activite (type Randonnée).
 */
function addColumn(sql) {
  return new Promise((resolve, reject) => {
    db.run(sql, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        return reject(err);
      }
      resolve();
    });
  });
}

function migrate() {
  return new Promise((resolve, reject) => {
    console.log('Migration: publication des randonnées (actif, dateActivation)...');
    addColumn('ALTER TABLE events ADD COLUMN actif INTEGER DEFAULT 0')
      .then(() => addColumn('ALTER TABLE events ADD COLUMN dateActivation DATE'))
      .then(() => {
        db.run(`UPDATE events SET
                  actif = COALESCE((
                    SELECT a.actif FROM activite a
                    WHERE a.type = 'Randonnée' AND a.id_reference = events.id
                    ORDER BY a.id DESC LIMIT 1
                  ), 0),
                  dateActivation = (
                    SELECT a.date_activation FROM activite a
                    WHERE a.type = 'Randonnée' AND a.id_reference = events.id
                    ORDER BY a.id DESC LIMIT 1
                  )
                WHERE EXISTS (
                  SELECT 1 FROM activite a
                  WHERE a.type = 'Randonnée' AND a.id_reference = events.id
                )`, (err) => {
          if (err) {
            console.error('Erreur lors de la copie depuis activite:', err);
            return reject(err);
          }
          console.log('Colonnes actif et dateActivation prêtes sur events.');
          resolve();
        });
      })
      .catch(reject);
  });
}

module.exports = { migrate };
