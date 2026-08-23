const db = require('../db');

/**
 * Ajoute la colonne animateur (id utilisateur organisateur) à la table events.
 */
function migrate() {
  return new Promise((resolve, reject) => {
    console.log('Migration: ajout de la colonne animateur à events...');
    db.run('ALTER TABLE events ADD COLUMN animateur INTEGER REFERENCES users(id)', (err) => {
      if (err) {
        if (err.message.includes('duplicate column name')) {
          console.log('La colonne animateur existe déjà.');
          return resolve();
        }
        return reject(err);
      }
      console.log('Colonne animateur ajoutée à events.');
      resolve();
    });
  });
}

module.exports = { migrate };
