const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const multer = require('multer');
const fs = require('fs');

// Routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const eventRoutes = require('./routes/events');
const adminRoutes = require('./routes/admin');
const sejourRoutes = require('./routes/sejour');
const activiteRoutes = require('./routes/activite');

// Load environment variables
dotenv.config();
console.log(process.env); //returns windows environment variables

const app = express();
const PORT = process.env.PORT || 18000;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

const profilePicsDir = path.join(uploadsDir, 'profile');
if (!fs.existsSync(profilePicsDir)) {
  fs.mkdirSync(profilePicsDir);
}

// Créer le répertoire pour les documents des séjours
const documentsDir = path.join(uploadsDir, 'documents');
if (!fs.existsSync(documentsDir)) {
  fs.mkdirSync(documentsDir);
}

// Middleware pour le debug des requêtes
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  console.log('Headers:', JSON.stringify(req.headers));
  next();
});

// Middleware
app.use(cors());

// Configuration CORS complète pour résoudre les problèmes d'accès depuis d'autres appareils
app.use((req, res, next) => {
  // Autoriser toutes les origines
  res.header('Access-Control-Allow-Origin', '*');
  
  // En-têtes autorisés
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, x-auth-token, Authorization');
  
  // Méthodes autorisées, en particulier pour les requêtes POST
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  
  // Permettre l'envoi de cookies via CORS
  res.header('Access-Control-Allow-Credentials', 'true');
  
  // Exposer l'en-tête contenant le token d'authentification
  res.header('Access-Control-Expose-Headers', 'x-auth-token');
  
  // Configuration de keep-alive à 30 minutes (1800 secondes)
  res.header('Connection', 'keep-alive');
  res.header('Keep-Alive', 'timeout=1800');
  res.header('Access-Control-Max-Age', '1800');
  
  // Préflight requests (OPTIONS)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Serve HTML files from views directory
app.use('/views', express.static(path.join(__dirname, '../views')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sejours', sejourRoutes);
app.use('/api/activites', activiteRoutes);

// Routes de la BDD pour l'administration - redirection vers les routes admin
app.use('/api/db/test', (req, res) => {
  res.json({ success: true, message: 'Connexion à la base de données réussie' });
});

app.use('/api/db/backup', (req, res, next) => {
  req.url = '/db/backup';
  adminRoutes.handle(req, res, next);
});

app.use('/api/db/backups', (req, res, next) => {
  req.url = '/db/backups';
  adminRoutes.handle(req, res, next);
});

app.use('/api/db/backups/:id/restore', (req, res, next) => {
  req.url = `/db/restore/${req.params.id}`;
  adminRoutes.handle(req, res, next);
});

// Routes pour les pages admin
app.use('/api/admin/users', (req, res, next) => {
  req.url = '/db/users';
  adminRoutes.handle(req, res, next);
});

app.use('/api/admin/events', (req, res, next) => {
  req.url = '/db/events';
  adminRoutes.handle(req, res, next);
});

app.use('/api/admin/participants', (req, res, next) => {
  req.url = '/db/participants';
  adminRoutes.handle(req, res, next);
});

app.use('/api/admin/create-user', (req, res, next) => {
  // Rediriger vers la route de création d'utilisateur
  req.method = 'POST';
  req.url = '/user/privileges';
  adminRoutes.handle(req, res, next);
});

app.use('/api/admin/create-event', (req, res, next) => {
  // Rediriger vers la route de création d'événement
  req.method = 'POST';
  req.url = '/event/create';
  eventRoutes.handle(req, res, next);
});

// Root route - try views directory first, then public
app.get('/', (req, res) => {
  const viewsPath = path.join(__dirname, '../views/index.html');
  const publicPath = path.join(__dirname, '../public/index.html');
  
  if (fs.existsSync(viewsPath)) {
    res.sendFile(viewsPath);
  } else {
    res.sendFile(publicPath);
  }
});

// Admin route
app.get('/admin', (req, res) => {
  // Servir la page admin.html depuis views ou admin-db.html depuis public
  const viewsPath = path.join(__dirname, '../views/admin.html');
  const publicPath = path.join(__dirname, '../public/admin-db.html');
  
  if (fs.existsSync(viewsPath)) {
    res.sendFile(viewsPath);
  } else {
    res.sendFile(publicPath);
  }
});

// Admin-db route
app.get('/admin-db', (req, res) => {
  const viewsPath = path.join(__dirname, '../views/admin-db.html');
  const publicPath = path.join(__dirname, '../public/admin-db.html');
  
  if (fs.existsSync(viewsPath)) {
    res.sendFile(viewsPath);
  } else {
    res.sendFile(publicPath);
  }
});

// User route
app.get('/users', (req, res) => {
  const viewsPath = path.join(__dirname, '../views/users.html');
  const publicPath = path.join(__dirname, '../public/users.html');
  
  if (fs.existsSync(viewsPath)) {
    res.sendFile(viewsPath);
  } else {
    res.sendFile(publicPath);
  }
});

// Handle all other routes to serve HTML files
app.get('/:page', (req, res, next) => {
  const page = req.params.page;
  if (page.endsWith('.html')) {
    const viewsPath = path.join(__dirname, `../views/${page}`);
    const publicPath = path.join(__dirname, `../public/${page}`);
    
    if (fs.existsSync(viewsPath)) {
      return res.sendFile(viewsPath);
    } else if (fs.existsSync(publicPath)) {
      return res.sendFile(publicPath);
    }
  }
  next();
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Une erreur est survenue',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Serveur démarré sur le port ${PORT}`);
  console.log(`Interface utilisateur disponible sur http://localhost:${PORT}`);
  console.log(`Interface accessible depuis d'autres appareils sur http://VOTRE_IP_LOCALE:${PORT}`);
  console.log(`Interface d'administration disponible sur http://localhost:${PORT}/admin`);
}); 