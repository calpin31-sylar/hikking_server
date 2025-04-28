/**
 * Middleware pour valider et assainir les paramètres d'URL
 * Ceci protège contre les attaques d'injection via les paramètres d'URL
 */

const validator = require('validator');

/**
 * Liste des paramètres autorisés et leurs règles de validation
 * Exemple: { id: { type: 'number' }, search: { type: 'string', maxLength: 50 } }
 */
const allowedParams = {
  // Paramètres communs
  page: { type: 'number' },
  limit: { type: 'number' },
  sort: { type: 'string', allowedValues: ['asc', 'desc'] },
  
  // Paramètres spécifiques
  id: { type: 'mongoId' },
  userId: { type: 'mongoId' },
  eventId: { type: 'mongoId' },
  sejourId: { type: 'mongoId' },
  activiteId: { type: 'mongoId' },
  
  // Paramètres de recherche et filtrage
  search: { type: 'string', maxLength: 100 },
  status: { type: 'string', allowedValues: ['active', 'cancelled', 'completed', 'pending'] },
  date: { type: 'date' },
  type: { type: 'string' }
};

/**
 * Vérifie si un paramètre est valide selon ses règles définies
 * @param {string} param - Le nom du paramètre
 * @param {string} value - La valeur du paramètre
 * @param {object} rules - Les règles de validation pour ce paramètre
 * @returns {boolean} - True si le paramètre est valide, false sinon
 */
const isValidParam = (param, value, rules) => {
  if (!rules) return false; // Paramètre non autorisé

  switch (rules.type) {
    case 'number':
      return validator.isInt(String(value));
    
    case 'string':
      if (value.length > (rules.maxLength || 255)) return false;
      if (rules.allowedValues && !rules.allowedValues.includes(value)) return false;
      return true;
    
    case 'date':
      return validator.isISO8601(String(value));
    
    case 'mongoId':
      return validator.isMongoId(String(value));
    
    default:
      return false;
  }
};

/**
 * Assainit une valeur de paramètre selon son type
 * @param {string} value - La valeur du paramètre
 * @param {object} rules - Les règles pour ce paramètre
 * @returns {string|number} - La valeur assainie
 */
const sanitizeValue = (value, rules) => {
  switch (rules.type) {
    case 'number':
      return parseInt(value, 10);
    
    case 'string':
      return validator.escape(String(value));
    
    case 'date':
      return value; // Déjà validé comme une date ISO
    
    case 'mongoId':
      return validator.escape(String(value));
    
    default:
      return validator.escape(String(value));
  }
};

/**
 * Middleware pour valider les paramètres de requête
 */
const validateQueryParams = (req, res, next) => {
  const sanitizedQuery = {};
  const invalidParams = [];

  // Vérifier chaque paramètre de requête
  Object.keys(req.query).forEach(param => {
    const value = req.query[param];
    const rules = allowedParams[param];

    if (rules && isValidParam(param, value, rules)) {
      sanitizedQuery[param] = sanitizeValue(value, rules);
    } else {
      invalidParams.push(param);
    }
  });

  // Si des paramètres invalides sont détectés, on les supprime et on continue
  if (invalidParams.length > 0) {
    console.warn(`Paramètres invalides détectés et supprimés: ${invalidParams.join(', ')}`);
  }

  // Remplacer les paramètres de requête par ceux qui ont été validés et assainis
  req.query = sanitizedQuery;
  next();
};

/**
 * Middleware pour valider les paramètres d'URL (route params)
 */
const validateRouteParams = (req, res, next) => {
  const sanitizedParams = {};
  const invalidParams = [];

  // Vérifier chaque paramètre de route
  Object.keys(req.params).forEach(param => {
    const value = req.params[param];
    
    // Vérifier si le paramètre est autorisé ou s'il s'agit d'un ID standard
    const paramName = param.endsWith('Id') ? 'id' : param;
    const rules = allowedParams[param] || (param.endsWith('Id') ? allowedParams.id : null);

    if (rules && isValidParam(param, value, rules)) {
      sanitizedParams[param] = sanitizeValue(value, rules);
    } else {
      invalidParams.push(param);
    }
  });

  // Si des paramètres invalides sont détectés, on renvoie une erreur 400
  if (invalidParams.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Paramètres d\'URL invalides',
      errors: invalidParams
    });
  }

  // Remplacer les paramètres de route par ceux qui ont été validés et assainis
  req.params = sanitizedParams;
  next();
};

module.exports = {
  validateQueryParams,
  validateRouteParams
}; 