/**
 * Script pour créer une sauvegarde de la base de données
 * Utilisez: npm run backup
 */

const fs = require('fs');
const path = require('path');

// Chemin de la base de données et du dossier de backup
const dbPath = path.join(__dirname, '../../data/hiking.db');
const backupDir = path.join(__dirname, '../../data/backups');

// S'assurer que le dossier de sauvegarde existe
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
  console.log(`Dossier de sauvegarde créé: ${backupDir}`);
}

// Créer un nom de fichier avec horodatage
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFilename = `hiking_backup_${timestamp}.db`;
const backupPath = path.join(backupDir, backupFilename);

// Vérifier si la base de données existe
if (!fs.existsSync(dbPath)) {
  console.error('Erreur: Base de données source introuvable:', dbPath);
  process.exit(1);
}

// Créer la sauvegarde
try {
  // Utiliser les streams pour la copie
  const readStream = fs.createReadStream(dbPath);
  const writeStream = fs.createWriteStream(backupPath);
  
  readStream.on('error', (err) => {
    console.error('Erreur lors de la lecture de la base de données:', err.message);
    process.exit(1);
  });
  
  writeStream.on('error', (err) => {
    console.error('Erreur lors de l\'écriture de la sauvegarde:', err.message);
    process.exit(1);
  });
  
  writeStream.on('finish', () => {
    // Obtenir la taille du fichier
    const stats = fs.statSync(backupPath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    
    console.log(`✅ Sauvegarde créée avec succès: ${backupFilename}`);
    console.log(`📁 Chemin: ${backupPath}`);
    console.log(`📊 Taille: ${fileSizeMB} MB`);
    
    // Lister les sauvegardes existantes
    const backups = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('hiking_backup_') && file.endsWith('.db'))
      .map(file => ({
        filename: file,
        path: path.join(backupDir, file),
        size: fs.statSync(path.join(backupDir, file)).size,
        created: new Date(file.replace('hiking_backup_', '').replace('.db', '').replace(/-/g, ':')).toISOString()
      }))
      .sort((a, b) => new Date(b.created) - new Date(a.created));
    
    console.log(`\n📋 Nombre total de sauvegardes: ${backups.length}`);
    console.log(`📅 Dernières 5 sauvegardes:`);
    
    backups.slice(0, 5).forEach((backup, index) => {
      const date = new Date(backup.created).toLocaleString();
      const sizeMB = (backup.size / (1024 * 1024)).toFixed(2);
      console.log(`   ${index + 1}. ${backup.filename} (${sizeMB} MB) - ${date}`);
    });
  });
  
  // Effectuer la copie
  readStream.pipe(writeStream);
  
} catch (error) {
  console.error('Exception lors de la sauvegarde:', error.message);
  process.exit(1);
} 