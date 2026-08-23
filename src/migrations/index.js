const { migrate: addEventFields } = require('./add_event_fields');
const { migrate: addUserAdminFields } = require('./add_user_admin_fields');
const { migrate: updateDistanceToReal } = require('./update_distance_to_real');
const addOrganizerField = require('./add_organizer_field');
const { migrate: addSejourTable } = require('./add_sejour_table');
const { migrate: addActiviteTable } = require('./add_activite_table');
const { migrate: addEventAnimateur } = require('./add_event_animateur');
const { migrate: addEventPublication } = require('./add_event_publication');
const { migrate: remapRandoParticipants } = require('./remap_rando_participants');
const { migrate: addSejourPublication } = require('./add_sejour_publication');
const { migrate: dropActivite } = require('./drop_activite');

async function runMigrations() {
  try {
    console.log('Exécution des migrations...');
    await addEventFields();
    await addUserAdminFields();
    await updateDistanceToReal();
    await addSejourTable(); 
    await addActiviteTable();
    await addOrganizerField();
    await addEventAnimateur();
    await addEventPublication();
    await remapRandoParticipants();
    await addSejourPublication();
    await dropActivite();

    console.log('Toutes les migrations ont été exécutées avec succès.');
  } catch (error) {
    console.error('Erreur lors de l\'exécution des migrations:', error);
    process.exit(1);
  }
}

// Si ce fichier est exécuté directement
if (require.main === module) {
  runMigrations().then(() => {
    process.exit(0);
  });
}

module.exports = { runMigrations }; 