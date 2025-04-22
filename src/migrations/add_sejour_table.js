const db = require('../db');

/**
 * Migration pour créer une nouvelle table 'sejour'
 * - id: INTEGER PRIMARY KEY
 * - titre: TEXT
 * - lieu: TEXT
 * - nbjour: REAL
 * - dateDebut: DATE
 * - dateFin: DATE
 * - commentaire: TEXT
 * - document: BLOB
 * - createdAt: DATETIME DEFAULT CURRENT_TIMESTAMP
 */

function migrate() {
  return new Promise((resolve, reject) => {
    console.log('Démarrage de la migration pour créer la table sejour...');
    
    db.serialize(() => {
      // Vérifier si la table existe déjà
      db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='sejour'", (err, row) => {
        if (err) {
          return reject(err);
        }
        
        if (row) {
          console.log('La table sejour existe déjà, migration ignorée.');
          return resolve();
        }
        
        // Créer la table sejour
        const createTableSQL = `
          CREATE TABLE sejour (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titre TEXT NOT NULL,
            lieu TEXT,
            nbjour REAL,
            dateDebut DATE,
            dateFin DATE,
            commentaire TEXT,
            document BLOB,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            updatedAt DATETIME,
            createdBy INTEGER,
            FOREIGN KEY (createdBy) REFERENCES users(id)
          )
        `;
        
        db.run(createTableSQL, (err) => {
          if (err) {
            console.error('Erreur lors de la création de la table sejour:', err);
            return reject(err);
          }
          
          console.log('Table sejour créée avec succès.');
          
          // Créer un index pour accélérer les recherches
          db.run('CREATE INDEX idx_sejour_dates ON sejour(dateDebut, dateFin)', (err) => {
            if (err) {
              console.error('Erreur lors de la création de l\'index sur la table sejour:', err);
              return reject(err);
            }
            
            console.log('Index créé avec succès sur la table sejour.');
            resolve();
          });
        });
      });
    });
  });
}

// Exporter la fonction de migration
module.exports = { migrate }; 