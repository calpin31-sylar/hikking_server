const db = require('../db');

/**
 * Ajoute actif + dateActivation sur sejour, puis recopie
 * les valeurs depuis activite (type Séjour).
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
    console.log('Migration: publication des séjours (actif, dateActivation)...');
    addColumn('ALTER TABLE sejour ADD COLUMN actif INTEGER DEFAULT 0')
      .then(() => addColumn('ALTER TABLE sejour ADD COLUMN dateActivation DATE'))
      .then(() => {
        db.run(`UPDATE sejour SET
                  actif = COALESCE((
                    SELECT a.actif FROM activite a
                    WHERE a.type = 'Séjour' AND a.id_reference = sejour.id
                    ORDER BY a.id DESC LIMIT 1
                  ), 0),
                  dateActivation = (
                    SELECT a.date_activation FROM activite a
                    WHERE a.type = 'Séjour' AND a.id_reference = sejour.id
                    ORDER BY a.id DESC LIMIT 1
                  )
                WHERE EXISTS (
                  SELECT 1 FROM activite a
                  WHERE a.type = 'Séjour' AND a.id_reference = sejour.id
                )`, (err) => {
          if (err) {
            console.error('Erreur lors de la copie depuis activite:', err);
            return reject(err);
          }
          console.log('Colonnes actif et dateActivation prêtes sur sejour.');
          resolve();
        });
      })
      .catch(reject);
  });
}

module.exports = { migrate };
