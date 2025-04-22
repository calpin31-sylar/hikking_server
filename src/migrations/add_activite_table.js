const db = require('../db');

/**
 * Migration pour créer une nouvelle table 'activite'
 * - id: INTEGER PRIMARY KEY
 * - titre: TEXT
 * - actif: BOOLEAN
 * - date_activation: DATE
 * - commentaire: TEXT
 * - type: TEXT
 * - id_reference: INTEGER
 */

function migrate() {
  return new Promise((resolve, reject) => {
    console.log('Démarrage de la migration pour créer la table activite...');
    
    db.serialize(() => {
      // Vérifier si la table existe déjà
      db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='activite'", (err, row) => {
        if (err) {
          return reject(err);
        }
        
        if (row) {
          console.log('La table activite existe déjà, migration ignorée.');
          return resolve();
        }
        
        // Créer la table activite
        const createTableSQL = `
          CREATE TABLE activite (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titre TEXT NOT NULL,
            actif BOOLEAN DEFAULT 1,
            date_activation DATE,
            commentaire TEXT,
            type TEXT,
            id_reference INTEGER,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            updatedAt DATETIME,
            createdBy INTEGER,
            FOREIGN KEY (createdBy) REFERENCES users(id)
          )
        `;
        
        db.run(createTableSQL, (err) => {
          if (err) {
            console.error('Erreur lors de la création de la table activite:', err);
            return reject(err);
          }
          
          console.log('Table activite créée avec succès.');
          
          // Créer un index pour accélérer les recherches
          db.run('CREATE INDEX idx_activite_type_ref ON activite(type, id_reference)', (err) => {
            if (err) {
              console.error('Erreur lors de la création de l\'index sur la table activite:', err);
              return reject(err);
            }
            
            console.log('Index créé avec succès sur la table activite.');
            resolve();
          });
        });
      });
    });
  });
}

// Exporter la fonction de migration
module.exports = { migrate }; 