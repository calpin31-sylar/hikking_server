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
    let query = 'SELECT * FROM activite WHERE 1=1';
    const params = [];

    // Filtrage par actif
    if (req.query.actif !== undefined) {
      const actifValue = req.query.actif === 'true' ? 1 : 0;
      query += ' AND actif = ?';
      params.push(actifValue);
    }

    // Filtrage par type
    if (req.query.type) {
      query += ' AND type = ?';
      params.push(req.query.type);
    }

    // Filtrage par date d'activation
    if (req.query.dateFrom) {
      query += ' AND date_activation >= ?';
      params.push(req.query.dateFrom);
    }

    if (req.query.dateTo) {
      query += ' AND date_activation <= ?';
      params.push(req.query.dateTo);
    }

    // Ajout de l'ordre
    query += ' ORDER BY date_activation DESC, createdAt DESC';

    const activites = await db.getAllWithTimeout(query, params);
    res.json(activites);
  } catch (error) {
    console.error('Error fetching activites:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des activités' });
  }
});

// @route   GET /api/activites/:id
// @desc    Récupérer une activité spécifique
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const activite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [req.params.id]);
    
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }
    
    res.json(activite);
  } catch (error) {
    console.error('Error fetching activite by id:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération de l\'activité' });
  }
});

// @route   GET /api/activites/type/:type
// @desc    Récupérer les activités par type
// @access  Public
router.get('/type/:type', async (req, res) => {
  try {
    const activites = await db.all('SELECT * FROM activite WHERE type = ? ORDER BY date_activation DESC, createdAt DESC', [req.params.type]);
    res.json(activites);
  } catch (error) {
    console.error('Error fetching activites by type:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des activités par type' });
  }
});

// @route   GET /api/activites/reference/:type/:id
// @desc    Récupérer les activités par type et référence
// @access  Public
router.get('/reference/:type/:id', async (req, res) => {
  try {
    const activites = await db.all(
      'SELECT * FROM activite WHERE type = ? AND id_reference = ? ORDER BY date_activation DESC, createdAt DESC', 
      [req.params.type, req.params.id]
    );
    res.json(activites);
  } catch (error) {
    console.error('Error fetching activites by reference:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des activités par référence' });
  }
});

// @route   POST /api/activites
// @desc    Créer une nouvelle activité
// @access  Private (Admin only)
router.post('/', [auth, adminAuth], async (req, res) => {
  try {
    const { titre, type, date_activation, commentaire, id_reference, actif } = req.body;

    // Validation des données
    if (!titre || !type) {
      return res.status(400).json({ message: 'Le titre et le type sont requis' });
    }

    // Valider que le type est un des types autorisés
    const validTypes = ['Randonnée', 'Séjour', 'Repas', 'Autre'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ message: 'Type d\'activité invalide. Types autorisés : Randonnée, Séjour, Atelier, Repas, Transport, Autre' });
    }

    // Insérer l'activité dans la base de données
    const result = await db.run(
      `INSERT INTO activite (titre, type, date_activation, commentaire, id_reference, actif, createdAt, createdBy) 
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?)`,
      [
        titre, 
        type, 
        date_activation || null, 
        commentaire || '', 
        id_reference || null, 
        actif === false ? 0 : 1, 
        req.user.id
      ]
    );

    // Récupérer l'activité créée pour la renvoyer dans la réponse
    const activite = await db.get('SELECT * FROM activite WHERE id = ?', [result.lastID]);
    
    res.status(201).json(activite);
  } catch (error) {
    console.error('Error creating activite:', error);
    res.status(500).json({ message: 'Erreur lors de la création de l\'activité' });
  }
});

// @route   PUT /api/activites/:id
// @desc    Mettre à jour une activité
// @access  Private (Admin only)
router.put('/:id', [auth, adminAuth], async (req, res) => {
  try {
    const { titre, type, date_activation, commentaire, id_reference, actif } = req.body;
    const { id } = req.params;

    // Vérifier que l'activité existe
    const existingActivite = await db.get('SELECT * FROM activite WHERE id = ?', [id]);
    if (!existingActivite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }

    // Validation des données
    if (!titre || !type) {
      return res.status(400).json({ message: 'Le titre et le type sont requis' });
    }

    // Valider que le type est un des types autorisés
    const validTypes = ['Randonnée', 'Séjour', 'Repas', 'Autre'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ message: 'Type d\'activité invalide. Types autorisés : Randonnée, Séjour, Repas, Autre' });
    }
   //TODO: Faire un table repas pour faire le choix du menu.
    // Mettre à jour l'activité
    await db.run(
      `UPDATE activite 
       SET titre = ?, type = ?, date_activation = ?, commentaire = ?, id_reference = ?, actif = ?, updatedAt = datetime('now')
       WHERE id = ?`,
      [
        titre, 
        type, 
        date_activation || null, 
        commentaire || '', 
        id_reference || null, 
        actif === false ? 0 : 1, 
        id
      ]
    );

    // Récupérer l'activité mise à jour
    const updatedActivite = await db.get('SELECT * FROM activite WHERE id = ?', [id]);
    
    res.json(updatedActivite);
  } catch (error) {
    console.error('Error updating activite:', error);
    res.status(500).json({ message: 'Erreur lors de la mise à jour de l\'activité' });
  }
});

// @route   PATCH /api/activites/:id/toggle
// @desc    Basculer l'état actif d'une activité
// @access  Private (Admin only)
router.patch('/:id/toggle', [auth, adminAuth], async (req, res) => {
  try {
    const { id } = req.params;

    // Vérifier que l'activité existe
    const existingActivite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [id]);
    if (!existingActivite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }

    // Inverser le statut actif
    const newActif = existingActivite.actif === 0 ? 1 : 0;
    
    // Mettre à jour l'activité
    await db.run(
      'UPDATE activite SET actif = ?, updatedAt = datetime(\'now\') WHERE id = ?',
      [newActif, id]
    );

    // Récupérer l'activité mise à jour
    const updatedActivite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [id]);
    
    res.json({ 
      message: newActif === 1 ? 'Activité activée' : 'Activité désactivée',
      activite: updatedActivite
    });
  } catch (error) {
    console.error('Error toggling activite:', error);
    res.status(500).json({ message: 'Erreur lors de la modification du statut de l\'activité' });
  }
});

// @route   DELETE /api/activites/:id
// @desc    Supprimer une activité
// @access  Private (Admin only)
router.delete('/:id', [auth, adminAuth], async (req, res) => {
  try {
    const { id } = req.params;

    // Vérifier que l'activité existe
    const existingActivite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [id]);
    if (!existingActivite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }

    // Supprimer les inscriptions à cette activité
    await db.run('DELETE FROM participants WHERE eventId = ?', [id]);
    
    // Supprimer l'activité
    await db.run('DELETE FROM activite WHERE id = ?', [id]);
    
    res.json({ message: 'Activité supprimée avec succès' });
  } catch (error) {
    console.error('Error deleting activite:', error);
    res.status(500).json({ message: 'Erreur lors de la suppression de l\'activité' });
  }
});

// POST s'inscrire à une activité
// POST /api/activites/:id/register
// Requiert une authentification utilisateur
router.post('/:id/register', auth, async (req, res) => {
  try {
    const { id } = req.params;
    let userId = req.user.id;
    if (req.body.userId) {
      userId = req.body.userId;
    }
    console.log('Debut enregistrement de l\'utilisateur: ' + userId + ' pour l\'activité: ' + id);

    // Vérifier que l'activité existe et est active
    const activite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ? AND actif = 1', [id]);
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée ou inactive' });
    }
    
    // Vérifier si l'utilisateur est déjà inscrit
    const existingRegistration = await db.getOneWithTimeout(
      'SELECT * FROM participants WHERE eventId = ? AND userId = ?',
      [id, userId]
    );
    
    if (existingRegistration) {
      if (existingRegistration.status === 'registered') {
        return res.status(400).json({ message: 'Vous êtes déjà inscrit à cette activité: activite id:' + id + ' userid: ' + userId });
      } else {
        const update_sql = 'UPDATE participants SET status = ? WHERE eventId = ? AND userId = ?';
        const params = ['registered', id, userId];
        db.run(update_sql, params, function(err) {
          if (err) {
            console.error('Error registering to activite:', err);
            return res.status(500).json({ message: 'Erreur lors de l\'inscription à l\'activité' });
          } else {
            res.status(201).json({ message: 'Inscription réussie', registered: true });
          }
        });
      }
    } else {
      const insert_sql = 'INSERT INTO participants (eventId, userId, status, registeredAt) VALUES (?, ?, ?, datetime(\'now\'))';
      const params = [id, userId, 'registered'];
      db.run(insert_sql, params, function(err) {
        if (err) {
          console.error('Error registering to activite:', err);
          return res.status(500).json({ message: 'Erreur lors de l\'inscription à l\'activité' });
        } else {
          return res.status(201).json({ message: 'Inscription réussie' });
        }
      });
    }

       
  } catch (error) {
    console.error('Error registering to activite:', error);
    res.status(500).json({ message: 'Erreur lors de l\'inscription à l\'activité' });
  }
});

// POST se désinscrire d'une activité
// POST /api/activites/:id/unregister
// Requiert une authentification utilisateur
router.post('/:id/unregister', auth, async (req, res) => {
  try {
    const { id } = req.params;
    let userId = req.user.id;
    if (req.body.userId) {
      userId = req.body.userId;
    }

    // Vérifier que l'inscription existe
    const existingRegistration = await db.getOneWithTimeout(
      'SELECT * FROM participants WHERE eventId = ? AND userId = ?',
      [id, userId]
    );

    if (!existingRegistration) {
      return res.status(404).json({ message: 'Vous n\'êtes pas inscrit à cette activité' });
    }

    // Supprimer la participation
    await db.run('DELETE FROM participants WHERE eventId = ? AND userId = ?', [id, userId]);
    
    res.json({ message: 'Désinscription réussie', registered: false });
  } catch (error) {
    console.error('Error unregistering from activite:', error);
    res.status(500).json({ message: 'Erreur lors de la désinscription de l\'activité' });
  }
});

// GET vérifier si l'utilisateur est inscrit à une activité
// GET /api/activites/:id/registration
// Requiert une authentification utilisateur
router.get('/:id/registration', auth, async (req, res) => {
  try {
    const { id } = req.params;
    let userId = req.user.id;
    if (req.query.userId) {
      userId = req.query.userId;
    }

    // Vérifier si l'activité existe
    const activite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [id]);
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }

    // Vérifier si l'utilisateur est inscrit
    const registration = await db.getOneWithTimeout(
      'SELECT * FROM participants WHERE eventId = ? AND userId = ? AND status = ?',
      [id, userId, 'registered']
    );
    console.log('registration: ' + registration + ' userId: ' + userId + ' id: ' + id);
    if (registration) {
      res.json({ registered: true, registeredAt: registration.registeredAt });
    } else {
      res.json({ registered: false });
    }
  } catch (error) {
    console.error('Error checking registration status:', error);
    res.status(500).json({ message: 'Erreur lors de la vérification de l\'inscription' });
  }
});

// GET obtenir les participants à une activité
// GET /api/activites/:id/participants
// Requiert une authentification admin
router.get('/:id/participants', auth, async (req, res) => {
  try {
    const { id } = req.params;

    // Vérifier que l'activité existe
    const activite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [id]);
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    }

    // Récupérer les participants
    const participants = await db.getAllWithTimeout(
      `SELECT u.id, u.firstName, u.lastName, u.email, u.profilePicture, 
              p.registeredAt,a.titre,p.status
       FROM  participants p
       JOIN users u ON p.userId = u.id
       JOIN activite a ON p.eventId = a.id
       WHERE p.eventId = ?
       ORDER BY p.registeredAt DESC`,
      [id]
    );

    res.json(participants);
  } catch (error) {
    console.error('Error fetching participants:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des participants' });
  }
});

// GET obtenir le nombre d'inscrits à une activité
// GET /api/activites/:id/inscrits
// Requiert une authentification admin
// Returns the number of registered participants for an event
router.get('/:id/inscrits', auth, async (req, res) => {
  try {
    const { id } = req.params;  

    // Vérifier que l'activité existe
    const activite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [id]);
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    } 

    // Récupérer le nombre d'inscrits avec une requête COUNT
    const result = await db.getOneWithTimeout(
      'SELECT COUNT(*) as count FROM participants WHERE eventId = ? AND status = ?',
      [id, 'registered']
    );
    
    res.json({ inscrits: result.count });
  } catch (error) {
    console.error('Error fetching participants:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des participants' });
  }
});

// GET obtenir le nombre d'organisateurs à une activité
// GET /api/activites/:id/organisateurs
// Requiert une authentification admin
router.get('/:id/organisateurs', auth, async (req, res) => {
  try {
    const { id } = req.params;  

    // Vérifier que l'activité existe
    const activite = await db.getOneWithTimeout('SELECT * FROM activite WHERE id = ?', [id]);
    if (!activite) {
      return res.status(404).json({ message: 'Activité non trouvée' });
    } 

    // Récupérer le nombre d'organisateurs
    const organisateurs = await db.getOneWithTimeout('SELECT COUNT(*) as count FROM participants p JOIN users u ON p.userId = u.id WHERE p.eventId = ? AND u.organizer = 1', [id]);
    console.log('organisateurs: ' + organisateurs.count);
    res.json({ organisateurs: organisateurs.count });
  } catch (error) {
    console.error('Error fetching participants:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des participants' }); 
  }
});

module.exports = router; 