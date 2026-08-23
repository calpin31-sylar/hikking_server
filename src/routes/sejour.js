const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { adminAuth } = require('../middleware/admin');
const db = require('../db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuration de multer pour le téléchargement de documents
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = path.join(__dirname, '../../uploads/documents');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    // Générer un nom de fichier unique
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'document-' + uniqueSuffix + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Limite à 10MB
  fileFilter: function(req, file, cb) {
    // Accepter PDF, DOC, DOCX, XLS, XLSX
    const filetypes = /pdf|doc|docx|xls|xlsx/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Seuls les fichiers PDF, DOC, DOCX, XLS et XLSX sont autorisés!'));
    }
  }
});

function coerceActif(value) {
  return (value === true || value === 1 || value === '1' || value === 'true') ? 1 : 0;
}

function emptyToNull(value) {
  return value === undefined || value === null || value === '' ? null : value;
}

const SEJOUR_TYPE = 'sejour';

// @route   GET /api/sejours
// @desc    Récupérer tous les séjours
// @access  Public
router.get('/', async (req, res) => {
  try {
    // Paramètres de filtrage optionnels
    const { dateDebut, dateFin, lieu, published } = req.query;
    
    // Construction de la requête SQL avec filtres optionnels
    let sql = 'SELECT * FROM sejour';
    const params = [];
    const whereClauses = [];
    
    if (dateDebut) {
      whereClauses.push('dateDebut >= ?');
      params.push(dateDebut);
    }
    
    if (dateFin) {
      whereClauses.push('dateFin <= ?');
      params.push(dateFin);
    }
    
    if (lieu) {
      whereClauses.push('lieu LIKE ?');
      params.push(`%${lieu}%`);
    }

    if (published === 'true') {
      whereClauses.push("COALESCE(actif, 0) = 1 AND (dateActivation IS NULL OR date(dateActivation) <= date('now'))");
    }
    
    if (whereClauses.length > 0) {
      sql += ' WHERE ' + whereClauses.join(' AND ');
    }
    
    // Ajouter un tri par date de début
    sql += ' ORDER BY dateDebut DESC';
    
    const sejours = await db.getAllWithTimeout(sql, params);
    res.json(sejours);
  } catch (error) {
    console.error('Erreur lors de la récupération des séjours:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   GET /api/sejours/document/:id
// @desc    Télécharger le document d'un séjour
// @access  Public
router.get('/document/:id', async (req, res) => {
  try {
    const sejour = await db.getOneWithTimeout(
      'SELECT document FROM sejour WHERE id = ?',
      [req.params.id]
    );
    
    if (!sejour || !sejour.document) {
      return res.status(404).json({ message: 'Document non trouvé' });
    }
    
    const documentPath = path.join(__dirname, '../../uploads/documents', sejour.document);
    
    if (!fs.existsSync(documentPath)) {
      return res.status(404).json({ message: 'Fichier introuvable' });
    }
    
    res.download(documentPath);
  } catch (error) {
    console.error('Erreur lors du téléchargement du document:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/:id/registration', auth, async (req, res) => {
  try {
    const sejour = await db.getOneWithTimeout('SELECT id FROM sejour WHERE id = ?', [req.params.id]);
    if (!sejour) {
      return res.status(404).json({ message: 'Séjour non trouvé' });
    }
    const userId = req.query.userId || req.user.id;
    const registration = await db.getOneWithTimeout(
      'SELECT * FROM participants WHERE eventId = ? AND userId = ? AND status = ? AND itemType = ?',
      [req.params.id, userId, 'registered', SEJOUR_TYPE]
    );
    if (registration) {
      return res.json({ registered: true, registeredAt: registration.registeredAt });
    }
    res.json({ registered: false });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/:id/inscrits', auth, async (req, res) => {
  try {
    const result = await db.getOneWithTimeout(
      'SELECT COUNT(*) as count FROM participants WHERE eventId = ? AND status = ? AND itemType = ?',
      [req.params.id, 'registered', SEJOUR_TYPE]
    );
    res.json({ inscrits: result ? result.count : 0 });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/:id/organisateurs', auth, async (req, res) => {
  try {
    const result = await db.getOneWithTimeout(
      `SELECT COUNT(*) as count FROM participants p
       JOIN users u ON p.userId = u.id
       WHERE p.eventId = ? AND u.organizer = 1 AND p.status = 'registered' AND p.itemType = ?`,
      [req.params.id, SEJOUR_TYPE]
    );
    res.json({ organisateurs: result ? result.count : 0 });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/:id/register', auth, async (req, res) => {
  try {
    const sejour = await db.getOneWithTimeout('SELECT id FROM sejour WHERE id = ?', [req.params.id]);
    if (!sejour) {
      return res.status(404).json({ message: 'Séjour non trouvé' });
    }
    const userId = req.body.userId || req.user.id;
    const existing = await db.getOneWithTimeout(
      'SELECT * FROM participants WHERE eventId = ? AND userId = ? AND itemType = ?',
      [req.params.id, userId, SEJOUR_TYPE]
    );
    if (existing && existing.status === 'registered') {
      return res.status(400).json({ message: 'Vous êtes déjà inscrit à ce séjour' });
    }
    if (existing) {
      await db.runWithTimeout(
        'UPDATE participants SET status = ? WHERE eventId = ? AND userId = ? AND itemType = ?',
        ['registered', req.params.id, userId, SEJOUR_TYPE]
      );
    } else {
      await db.runWithTimeout(
        'INSERT INTO participants (eventId, userId, status, itemType, registeredAt) VALUES (?, ?, ?, ?, datetime(\'now\'))',
        [req.params.id, userId, 'registered', SEJOUR_TYPE]
      );
    }
    res.json({ success: true, message: 'Inscription réussie', registered: true });
  } catch (error) {
    console.error('Error registering for sejour:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/:id/participants', auth, async (req, res) => {
  try {
    const sejour = await db.getOneWithTimeout('SELECT id FROM sejour WHERE id = ?', [req.params.id]);
    if (!sejour) {
      return res.status(404).json({ message: 'Séjour non trouvé' });
    }
    const participants = await db.getAllWithTimeout(
      `SELECT u.id, u.firstName, u.lastName, u.email, u.profilePicture, p.status, p.registeredAt
       FROM participants p
       JOIN users u ON p.userId = u.id
       WHERE p.eventId = ? AND p.itemType = ?
       ORDER BY p.registeredAt ASC`,
      [req.params.id, SEJOUR_TYPE]
    );
    res.json(participants);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/:id/unregister', auth, async (req, res) => {
  try {
    const sejour = await db.getOneWithTimeout('SELECT id FROM sejour WHERE id = ?', [req.params.id]);
    if (!sejour) {
      return res.status(404).json({ message: 'Séjour non trouvé' });
    }
    const userId = req.body.userId || req.user.id;
    const existing = await db.getOneWithTimeout(
      'SELECT * FROM participants WHERE eventId = ? AND userId = ? AND itemType = ?',
      [req.params.id, userId, SEJOUR_TYPE]
    );
    if (!existing) {
      return res.status(404).json({ message: 'Participation non trouvée' });
    }
    await db.runWithTimeout(
      'DELETE FROM participants WHERE eventId = ? AND userId = ? AND itemType = ?',
      [req.params.id, userId, SEJOUR_TYPE]
    );
    res.json({ message: 'Désinscription réussie', registered: false });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   GET /api/sejours/:id
// @desc    Récupérer un séjour spécifique
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const sejour = await db.getOneWithTimeout(
      'SELECT * FROM sejour WHERE id = ?',
      [req.params.id]
    );
    
    if (!sejour) {
      return res.status(404).json({ message: 'Séjour non trouvé' });
    }
    
    res.json(sejour);
  } catch (error) {
    console.error('Erreur lors de la récupération du séjour:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   POST /api/sejours
// @desc    Créer un nouveau séjour
// @access  Private (Admin only)
router.post('/', [auth, adminAuth, upload.single('document')], async (req, res) => {
  try {
    const { titre, lieu, nbjour, dateDebut, dateFin, commentaire, actif, dateActivation } = req.body;
    
    // Validation des données
    if (!titre) {
      return res.status(400).json({ message: 'Le titre du séjour est requis' });
    }

    const actifValue = coerceActif(actif);
    const dateActivationValue = emptyToNull(dateActivation);
    
    let documentPath = null;
    if (req.file) {
      documentPath = req.file.filename;
    }
    
    const result = await db.runWithTimeout(
      `INSERT INTO sejour (titre, lieu, nbjour, dateDebut, dateFin, commentaire, document, createdBy, updatedAt, actif, dateActivation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?)`,
      [titre, lieu, nbjour, dateDebut, dateFin, commentaire, documentPath, req.user.id, actifValue, dateActivationValue]
    );
    
    res.status(201).json({
      id: result.lastID,
      titre,
      lieu,
      nbjour,
      dateDebut,
      dateFin,
      commentaire,
      document: documentPath,
      createdBy: req.user.id,
      actif: actifValue,
      dateActivation: dateActivationValue
    });
  } catch (error) {
    console.error('Erreur lors de la création du séjour:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   PUT /api/sejours/:id
// @desc    Mettre à jour un séjour
// @access  Private (Admin only)
router.put('/:id', [auth, adminAuth, upload.single('document')], async (req, res) => {
  try {
    const { titre, lieu, nbjour, dateDebut, dateFin, commentaire, actif, dateActivation } = req.body;
    const sejourId = req.params.id;
    const actifValue = coerceActif(actif);
    const dateActivationValue = emptyToNull(dateActivation);
    
    // Vérifier si le séjour existe
    const existingSejourId = await db.getOneWithTimeout(
      'SELECT id, document FROM sejour WHERE id = ?',
      [sejourId]
    );
    
    if (!existingSejourId) {
      return res.status(404).json({ message: 'Séjour non trouvé' });
    }
    
    // Gérer le document s'il y en a un nouveau
    let documentPath = existingSejourId.document;
    if (req.file) {
      documentPath = req.file.filename;
      
      // Supprimer l'ancien document si existant
      if (existingSejourId.document) {
        const oldDocumentPath = path.join(__dirname, '../../uploads/documents', existingSejourId.document);
        if (fs.existsSync(oldDocumentPath)) {
          fs.unlinkSync(oldDocumentPath);
        }
      }
    }
    
    await db.runWithTimeout(
      `UPDATE sejour 
       SET titre = ?, lieu = ?, nbjour = ?, dateDebut = ?, dateFin = ?, 
           commentaire = ?, document = ?, updatedAt = datetime('now'),
           actif = ?, dateActivation = ?
       WHERE id = ?`,
      [titre, lieu, nbjour, dateDebut, dateFin, commentaire, documentPath, actifValue, dateActivationValue, sejourId]
    );
    
    res.json({
      id: parseInt(sejourId),
      titre,
      lieu,
      nbjour,
      dateDebut,
      dateFin,
      commentaire,
      document: documentPath,
      actif: actifValue,
      dateActivation: dateActivationValue
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du séjour:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   DELETE /api/sejours/:id
// @desc    Supprimer un séjour
// @access  Private (Admin only)
router.delete('/:id', [auth, adminAuth], async (req, res) => {
  try {
    const sejourId = req.params.id;
    
    // Récupérer les informations du séjour pour supprimer le document
    const sejour = await db.getOneWithTimeout(
      'SELECT document FROM sejour WHERE id = ?',
      [sejourId]
    );
    
    if (!sejour) {
      return res.status(404).json({ message: 'Séjour non trouvé' });
    }
    
    // Supprimer le document associé s'il existe
    if (sejour.document) {
      const documentPath = path.join(__dirname, '../../uploads/documents', sejour.document);
      if (fs.existsSync(documentPath)) {
        fs.unlinkSync(documentPath);
      }
    }
    
    // Supprimer le séjour
    await db.runWithTimeout(
      'DELETE FROM sejour WHERE id = ?',
      [sejourId]
    );
    
    res.json({ message: 'Séjour supprimé avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression du séjour:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router; 