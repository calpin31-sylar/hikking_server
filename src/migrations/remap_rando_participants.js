const db = require('../db');

/**
 * participants.eventId stockait l'id d'activite pour les randonnées.
 * On le remappe vers events.id (activite.id_reference).
 * Les inscriptions séjour restent sur l'id d'activité.
 */
function migrate() {
  return new Promise((resolve, reject) => {
    console.log('Migration: inscriptions randonnée vers events.id...');
    db.serialize(() => {
      db.run(`
        DELETE FROM participants
        WHERE eventId IN (SELECT id FROM activite WHERE type = 'Randonnée')
          AND EXISTS (
            SELECT 1 FROM participants p2
            JOIN activite a ON a.id = participants.eventId AND a.type = 'Randonnée'
            WHERE p2.userId = participants.userId
              AND p2.eventId = a.id_reference
          )
      `, (delErr) => {
        if (delErr) {
          console.error('Erreur lors du nettoyage des doublons participants:', delErr);
          return reject(delErr);
        }
        db.run(`
          UPDATE participants
          SET eventId = (
            SELECT a.id_reference FROM activite a
            WHERE a.id = participants.eventId AND a.type = 'Randonnée'
          )
          WHERE eventId IN (SELECT id FROM activite WHERE type = 'Randonnée')
        `, (err) => {
          if (err) {
            console.error('Erreur lors du remap des inscriptions randonnée:', err);
            return reject(err);
          }
          console.log('Inscriptions randonnée remappées vers events.id.');
          resolve();
        });
      });
    });
  });
}

module.exports = { migrate };
