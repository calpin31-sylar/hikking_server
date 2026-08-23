// Admin Controller - Functions for handling events and interactions

class AdminController {   
    constructor() {
        this.model = new AdminModel();
        this.view = new AdminView();
        
        // Initialize event listeners
        this.initEventListeners();
    }
    
    // Initialize event listeners
    initEventListeners() {
        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.model.logout();
        });
        
        // Tab switching
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', async () => {
                // Vérifier les droits de superAdmin pour les onglets réservés
                if ((tab.dataset.tab === 'debug' || tab.dataset.tab === 'backup')) {
                    const isSuperAdmin = await this.model.checkSuperAdmin();
                    if (!isSuperAdmin) {
                        alert('Cet onglet est réservé aux super administrateurs.');
                        return;
                    }
                }
                
                // Switch tabs
                this.view.activateTab(tab.dataset.tab);
                
                // If switching to backup tab, load backups
                if (tab.dataset.tab === 'backup') {
                    this.fetchBackups();
                }
                
                // If switching to users tab, load users
                if (tab.dataset.tab === 'users') {
                    this.fetchData();
                }
                
                // If switching to events tab, load events and initialize year options
                if (tab.dataset.tab === 'events') {
                    this.fetchRandonnees();
                    this.view.initYearOptions();
                }
                
                // If switching to sejours tab, load sejours
                if (tab.dataset.tab === 'sejours') {
                    this.fetchSejours();
                }
                
                // If switching to activites tab, load activites
                if (tab.dataset.tab === 'activites') {
                    this.fetchActivites();
                }
                
                // If switching to participants tab, load activites for the select box
                if (tab.dataset.tab === 'participants') {
                    this.loadActivitiesForSelect();
                }
            });
        });
        
        // Refresh data button
        document.getElementById('refresh-data').addEventListener('click', () => {
            this.fetchData();
        });
        
        // Filter events button
        document.getElementById('apply-filters').addEventListener('click', () => {
            this.fetchRandonnees();
        });
        
        // Back to events button
        document.getElementById('back-to-events').addEventListener('click', () => {
            document.getElementById('event-participants-container').style.display = 'none';
            document.getElementById('events-data').style.display = 'block';
        });
        
        // Load participants button
        document.getElementById('load-participants-btn').addEventListener('click', () => {
            this.loadParticipantsForActivity();
        });
        
        // Add participant button
        document.getElementById('add-participant-btn').addEventListener('click', () => {
            this.showAddParticipantModal();
        });
        
        // Generate PDF button
        document.getElementById('generate-pdf-btn').addEventListener('click', () => {
            this.generateEventPDF();
        });
        
        // Close participant modal button
        document.getElementById('close-participant-modal').addEventListener('click', () => {
            document.getElementById('add-participant-modal').style.display = 'none';
        });
        
        // Add participant form submission
        document.getElementById('add-participant-form').addEventListener('submit', (event) => {
            event.preventDefault();
            this.addParticipant();
        });
        
        // Edit event form submission
        document.getElementById('edit-event-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            const eventId = document.getElementById('edit-event-id').value;
            const isoEditDate = this.parseFrenchDateTime(document.getElementById('edit-event-date').value);
            if (!isoEditDate) {
                document.getElementById('edit-event-message').innerHTML = '<div class="error-message">Date invalide. Format attendu : jj/mm/aaaa hh:mm (24h).</div>';
                return;
            }
            const eventData = {
                name: document.getElementById('edit-event-name').value,
                location: document.getElementById('edit-event-location').value,
                startPoint: document.getElementById('edit-event-startPoint').value,
                date: isoEditDate,
                duration: document.getElementById('edit-event-duration').value,
                difficulty: document.getElementById('edit-event-difficulty').value,
                description: document.getElementById('edit-event-description').value,
                effortIPB: document.getElementById('edit-event-effortIPB').value,
                technicite: document.getElementById('edit-event-technicite').value,
                risques: document.getElementById('edit-event-risques').value,
                altitudeMin: document.getElementById('edit-event-altitudeMin').value,
                altitudeMax: document.getElementById('edit-event-altitudeMax').value,
                denivele: document.getElementById('edit-event-denivele').value,
                distance: document.getElementById('edit-event-distance').value,
                visiorando: document.getElementById('edit-event-visiorando').value
            };

            try {
                await this.model.updateEvent(eventId, eventData);
                document.getElementById('edit-event-message').innerHTML = '<div class="success-message">Randonnée mise à jour avec succès.</div>';
                setTimeout(() => {
                    this.view.activateTab('events');
                    this.fetchRandonnees();
                }, 1500);
            } catch (error) {
                document.getElementById('edit-event-message').innerHTML = `<div class="error-message">Erreur: ${error.message}</div>`;
            }
        });
        
        // Sélecteur Material : calendrier français puis horloge analogique 24h
        const eventDateInput = document.getElementById('event-date');
        attachMaterialDateTimePicker(eventDateInput);
        attachMaterialDateTimePicker(document.getElementById('edit-event-date'));

        // Create event form submission
        document.getElementById('create-event-form').addEventListener('submit', async (event) => {
            event.preventDefault();

            const isoDate = this.parseFrenchDateTime(eventDateInput.value);
            if (!isoDate) {
                document.getElementById('create-event-message').innerHTML = '<div class="error-message">Date invalide. Format attendu : jj/mm/aaaa hh:mm (24h), ex. 25/12/2026 09:30.</div>';
                return;
            }

            const eventData = {
                name: document.getElementById('event-name').value,
                location: document.getElementById('event-location').value,
                startPoint: document.getElementById('event-startPoint').value,
                date: isoDate,
                duration: document.getElementById('event-duration').value,
                difficulty: document.getElementById('event-difficulty').value,
                description: document.getElementById('event-description').value,
                effortIPB: document.getElementById('event-effortIPB').value,
                technicite: document.getElementById('event-technicite').value,
                risques: document.getElementById('event-risques').value,
                altitudeMin: document.getElementById('event-altitudeMin').value,
                altitudeMax: document.getElementById('event-altitudeMax').value,
                denivele: document.getElementById('event-denivele').value,
                distance: document.getElementById('event-distance').value,
                visiorando: document.getElementById('event-visiorando').value
            };

            try {
                await this.model.createEvent(eventData);
                document.getElementById('create-event-message').innerHTML = '<div class="success-message">Randonnée créée avec succès.</div>';
                setTimeout(() => {
                    this.view.activateTab('events');
                    this.fetchRandonnees();
                }, 1500);
            } catch (error) {
                document.getElementById('create-event-message').innerHTML = `<div class="error-message">Erreur: ${error.message}</div>`;
            }
        });
        
        // Debug tab buttons
        document.getElementById('execute-query').addEventListener('click', () => this.executeQuery());
        document.getElementById('test-db-connection').addEventListener('click', () => this.testDbConnection());
        document.getElementById('test-db-integrity').addEventListener('click', () => this.testDbIntegrity());
        document.getElementById('fetch-db-errors').addEventListener('click', () => this.fetchDbErrors());
        
        // Backup tab buttons
        document.getElementById('create-backup').addEventListener('click', () => this.createBackup());
        document.getElementById('refresh-backups').addEventListener('click', () => this.fetchBackups());
        
        // Filter sejours button
        document.getElementById('apply-sejour-filters').addEventListener('click', () => {
            const dateDebut = document.getElementById('filter-sejour-dateDebut').value;
            const dateFin = document.getElementById('filter-sejour-dateFin').value;
            const lieu = document.getElementById('filter-sejour-lieu').value;
            
            this.fetchSejours({ dateDebut, dateFin, lieu });
        });
        
        // Sélecteur de date du filtre activités : affiche jj/mm/aaaa,
        // mais conserve la valeur interne en aaaa-mm-jj attendue par le filtre
        flatpickr(document.getElementById('filter-activite-date'), {
            dateFormat: 'Y-m-d',
            altInput: true,
            altFormat: 'd/m/Y',
            locale: 'fr',
            allowInput: true
        });

        // Filter activites button
        document.getElementById('apply-activite-filters').addEventListener('click', () => {
            const type = document.getElementById('filter-activite-type').value;
            const dateDebut = document.getElementById('filter-activite-date').value;
            const actif = document.getElementById('filter-activite-actif').value;
            
            this.fetchActivites({ type, dateDebut, actif });
        });
        
        // Create activite button
        document.getElementById('create-activite-btn').addEventListener('click', () => {
            this.showActiviteModal();
        });
    }

    // Convertit "jj/mm/aaaa hh:mm" (24h) en "aaaa-mm-jjThh:mm", ou null si invalide
    parseFrenchDateTime(value) {
        const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/);
        if (!match) return null;
        const [, day, month, year, hours, minutes] = match;
        const date = new Date(+year, +month - 1, +day, +hours, +minutes);
        // Rejette les valeurs hors plage (ex. 32/13/2026 ou 25:70)
        if (date.getFullYear() !== +year || date.getMonth() !== +month - 1 || date.getDate() !== +day ||
            date.getHours() !== +hours || date.getMinutes() !== +minutes) {
            return null;
        }
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }
    
    // Initialize event handlers for dynamically created elements
    initDynamicEventHandlers() {
        // View participants buttons
        document.querySelectorAll('.view-participants-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const eventId = btn.getAttribute('data-event-id');
                const eventName = btn.getAttribute('data-event-name');
                this.fetchEventParticipants(eventId, eventName);
            });
        });
        
        // Edit activite buttons
        document.querySelectorAll('.edit-activite-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const activiteId = btn.getAttribute('data-activite-id');
                console.log("Bouton Modifier cliqué pour l'activité:", activiteId);
                try {
                    const activite = await this.model.fetchActiviteForEdit(activiteId);
                    console.log("Activité récupérée:", activite);
                    await this.showActiviteModal(activite);
                } catch (error) {
                    console.error('Erreur lors de la récupération de l\'activité:', error);
                    alert(`Erreur lors de la récupération de l'activité: ${error.message}`);
                }
            });
        });
        
        // Edit event buttons
        document.querySelectorAll('.edit-event-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const eventId = btn.getAttribute('data-event-id');
                this.fetchEventForEdit(eventId);
            });
        });
        
        // Edit sejour buttons
        document.querySelectorAll('.edit-sejour-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const sejourId = btn.getAttribute('data-sejour-id');
                this.fetchSejourForEdit(sejourId);
            });
        });
        
        // Delete sejour buttons
        document.querySelectorAll('.delete-sejour-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const sejourId = btn.getAttribute('data-sejour-id');
                if (confirm('Êtes-vous sûr de vouloir supprimer ce séjour ?')) {
                    this.deleteSejour(sejourId);
                }
            });
        });
        
        // Delete activite buttons
        document.querySelectorAll('.delete-activite-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const activiteId = btn.getAttribute('data-activite-id');
                if (confirm('Êtes-vous sûr de vouloir supprimer cette activité ?')) {
                    this.model.deleteActivite(activiteId);
                }
            });
        });
        
        // Toggle activite buttons
        document.querySelectorAll('.toggle-activite-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const activiteId = btn.getAttribute('data-activite-id');
                this.model.toggleActivite(activiteId);
            });
        });
        
        // Back to events button (dynamically created)
        const backToEventsBtn = document.getElementById('back-to-events-btn');
        if (backToEventsBtn) {
            backToEventsBtn.addEventListener('click', () => {
                document.getElementById('event-participants-container').style.display = 'none';
                document.getElementById('events-data').style.display = 'block';
            });
        }
        
        // Restore backup buttons
        document.querySelectorAll('.restore-btn').forEach(button => {
            button.addEventListener('click', () => {
                const filename = button.getAttribute('data-filename');
                if (confirm(`Êtes-vous sûr de vouloir restaurer la sauvegarde ${filename}? Cette opération remplacera toutes les données actuelles.`)) {
                    this.restoreBackup(filename);
                }
            });
        });
        
        // Edit participant buttons
        document.querySelectorAll('.edit-participant-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const participantId = btn.getAttribute('data-participant-id');
                this.editParticipant(participantId);
            });
        });
        
        // Delete participant buttons
        document.querySelectorAll('.delete-participant-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const userId = btn.getAttribute('data-participant-id');
                const userName = btn.getAttribute('data-name');
                if (confirm(`Êtes-vous sûr de vouloir supprimer ce participant: ${userName} ?`)) {
                    this.deleteParticipant(userId);
                }
            });
        });
    }
    
    // Initialize the admin dashboard
    async init() {
        try {
            // Check admin rights
            const adminRights = await this.model.checkAdminRights();
            
            if (!adminRights) {
                return;
            }
            
            
            // Display tabs based on admin rights
            if (adminRights.superAdmin === 1) {
                document.querySelector('.tab[data-tab="activites"]').style.display = 'block';
                document.querySelector('.tab[data-tab="sejours"]').style.display = 'block';
                document.querySelector('.tab[data-tab="participants"]').style.display = 'block';
                document.querySelector('.tab[data-tab="events"]').style.display = 'block';
                document.querySelector('.tab[data-tab="debug"]').style.display = 'block';
                document.querySelector('.tab[data-tab="backup"]').style.display = 'block';
                document.querySelector('.tab[data-tab="users"]').style.display = 'block';
                document.querySelector('.tab[data-tab="create-event"]').style.display = 'block';
                document.querySelector('.tab[data-tab="user-management"]').style.display = 'block';
            } else if (adminRights.admin === 1) {             
                document.querySelector('.tab[data-tab="activites"]').style.display = 'block';
                document.querySelector('.tab[data-tab="sejours"]').style.display = 'block';
                document.querySelector('.tab[data-tab="participants"]').style.display = 'block';
                document.querySelector('.tab[data-tab="events"]').style.display = 'block';
                document.querySelector('.tab[data-tab="debug"]').style.display = 'none';
                document.querySelector('.tab[data-tab="backup"]').style.display = 'none';
                document.querySelector('.tab[data-tab="users"]').style.display = 'block';
                document.querySelector('.tab[data-tab="create-event"]').style.display = 'block';
                document.querySelector('.tab[data-tab="user-management"]').style.display = 'block';
            } else if (adminRights.organizer === 1) {
                document.querySelector('.tab[data-tab="activites"]').style.display = 'block';
                document.querySelector('.tab[data-tab="sejours"]').style.display = 'block';
                document.querySelector('.tab[data-tab="participants"]').style.display = 'block';
                document.querySelector('.tab[data-tab="events"]').style.display = 'block';
                document.querySelector('.tab[data-tab="debug"]').style.display = 'none';
                document.querySelector('.tab[data-tab="backup"]').style.display = 'none';
                document.querySelector('.tab[data-tab="users"]').style.display = 'none';
                document.querySelector('.tab[data-tab="create-event"]').style.display = 'none';
                document.querySelector('.tab[data-tab="user-management"]').style.display = 'none';
            }
            
            // Load initial data
            this.fetchData();
            
            // Load activities for the select box if participants tab is active
            if (document.querySelector('.tab[data-tab="participants"]').classList.contains('active')) {
                this.loadActivitiesForSelect();
            }
        } catch (error) {
            console.error('Error initializing admin dashboard:', error);
        }
    }
    
    // Load activities for the select box in participants tab
    async loadActivitiesForSelect() {
        try {
            const activites = await this.model.fetchActivites();
            this.view.populateActivitesSelect(activites);
            this.initDynamicEventHandlers();
        } catch (error) {
            console.error('Error loading activities for select:', error);
        }
    }
    
    // Fetch data from the database
    async fetchData() {
        try {
            // Update timestamp
            this.view.updateTimestamp();
            
            // Fetch users
            const users = await this.model.fetchUsers();
            this.view.displayUsers(users);
            
            // Fetch participants
            const participants = await this.model.fetchParticipants();
            this.view.displayParticipants(participants);
            
        } catch (error) {
            console.error('Error fetching data:', error);
            document.querySelectorAll('[id$="-data"]').forEach(el => {
                el.innerHTML = `<div class="error">${error.message}</div>`;
            });
        }
    }
    
    // Fetch events/randonnees with filters
    async fetchRandonnees() {
        try {
            // Update timestamp
            this.view.updateTimestamp();
            
            // Get filter values
            const year = document.getElementById('filter-year').value;
            const month = document.getElementById('filter-month').value;
            
            // Fetch events with filters
            const events = await this.model.fetchEvents({ year, month });
            
            // Display events
            this.view.displayEvents(events);
            
            // Initialize event handlers for dynamically created elements
            this.initDynamicEventHandlers();
            
            return true;
        } catch (error) {
            console.error('Error fetching randonnees:', error);
            this.view.showError('events-data', error.message);
            return false;
        }
    }
    
    // Fetch event participants
    async fetchEventParticipants(eventId, eventName) {
        try {
            const participants = await this.model.fetchEventParticipants(eventId);
            this.view.displayEventParticipants(participants, eventName, eventId);
            
            // Initialize event handlers for dynamically created elements
            this.initDynamicEventHandlers();
        } catch (error) {
            console.error('Error fetching event participants:', error);
            this.view.showError('event-participants-data', error.message);
        }
    }
    
    // Fetch event for editing
    async fetchEventForEdit(eventId) {
        try {
            const event = await this.model.fetchEventForEdit(eventId);
            
            // Fill the form with the event data
            document.getElementById('edit-event-id').value = event.id;
            document.getElementById('edit-event-name').value = event.name || '';
            document.getElementById('edit-event-location').value = event.location || '';
            document.getElementById('edit-event-startPoint').value = event.startPoint || '';
            
            if (event.date) {
                document.getElementById('edit-event-date').value = formatFrenchDateTime(new Date(event.date));
            }
            
            document.getElementById('edit-event-duration').value = event.duration || '';
            document.getElementById('edit-event-difficulty').value = event.difficulty || '';
            document.getElementById('edit-event-description').value = event.description || '';
            
            // Technical information
            document.getElementById('edit-event-effortIPB').value = event.effortIPB || '';
            document.getElementById('edit-event-technicite').value = event.technicite || '';
            document.getElementById('edit-event-risques').value = event.risques || '';
            document.getElementById('edit-event-altitudeMin').value = event.altitudeMin || '';
            document.getElementById('edit-event-altitudeMax').value = event.altitudeMax || '';
            document.getElementById('edit-event-denivele').value = event.denivele || '';
            document.getElementById('edit-event-distance').value = event.distance || '';
            document.getElementById('edit-event-visiorando').value = event.visiorando || '';
            
            // Switch to the edit tab
            const editTab = document.querySelector('.tab[data-tab="edit-event"]');
            if (editTab) {
                // Make the tab visible if it's hidden
                editTab.style.display = '';
                // Activate the tab
                this.view.activateTab('edit-event');
            }
        } catch (error) {
            console.error('Error fetching event for edit:', error);
            alert(`Erreur lors de la récupération de l'événement: ${error.message}`);
        }
    }
    
    // Fetch sejours with filters
    async fetchSejours(filters = {}) {
        try {
            const sejours = await this.model.fetchSejours(filters);
            this.view.displaySejours(sejours);
            
            // Initialize event handlers for dynamically created elements
            this.initDynamicEventHandlers();
        } catch (error) {
            console.error('Error fetching sejours:', error);
            this.view.showError('sejours-data', error.message);
        }
    }
    
    // Fetch activites with filters
    async fetchActivites(filters = {}) {
        try {
            const activites = await this.model.fetchActivites(filters);
            this.view.displayActivites(activites);
            
            // Also update the activities select in the participants tab
            this.view.populateActivitesSelect(activites);
            
            // Initialize event handlers for dynamically created elements
            this.initDynamicEventHandlers();
        } catch (error) {
            console.error('Error fetching activites:', error);
            this.view.showError('activites-data', error.message);
        }
    }
    
    // Execute SQL query
    async executeQuery() {
        try {
            const isSuperAdmin = await this.model.checkSuperAdmin();
            if (!isSuperAdmin) {
                alert('Cette fonctionnalité est réservée aux super administrateurs.');
                return;
            }
            
            const queryEl = document.getElementById('sql-query');
            const resultEl = document.getElementById('query-result');
            
            const query = queryEl.value.trim();
            
            if (!query) {
                resultEl.textContent = 'Veuillez entrer une requête SQL.';
                return;
            }
            
            resultEl.textContent = 'Exécution de la requête...';
            
            const data = await this.model.executeQuery(query);
            
            if (Array.isArray(data)) {
                resultEl.textContent = `Résultat (${data.length} lignes):\n\n${JSON.stringify(data, null, 2)}`;
            } else {
                resultEl.textContent = `Résultat:\n\n${JSON.stringify(data, null, 2)}`;
            }
        } catch (error) {
            console.error('Error executing query:', error);
            document.getElementById('query-result').textContent = `Erreur d'exécution: ${error.message}`;
        }
    }
    
    // Test database connection
    async testDbConnection() {
        try {
            const isSuperAdmin = await this.model.checkSuperAdmin();
            if (!isSuperAdmin) {
                alert('Cette fonctionnalité est réservée aux super administrateurs.');
                return;
            }
            
            const resultEl = document.getElementById('test-result');
            
            resultEl.textContent = 'Test de connexion en cours...';
            
            const data = await this.model.testDbConnection();
            
            resultEl.textContent = `Test de connexion: ${data.success ? 'RÉUSSI ✅' : 'ÉCHEC ❌'}\n\nDétails: ${data.message || 'Aucun détail disponible.'}`;
        } catch (error) {
            console.error('Error testing connection:', error);
            document.getElementById('test-result').textContent = `Erreur de test: ${error.message}`;
        }
    }
    
    // Test database integrity
    async testDbIntegrity() {
        try {
            const isSuperAdmin = await this.model.checkSuperAdmin();
            if (!isSuperAdmin) {
                alert('Cette fonctionnalité est réservée aux super administrateurs.');
                return;
            }
            
            const resultEl = document.getElementById('test-result');
            
            resultEl.textContent = 'Vérification de l\'intégrité en cours...';
            
            const data = await this.model.testDbIntegrity();
            
            resultEl.textContent = `Intégrité de la base de données: ${data.success ? 'OK ✅' : 'PROBLÈMES DÉTECTÉS ❌'}\n\nDétails: ${data.message || 'Aucun détail disponible.'}\n\n${data.details || ''}`;
        } catch (error) {
            console.error('Error checking integrity:', error);
            document.getElementById('test-result').textContent = `Erreur de vérification: ${error.message}`;
        }
    }
    
    // Fetch database errors
    async fetchDbErrors() {
        try {
            const isSuperAdmin = await this.model.checkSuperAdmin();
            if (!isSuperAdmin) {
                alert('Cette fonctionnalité est réservée aux super administrateurs.');
                return;
            }
            
            const errorsEl = document.getElementById('db-errors');
            
            errorsEl.textContent = 'Récupération des erreurs...';
            
            const data = await this.model.fetchDbErrors();
            
            if (data.errors && data.errors.length > 0) {
                errorsEl.textContent = `Dernières erreurs (${data.errors.length}):\n\n${data.errors.map((err, i) => `${i+1}. ${err.date}: ${err.message}\n   SQL: ${err.query || 'N/A'}\n   Code: ${err.code || 'N/A'}`).join('\n\n')}`;
            } else {
                errorsEl.textContent = 'Aucune erreur récente trouvée.';
            }
        } catch (error) {
            console.error('Error fetching errors:', error);
            document.getElementById('db-errors').textContent = `Erreur de récupération: ${error.message}`;
        }
    }
    
    // Create database backup
    async createBackup() {
        try {
            const isSuperAdmin = await this.model.checkSuperAdmin();
            if (!isSuperAdmin) {
                alert('Cette fonctionnalité est réservée aux super administrateurs.');
                return;
            }
            
            const statusEl = document.getElementById('backup-status');
            const resultEl = document.getElementById('backup-result');
            
            statusEl.innerHTML = '<span class="loading">Création de la sauvegarde en cours...</span>';
            resultEl.style.display = 'none';
            
            const data = await this.model.createBackup();
            
            statusEl.innerHTML = `<div class="success">${data.message}</div>`;
            this.fetchBackups(); // Refresh the backups list
        } catch (error) {
            console.error('Error creating backup:', error);
            document.getElementById('backup-status').innerHTML = `<div class="error">Erreur de sauvegarde: ${error.message}</div>`;
        }
    }
    
    // Fetch database backups
    async fetchBackups() {
        try {
            document.getElementById('backups-list').innerHTML = '<p>Chargement des sauvegardes...</p>';
            
            const backups = await this.model.fetchBackups();
            
            if (backups.length === 0) {
                document.getElementById('backups-list').innerHTML = '<p>Aucune sauvegarde disponible.</p>';
                return;
            }
            
            let html = '<ul style="list-style-type: none; padding: 0;">';
            
            backups.forEach(backup => {
                html += `
                    <li style="margin-bottom: 10px; padding: 10px; background-color: #f9f9f9; border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <span class="backup-date">${new Date(backup.created).toLocaleString()}</span>
                            <span class="file-size">${(backup.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div>
                        <button class="restore-btn" data-filename="${backup.filename}">Restaurer</button>
                            <button class="download-backup-btn" data-filename="${backup.filename}">Télécharger</button>
                        </div>
                    </li>
                `;
            });
            
            html += '</ul>';
            document.getElementById('backups-list').innerHTML = html;
            
            // Initialize event handlers for dynamically created elements
            this.initDynamicEventHandlers();
        } catch (error) {
            console.error('Error fetching backups:', error);
            document.getElementById('backups-list').innerHTML = `<div class="error">Erreur: ${error.message}</div>`;
        }
    }
    
    // Restore database backup
    async restoreBackup(filename) {
        try {
            const isSuperAdmin = await this.model.checkSuperAdmin();
            if (!isSuperAdmin) {
                alert('Cette fonctionnalité est réservée aux super administrateurs.');
                return;
            }
            
            const result = await this.model.restoreBackup(filename);
            
            alert(result.message || 'Sauvegarde restaurée avec succès.');
            
            // Refresh data
            this.fetchData();
        } catch (error) {
            console.error('Error restoring backup:', error);
            alert(`Erreur lors de la restauration: ${error.message}`);
        }
    }
    
    // Load participants for selected activity
    async loadParticipantsForActivity() {
        try {
            const activityId = document.getElementById('activite-select').value;
            
            if (!activityId) {
                alert('Veuillez sélectionner une activité');
                return;
            }
            
            const participants = await this.model.fetchActivityParticipants(activityId);
            this.view.displayActivityParticipants(participants);
            
            // Initialize event handlers for dynamically created elements
            this.initDynamicEventHandlers();
        } catch (error) {
            console.error('Error loading participants for activity:', error);
            this.view.showError('participants-data', error.message);
        }
    }
    
    // Edit participant
    async editParticipant(participantId) {
        // This method will be implemented later to show a modal form for editing
        console.log('Edit participant with ID:', participantId);
        // For now, we can show an alert
        alert('La fonctionnalité de modification des participants sera disponible prochainement.');
    }
    
    // Delete participant
    async deleteParticipant(userId) {
        if (!userId) {
            console.error('Error: userId is undefined or empty');
            alert('Erreur: ID utilisateur non défini');
            return;
        }
        
        try {
            // Extract the activity ID from the select element
            const activityId = document.getElementById('activite-select').value;
            
            if (!activityId) {
                console.error('Error: activityId is undefined or empty');
                alert("L'ID de l'activité n'est pas disponible");
                return;
            }
            
            console.log(`Deleting user ${userId} from activity ${activityId}`);
            
            const result = await this.model.deleteParticipant(activityId, userId);
            console.log('Delete result:', result);
            
            // Reload participants for the current activity
            this.loadParticipantsForActivity();
        } catch (error) {
            console.error(`Error deleting participant: userId=${userId}`, error);
            alert(`Erreur lors de la suppression: ${error.message}`);
        }
    }
    
    // Show add participant modal
    async showAddParticipantModal() {
        try {
            const activiteId = document.getElementById('activite-select').value;
            
            if (!activiteId) {
                alert('Veuillez sélectionner une activité avant d\'ajouter un participant.');
                return;
            }
            
            // Fetch users to populate the dropdown
            const users = await this.model.fetchUsers();
            
            // Populate the users dropdown
            const userSelect = document.getElementById('participant-user');
            userSelect.innerHTML = '<option value="">Sélectionner un utilisateur</option>';
            
            if (users && users.length > 0) {
                users.forEach(user => {
                    const option = document.createElement('option');
                    option.value = user.id;
                    option.textContent = `${user.firstName} ${user.lastName} (${user.email})`;
                    userSelect.appendChild(option);
                });
            }
            
            // Show the modal
            document.getElementById('add-participant-modal').style.display = 'block';
        } catch (error) {
            console.error('Error preparing add participant modal:', error);
            alert(`Erreur: ${error.message}`);
        }
    }
    
    // Add a participant
    async addParticipant() {
        try {
            const activiteId = document.getElementById('activite-select').value;
            const userId = document.getElementById('participant-user').value;
           
            if (!activiteId || !userId) {
                alert('Veuillez sélectionner une activité et un utilisateur.');
                return;
            }
            
            // Add the participant
            await this.model.addParticipant(activiteId, userId);
            
            // Reload participants list
            this.loadParticipantsForActivity();
            
            // Hide the modal
            document.getElementById('add-participant-modal').style.display = 'none';
            
            // Show success message
            document.getElementById('add-participant-message').textContent = 'Participant ajouté avec succès.';
            setTimeout(() => {
                document.getElementById('add-participant-message').textContent = '';
            }, 3000);
        } catch (error) {
            console.error('Error adding participant:', error);
            document.getElementById('add-participant-message').textContent = `Erreur: ${error.message}`;
        }
    }
    
    // Generate PDF for event
    async generateEventPDF() {
        try {
            const activityId = document.getElementById('activite-select').value;
            
            if (!activityId) {
                alert('Veuillez sélectionner une activité');
                return;
            }

            // Récupérer les informations de l'activité
            const activite = await this.model.fetchActiviteForEdit(activityId);
            const participants = await this.model.fetchActivityParticipants(activityId);
            const randonnee = await this.model.fetchEventForEdit(activite.id_reference);

            // Créer le PDF
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF( { orientation: 'portrait', unit: 'mm', format: 'a4' } );

            // Titre
            doc.setFontSize(20);
            doc.text(activite.titre, 20, 20);

            // Informations de l'activité
            doc.setFontSize(12);
            doc.text(`Type: ${activite.type}`, 20, 40);
            doc.text(`Date: ${new Date(activite.date_activation).toLocaleDateString()}`, 20, 50);
            doc.text(`Lieu: ${randonnee.location}`, 20, 60);
            doc.text(`Durée (h): ${randonnee.duration}`, 20, 70);
            doc.text(`Distance (Km): ${randonnee.distance}`, 20, 80);
            doc.text(`Denivele (m): ${randonnee.denivele}`, 20, 90);
            doc.text(`Visiorando: ${randonnee.visiorando}`, 20, 100);
            doc.text(`Description: ${randonnee.description}`, 20, 110, { maxWidth: 150 });
           
                
           
            // Liste des participants en tableau
            doc.addPage();
            doc.setFontSize(16);
            doc.text('Nombre de participants: ' + participants.length, 20, 20);

            if (participants && participants.length > 0) {
                // Préparer les données pour le tableau
                const tableData = participants.map((participant, index) => {
                    const status = participant.status === 'registered' ? 'Inscrit' : 
                                 participant.status === 'attended' ? 'Présent' : 
                                 participant.status === 'canceled' ? 'Annulé' : participant.status;
                    
                    return [
                        index + 1,
                        `${participant.firstName} ${participant.lastName}`,
                        participant.email || '-',
                        status,
                        new Date(participant.registeredAt).toLocaleDateString()
                    ];
                });

                // Créer le tableau
                doc.autoTable({
                    startY: 30,
                    head: [['#', 'Nom', 'Email', 'Statut', 'Date d\'inscription']],
                    body: tableData,
                    theme: 'grid',
                    headStyles: {
                        fillColor: [41, 128, 185],
                        textColor: 255,
                        fontSize: 12,
                        fontStyle: 'bold'
                    },
                    styles: {
                        fontSize: 10,
                        cellPadding: 5
                    },
                    columnStyles: {
                        0: { cellWidth: 15 }, // #
                        1: { cellWidth: 60 }, // Nom
                        2: { cellWidth: 60 }, // Email
                        3: { cellWidth: 30 }, // Statut
                        4: { cellWidth: 30 }  // Date
                    }
                });
            } else {
                doc.text('Aucun participant inscrit', 20, 40);
            }

            // Sauvegarder le PDF
            doc.save(`${activite.titre.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`);

        } catch (error) {
            console.error('Error generating PDF:', error);
            alert(`Erreur lors de la génération du PDF: ${error.message}`);
        }
    }
    
    // Show activite modal for creation
    async showActiviteModal(activite = null) {
        console.log("Affichage du modal create ou edit pour l'activité:", activite);
        
        // Définir le titre du modal
        document.getElementById('activite-modal-title').textContent = activite ? 'Modifier une activité' : 'Créer une nouvelle activité';
        
        // Si on modifie une activité existante, remplir le formulaire
        if (activite !== null) {
            console.log("Activité à modifier:", activite);
            document.getElementById('activite-id').value = activite.id;
            document.getElementById('activite-titre').value = activite.titre || '';
            document.getElementById('activite-type').value = activite.type || '';
            document.getElementById('activite-reference').value = activite.id_reference || '';
            document.getElementById('activite-date').value = activite.date_activation ? activite.date_activation.split('T')[0] : '';
            document.getElementById('activite-actif').checked = activite.actif === 1;
            document.getElementById('activite-commentaire').value = activite.commentaire || '';
            
            // Charger les options de référence pour le type sélectionné
            await this.loadReferenceOptions();
        } else {
            console.log("Création d'une nouvelle activité");
            // Réinitialiser le formulaire
            document.getElementById('activite-form').reset();
            document.getElementById('activite-id').value = '';
            document.getElementById('activite-form-message').innerHTML = '';
        }

        // Afficher le modal
        document.getElementById('activite-modal').style.display = 'block';
        
        // Ajouter les écouteurs d'événements pour le modal
        document.getElementById('close-activite-modal').addEventListener('click', () => {
            document.getElementById('activite-modal').style.display = 'none';
        });

        // Ajouter l'écouteur pour le changement de type
        const typeSelect = document.getElementById('activite-type');
        // Supprimer l'ancien écouteur s'il existe
        typeSelect.removeEventListener('change', this.handleTypeChange);
        // Ajouter le nouvel écouteur
        typeSelect.addEventListener('change', this.handleTypeChange.bind(this));
        
        // Gérer la soumission du formulaire
        document.getElementById('activite-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            
            // Récupérer les données du formulaire
            const activiteData = {
                titre: document.getElementById('activite-titre').value,
                type: document.getElementById('activite-type').value,
                id_reference: document.getElementById('activite-reference').value,
                date_activation: document.getElementById('activite-date').value,
                actif: document.getElementById('activite-actif').checked,
                commentaire: document.getElementById('activite-commentaire').value
            };
            
            try {
                let result;
                if (activite) {
                    // Mettre à jour une activité existante
                    result = await this.model.updateActivite(activite.id, activiteData);
                } else {
                    // Créer une nouvelle activité
                    result = await this.model.createActivite(activiteData);
                }
                
                // Afficher un message de succès
                document.getElementById('activite-form-message').innerHTML = `
                    <div class="success-message">
                        ${activite ? 'Activité mise à jour avec succès.' : 'Activité créée avec succès.'}
                    </div>
                `;
                
                // Recharger la liste des activités après un court délai
                setTimeout(() => {
                    document.getElementById('activite-modal').style.display = 'none';
                    this.fetchActivites();
                }, 1500);
                
            } catch (error) {
                // Afficher un message d'erreur
                document.getElementById('activite-form-message').innerHTML = `
                    <div class="error-message">
                        Erreur: ${error.message}
                    </div>
                `;
            }
        });
    }
    
    // Nouvelle méthode pour gérer le changement de type
    async handleTypeChange() {
        console.log("Type d'activité changé");
        await this.loadReferenceOptions();
    }

    // Load reference options based on activity type
    async loadReferenceOptions() {
        console.log("Chargement des options de référence");
        const type = document.getElementById('activite-type').value;
        const referenceSelect = document.getElementById('activite-reference');
        
        // Vider les options actuelles
        referenceSelect.innerHTML = '<option value="">Sélectionner une référence</option>';
        console.log("Type sélectionné:", type);
        
        try {
            let options = [];
            
            // Charger les références selon le type
            if (type === 'Randonnée') {
                console.log("Chargement des références pour les randonnées");
                const events = await this.model.fetchEvents();
                options = events.map(event => ({
                    id: event.id,
                    name: `${event.name || 'Sans nom'} (${new Date(event.date).toLocaleDateString()})`
                }));
            } else if (type === 'Séjour') {
                console.log("Chargement des références pour les séjours");
                const sejours = await this.model.fetchSejours();
                options = sejours.map(sejour => ({
                    id: sejour.id,
                    name: `${sejour.titre || 'Sans titre'} (${sejour.lieu || 'Sans lieu'})`
                }));
            } else if (type === 'Evenement') {
                console.log("Type 'Evenement' sélectionné - aucune référence à charger");
                // Pour les événements, on n'a pas besoin de références
            }
            
            console.log(`${options.length} options trouvées pour le type ${type}`);
            
            // Ajouter les options au select
            options.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option.id;
                optionElement.textContent = option.name;
                referenceSelect.appendChild(optionElement);
            });
            
        } catch (error) {
            console.error('Erreur lors du chargement des références:', error);
        }
    }
    
    // Update titre from reference
    updateTitreFromReference() {
        const referenceSelect = document.getElementById('activite-reference');
        const titreInput = document.getElementById('activite-titre');
        
        if (referenceSelect.value && !titreInput.value) {
            const selectedOption = referenceSelect.options[referenceSelect.selectedIndex];
            titreInput.value = selectedOption.textContent || '';
        }
    }
}

// Create and export the controller
const adminController = new AdminController();

// Make controller globally accessible
window.adminController = adminController;

// Initialize the controller when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    adminController.init();
});
