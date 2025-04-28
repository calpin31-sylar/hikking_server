/**
 * Script de validation d'URLs
 * Analyse le site pour détecter les vulnérabilités liées aux URLs
 * et aux paramètres arbitraires
 */

const fs = require('fs');
const path = require('path');
const validator = require('validator');
const http = require('http');
const https = require('https');
const dotenv = require('dotenv');

// Charger les variables d'environnement
dotenv.config();

// Configuration
const PORT = process.env.PORT || 18000;
const HOST = process.env.HOST || 'localhost';
const BASE_URL = `http://${HOST}:${PORT}`;
const ROUTES_TO_TEST = [
  '/',
  '/admin',
  '/api/users',
  '/api/events',
  '/api/auth/login',
  '/api/sejours',
  '/api/activites'
];

// Liste des tests de paramètres malveillants à essayer
const MALICIOUS_PARAMS = [
  '"><script>alert("XSS")</script>',
  "';DROP TABLE users;--",
  '../../../etc/passwd',
  '<iframe src="javascript:alert(`xss`)">',
  '${process.env.SECRET_KEY}',
  '/?reset=true',
  '//evil.com/hack.js',
  '/?json={"malicious":"data"}',
  '/?redirect=https://attacker.com',
  '/?file=../../../../etc/passwd',
];

// Couleurs pour la console
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

// Fonction d'attente asynchrone
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Lance une requête HTTP et vérifie la réponse
 * @param {string} url - L'URL à tester
 * @param {string} description - Description du test
 * @returns {Promise<object>} - Résultat du test
 */
const testUrl = async (url, description) => {
  return new Promise((resolve) => {
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    
    console.log(`${colors.blue}Test: ${description}${colors.reset}`);
    console.log(`${colors.cyan}URL: ${url}${colors.reset}`);
    
    const req = client.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const result = {
          url,
          description,
          statusCode: res.statusCode,
          headers: res.headers,
          isRedirect: res.statusCode >= 300 && res.statusCode < 400,
          redirectLocation: res.headers.location,
          isSecure: true
        };
        
        // Vérifier les réponses suspectes
        if (data.includes('<script>') || data.includes('alert(') || data.includes('onerror=')) {
          result.isSecure = false;
          result.issue = 'Contenu potentiellement dangereux détecté dans la réponse';
        }
        
        // Vérifier les redirections non sécurisées
        if (result.isRedirect && result.redirectLocation && 
            !result.redirectLocation.startsWith('/') && 
            !result.redirectLocation.startsWith(BASE_URL)) {
          result.isSecure = false;
          result.issue = 'Redirection vers un domaine externe non autorisé';
        }
        
        if (result.isSecure) {
          console.log(`${colors.green}✓ Test réussi (${res.statusCode})${colors.reset}`);
        } else {
          console.log(`${colors.red}✗ Problème détecté: ${result.issue}${colors.reset}`);
        }
        
        resolve(result);
      });
    });
    
    req.on('error', (error) => {
      console.log(`${colors.red}✗ Erreur: ${error.message}${colors.reset}`);
      resolve({
        url,
        description,
        error: error.message,
        isSecure: false
      });
    });
    
    // Timeout après 5 secondes
    req.setTimeout(5000, () => {
      req.abort();
      console.log(`${colors.yellow}⚠ Timeout pour: ${url}${colors.reset}`);
      resolve({
        url,
        description,
        error: 'Timeout',
        isSecure: false
      });
    });
  });
};

/**
 * Fonction principale pour exécuter les tests d'URL
 */
const runUrlTests = async () => {
  console.log(`
${colors.magenta}==============================================
Validation de sécurité des URLs et paramètres
==============================================
${colors.reset}
Début des tests sur ${BASE_URL}
  `);
  
  const results = [];
  
  // Tester les routes de base sans paramètres
  for (const route of ROUTES_TO_TEST) {
    const url = BASE_URL + route;
    const result = await testUrl(url, `Route de base: ${route}`);
    results.push(result);
    await sleep(500); // attendre un peu entre les requêtes
  }
  
  // Tester avec des paramètres malveillants
  for (const route of ROUTES_TO_TEST) {
    for (const param of MALICIOUS_PARAMS) {
      // Créer une URL avec un paramètre malveillant
      const paramName = 'test' + Math.floor(Math.random() * 1000);
      const url = `${BASE_URL}${route}?${paramName}=${encodeURIComponent(param)}`;
      const result = await testUrl(url, `Test de paramètre malveillant: ${param}`);
      results.push(result);
      await sleep(500);
    }
  }
  
  // Tester les URL canoniques
  for (const route of ROUTES_TO_TEST) {
    // URL avec des barres obliques multiples
    const url = BASE_URL + route.replace(/\//g, '////');
    const result = await testUrl(url, `Test de canonisation d'URL: barres obliques multiples`);
    results.push(result);
    await sleep(500);
  }
  
  // Tester les erreurs 404
  const nonExistentRoutes = [
    '/this-page-does-not-exist',
    '/api/invalid-endpoint',
    '/admin/hack',
    '/.git/config'
  ];
  
  for (const route of nonExistentRoutes) {
    const url = BASE_URL + route;
    const result = await testUrl(url, `Test de page non existante (404): ${route}`);
    results.push(result);
    await sleep(500);
  }
  
  // Afficher le résumé des résultats
  const secureCount = results.filter(r => r.isSecure).length;
  const insecureCount = results.length - secureCount;
  
  console.log(`
${colors.magenta}==============================================
Résumé des tests
==============================================
${colors.reset}
Tests effectués: ${results.length}
✓ Tests réussis: ${secureCount}
${insecureCount > 0 ? `${colors.red}✗ Problèmes détectés: ${insecureCount}${colors.reset}` : `${colors.green}✓ Aucun problème détecté${colors.reset}`}
  `);
  
  // Afficher les détails des problèmes
  if (insecureCount > 0) {
    console.log(`${colors.red}Détails des problèmes:${colors.reset}`);
    results.filter(r => !r.isSecure).forEach((result, index) => {
      console.log(`
${colors.yellow}Problème #${index + 1}:${colors.reset}
URL: ${result.url}
Description: ${result.description}
Issue: ${result.issue || result.error || 'Non spécifié'}
      `);
    });
  }
  
  // Écrire les résultats dans un fichier
  const timestamp = new Date().toISOString().replace(/:/g, '-');
  const reportDir = path.join(__dirname, '../../reports');
  
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir);
  }
  
  const reportPath = path.join(reportDir, `url-validation-${timestamp}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  
  console.log(`Rapport complet sauvegardé dans: ${reportPath}`);
};

// Exécuter les tests
runUrlTests().catch(error => {
  console.error(`${colors.red}Erreur lors de l'exécution des tests:${colors.reset}`, error);
  process.exit(1);
}); 