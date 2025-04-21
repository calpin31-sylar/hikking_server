/**
 * Script pour créer une sauvegarde de la base de données utilisant l'API SQLite
 * Utilisez: npm run backup
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Chemin de la base de données et du dossier de backup
const dbPath = path.join(__dirname, '../../data/hiking.db');
const backupDir = path.join(__dirname, '../../data/backups');

// S'assurer que le dossier de sauvegarde existe
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
  console.log(`Dossier de sauvegarde créé: ${backupDir}`);
}

// Créer un nom de fichier avec horodatage
const timestamp = new Date().toDateString().replace(/ /g, '-');
const backupFilename = `hiking_backup_${timestamp}.db`;
const backupPath = path.join(backupDir, backupFilename);

// Vérifier si la base de données existe
if (!fs.existsSync(dbPath)) {
  console.error('Erreur: Base de données source introuvable:', dbPath);
  process.exit(1);
}

// Créer la sauvegarde en utilisant l'API native de SQLite
try {
  console.log('Démarrage de la sauvegarde utilisant l\'API native SQLite...');
  
  // Connexion à la base de données source
  const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
      console.error('Erreur lors de la connexion à la base de données:', err.message);
      process.exit(1);
    }
    
    // Utilisation de l'API de sauvegarde SQLite
    db.serialize(() => {
      // Vérifier l'intégrité avant la sauvegarde
      console.log('Vérification de l\'intégrité de la base de données avant sauvegarde...');
      db.get('PRAGMA integrity_check', (err, result) => {
        if (err) {
          console.error('Erreur lors de la vérification d\'intégrité:', err.message);
          db.close();
          process.exit(1);
        }
        
        if (result.integrity_check !== 'ok') {
          console.error('La vérification d\'intégrité a échoué. Résultat:', result.integrity_check);
          db.close();
          process.exit(1);
        }
        
        console.log('✅ Vérification d\'intégrité réussie');
        
        // Créer la sauvegarde via l'API SQLite3
        db.run(`VACUUM INTO '${backupPath}'`, function(err) {
          if (err) {
            console.error('Erreur lors de la sauvegarde:', err.message);
            db.close();
            process.exit(1);
          }
          
          console.log('✅ Sauvegarde terminée avec succès en utilisant l\'API native SQLite');
          
          // Obtenir la taille du fichier
          const stats = fs.statSync(backupPath);
          const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
          
          console.log(`📁 Chemin: ${backupPath}`);
          console.log(`📊 Taille: ${fileSizeMB} MB`);
          
          // Lister les sauvegardes existantes
          const backups = fs.readdirSync(backupDir)
            .filter(file => file.startsWith('hiking_backup_') && file.endsWith('.db'))
            .map(file => ({
              filename: file,
              path: path.join(backupDir, file),
              size: fs.statSync(path.join(backupDir, file)).size,
              created: new Date(file.replace('hiking_backup_', '').replace('.db', '').replace(/-/g, ' ')).toDateString()
            }))
            .sort((a, b) => new Date(b.created) - new Date(a.created));
          
          console.log(`\n📋 Nombre total de sauvegardes: ${backups.length}`);
          console.log(`📅 Dernières 5 sauvegardes:`);
          
          backups.slice(0, 5).forEach((backup, index) => {
            const date = new Date(backup.created).toLocaleString();
            const sizeMB = (backup.size / (1024 * 1024)).toFixed(2);
            console.log(`   ${index + 1}. ${backup.filename} (${sizeMB} MB) - ${date}`);
          });
          
          // Fermer la connexion
          db.close((err) => {
            if (err) {
              console.error('Erreur lors de la fermeture de la base de données:', err.message);
            } else {
              console.log('Connexion à la base de données fermée');
            }
          });
        });
      });
    });
  });
} catch (error) {
  console.error('Exception lors de la sauvegarde:', error.message);
  process.exit(1);
} 