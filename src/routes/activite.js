const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { adminAuth } = require('../middleware/admin');
const db = require('../db');

// @route   GET /api/activites
// @desc    Récupérer toutes les activités
// @access  Public
router.get('/', async (req, res) => {
  try {
    // Paramètres de filtrage optionnels
    const { type, actif, dateDebut, dateFin } = req.query;
    
    // Construction de la requête SQL avec filtres optionnels
    let sql = 'SELECT * FROM activite';
    const params = [];
    const whereClauses = [];
    
    if (type) {
      whereClauses.push('type = ?');
      params.push(type);
    }
    
    if (actif !== undefined) {
      whereClauses.push('actif = ?');
      params.push(actif === 'true' || actif === '1' ? 1 : 0);
    }
    
    if (dateDebut) {
      whereClauses.push('date_activation >= ?');
      params.push(dateDebut);
    }
    
    if (dateFin) {
      whereClauses.push('date_activation <= ?');
      params.push(dateFin);
    }
    
    if (whereClauses.length > 0) {
      sql += ' WHERE ' + whereClauses.join(' AND ');
    }
    
    // Ajouter un tri par date d'activation
    sql += ' ORDER BY date_activation DESC';
    
    const activites = await db.getAllWithTimeout(sql, params);
    res.json(activites);
  } catch (error) {
    console.error('Erreur lors de la récupération des activités:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   GET /api/activites/:id
// @desc    Récupérer une activité spécifique
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const activite = await db.getOneWithTimeout(
      'SELECT * FROM activite WHERE id = ?',
      [req.params.id]
    );
    
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }
    
    res.json(activite);
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'activité:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   GET /api/activites/type/:type
// @desc    Récupérer les activités par type
// @access  Public
router.get('/type/:type', async (req, res) => {
  try {
    const activites = await db.getAllWithTimeout(
      'SELECT * FROM activite WHERE type = ? ORDER BY date_activation DESC',
      [req.params.type]
    );
    
    res.json(activites);
  } catch (error) {
    console.error('Erreur lors de la récupération des activités par type:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   GET /api/activites/reference/:type/:id
// @desc    Récupérer les activités par type et référence
// @access  Public
router.get('/reference/:type/:id', async (req, res) => {
  try {
    const activites = await db.getAllWithTimeout(
      'SELECT * FROM activite WHERE type = ? AND id_reference = ? ORDER BY date_activation DESC',
      [req.params.type, req.params.id]
    );
    
    res.json(activites);
  } catch (error) {
    console.error('Erreur lors de la récupération des activités par référence:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   POST /api/activites
// @desc    Créer une nouvelle activité
// @access  Private (Admin only)
router.post('/', [auth, adminAuth], async (req, res) => {
  try {
    const { titre, actif, date_activation, commentaire, type, id_reference } = req.body;
    
    // Validation des données
    if (!titre) {
      return res.status(400).json({ message: 'Le titre de l\'activité est requis' });
    }
    
    const isActif = actif === true || actif === 'true' || actif === 1 || actif === '1';
    
    const result = await db.runWithTimeout(
      `INSERT INTO activite (titre, actif, date_activation, commentaire, type, id_reference, createdBy, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [titre, isActif ? 1 : 0, date_activation, commentaire, type, id_reference, req.user.id]
    );
    
    res.status(201).json({
      id: result.lastID,
      titre,
      actif: isActif,
      date_activation,
      commentaire,
      type,
      id_reference,
      createdBy: req.user.id
    });
  } catch (error) {
    console.error('Erreur lors de la création de l\'activité:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   PUT /api/activites/:id
// @desc    Mettre à jour une activité
// @access  Private (Admin only)
router.put('/:id', [auth, adminAuth], async (req, res) => {
  try {
    const { titre, actif, date_activation, commentaire, type, id_reference } = req.body;
    const activiteId = req.params.id;
    
    // Vérifier si l'activité existe
    const existingActivite = await db.getOneWithTimeout(
      'SELECT id FROM activite WHERE id = ?',
      [activiteId]
    );
    
    if (!existingActivite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }
    
    const isActif = actif === true || actif === 'true' || actif === 1 || actif === '1';
    
    await db.runWithTimeout(
      `UPDATE activite 
       SET titre = ?, actif = ?, date_activation = ?, 
           commentaire = ?, type = ?, id_reference = ?, updatedAt = datetime('now')
       WHERE id = ?`,
      [titre, isActif ? 1 : 0, date_activation, commentaire, type, id_reference, activiteId]
    );
    
    res.json({
      id: parseInt(activiteId),
      titre,
      actif: isActif,
      date_activation,
      commentaire,
      type,
      id_reference
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'activité:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   PATCH /api/activites/:id/toggle
// @desc    Basculer l'état actif d'une activité
// @access  Private (Admin only)
router.patch('/:id/toggle', [auth, adminAuth], async (req, res) => {
  try {
    const activiteId = req.params.id;
    
    // Récupérer l'état actuel
    const activite = await db.getOneWithTimeout(
      'SELECT actif FROM activite WHERE id = ?',
      [activiteId]
    );
    
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }
    
    // Inverser l'état actif
    const newState = activite.actif === 1 ? 0 : 1;
    
    await db.runWithTimeout(
      'UPDATE activite SET actif = ?, updatedAt = datetime(\'now\') WHERE id = ?',
      [newState, activiteId]
    );
    
    res.json({
      id: parseInt(activiteId),
      actif: newState === 1
    });
  } catch (error) {
    console.error('Erreur lors du basculement de l\'état de l\'activité:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// @route   DELETE /api/activites/:id
// @desc    Supprimer une activité
// @access  Private (Admin only)
router.delete('/:id', [auth, adminAuth], async (req, res) => {
  try {
    const activiteId = req.params.id;
    
    // Vérifier si l'activité existe
    const activite = await db.getOneWithTimeout(
      'SELECT id FROM activite WHERE id = ?',
      [activiteId]
    );
    
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }
    
    // Supprimer l'activité
    await db.runWithTimeout(
      'DELETE FROM activite WHERE id = ?',
      [activiteId]
    );
    
    res.json({ message: 'Activité supprimée avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'activité:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router; 