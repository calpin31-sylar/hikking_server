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
                
                if (tab.dataset.tab === 'participants') {
                    this.loadItemsForSelect();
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
                animateur: document.getElementById('edit-event-animateur').value || null,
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
                visiorando: document.getElementById('edit-event-visiorando').value,
                dateActivation: document.getElementById('edit-event-dateActivation').value || null,
                actif: document.getElementById('edit-event-actif').checked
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
        
        // Sélecteurs Material : calendrier français (+ horloge 24h pour les randos)
        const eventDateInput = document.getElementById('event-date');
        attachMaterialDateTimePicker(eventDateInput);
        attachMaterialDateTimePicker(document.getElementById('edit-event-date'));
        attachMaterialDatePicker(document.getElementById('filter-sejour-dateDebut'));
        attachMaterialDatePicker(document.getElementById('filter-sejour-dateFin'));
        attachMaterialDatePicker(document.getElementById('event-dateActivation'));
        attachMaterialDatePicker(document.getElementById('edit-event-dateActivation'));
        attachMaterialDatePicker(document.getElementById('sejour-dateDebut'));
        attachMaterialDatePicker(document.getElementById('sejour-dateFin'));
        attachMaterialDatePicker(document.getElementById('sejour-dateActivation'));

        document.getElementById('create-sejour-btn').addEventListener('click', () => {
            this.showSejourModal();
        });
        document.getElementById('close-sejour-modal').addEventListener('click', () => {
            document.getElementById('sejour-modal').style.display = 'none';
        });
        document.getElementById('sejour-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            try {
                const formData = new FormData();
                const sejourId = document.getElementById('sejour-id').value;
                if (sejourId) {
                    formData.append('id', sejourId);
                }
                formData.append('titre', document.getElementById('sejour-titre').value);
                formData.append('lieu', document.getElementById('sejour-lieu').value);
                formData.append('nbjour', document.getElementById('sejour-nbjour').value);
                formData.append('dateDebut', document.getElementById('sejour-dateDebut').value);
                formData.append('dateFin', document.getElementById('sejour-dateFin').value);
                formData.append('commentaire', document.getElementById('sejour-commentaire').value);
                formData.append('dateActivation', document.getElementById('sejour-dateActivation').value || '');
                formData.append('actif', document.getElementById('sejour-actif').checked ? '1' : '0');
                const documentInput = document.getElementById('sejour-document');
                if (documentInput.files.length > 0) {
                    formData.append('document', documentInput.files[0]);
                }
                await this.model.saveSejour(formData);
                document.getElementById('sejour-modal').style.display = 'none';
                this.fetchSejours();
            } catch (error) {
                document.getElementById('sejour-form-message').innerHTML = `
                    <div class="error-message">Erreur: ${error.message}</div>
                `;
            }
        });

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
                animateur: document.getElementById('event-animateur').value || null,
                duration: document.getElementById('event-duration').value,
                description: document.getElementById('event-description').value,
                effortIPB: document.getElementById('event-effortIPB').value,
                technicite: document.getElementById('event-technicite').value,
                risques: document.getElementById('event-risques').value,
                altitudeMin: document.getElementById('event-altitudeMin').value,
                altitudeMax: document.getElementById('event-altitudeMax').value,
                denivele: document.getElementById('event-denivele').value,
                distance: document.getElementById('event-distance').value,
                visiorando: document.getElementById('event-visiorando').value,
                dateActivation: document.getElementById('event-dateActivation').value || null,
                actif: document.getElementById('event-actif').checked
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
                document.querySelector('.tab[data-tab="sejours"]').style.display = 'block';
                document.querySelector('.tab[data-tab="participants"]').style.display = 'block';
                document.querySelector('.tab[data-tab="events"]').style.display = 'block';
                document.querySelector('.tab[data-tab="debug"]').style.display = 'block';
                document.querySelector('.tab[data-tab="backup"]').style.display = 'block';
                document.querySelector('.tab[data-tab="users"]').style.display = 'block';
                document.querySelector('.tab[data-tab="create-event"]').style.display = 'block';
                document.querySelector('.tab[data-tab="user-management"]').style.display = 'block';
            } else if (adminRights.admin === 1) {             
                document.querySelector('.tab[data-tab="sejours"]').style.display = 'block';
                document.querySelector('.tab[data-tab="participants"]').style.display = 'block';
                document.querySelector('.tab[data-tab="events"]').style.display = 'block';
                document.querySelector('.tab[data-tab="debug"]').style.display = 'none';
                document.querySelector('.tab[data-tab="backup"]').style.display = 'none';
                document.querySelector('.tab[data-tab="users"]').style.display = 'block';
                document.querySelector('.tab[data-tab="create-event"]').style.display = 'block';
                document.querySelector('.tab[data-tab="user-management"]').style.display = 'block';
            } else if (adminRights.organizer === 1) {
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
                this.loadItemsForSelect();
            }
        } catch (error) {
            console.error('Error initializing admin dashboard:', error);
        }
    }
    
    selectedItem() {
        const value = document.getElementById('item-select').value;
        if (!value || !value.includes(':')) return null;
        const [kind, id] = value.split(':');
        return { kind, id };
    }

    async loadItemsForSelect() {
        try {
            const [events, sejours] = await Promise.all([
                this.model.fetchEvents(),
                this.model.fetchSejours()
            ]);
            this.view.populateItemSelect(events, sejours);
            this.initDynamicEventHandlers();
        } catch (error) {
            console.error('Error loading items for select:', error);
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
            document.getElementById('edit-event-animateur').value = event.animateur || '';
            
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
            const dateActivationInput = document.getElementById('edit-event-dateActivation');
            dateActivationInput.value = event.dateActivation ? String(event.dateActivation).split('T')[0] : '';
            dateActivationInput.dispatchEvent(new Event('input', { bubbles: true }));
            document.getElementById('edit-event-actif').checked = event.actif === 1 || event.actif === true;
            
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
    
    showSejourModal(sejour = null) {
        const modalTitle = document.getElementById('sejour-modal-title');
        const sejourForm = document.getElementById('sejour-form');
        const sejourId = document.getElementById('sejour-id');
        const dateDebut = document.getElementById('sejour-dateDebut');
        const dateFin = document.getElementById('sejour-dateFin');
        const dateActivation = document.getElementById('sejour-dateActivation');
        const currentDocument = document.getElementById('sejour-current-document');
        document.getElementById('sejour-form-message').innerHTML = '';

        if (sejour) {
            modalTitle.textContent = `Modifier le séjour: ${sejour.titre}`;
            sejourId.value = sejour.id;
            document.getElementById('sejour-titre').value = sejour.titre || '';
            document.getElementById('sejour-lieu').value = sejour.lieu || '';
            document.getElementById('sejour-nbjour').value = sejour.nbjour || '';
            dateDebut.value = sejour.dateDebut ? String(sejour.dateDebut).split('T')[0] : '';
            dateFin.value = sejour.dateFin ? String(sejour.dateFin).split('T')[0] : '';
            dateActivation.value = sejour.dateActivation ? String(sejour.dateActivation).split('T')[0] : '';
            dateDebut.dispatchEvent(new Event('input', { bubbles: true }));
            dateFin.dispatchEvent(new Event('input', { bubbles: true }));
            dateActivation.dispatchEvent(new Event('input', { bubbles: true }));
            document.getElementById('sejour-commentaire').value = sejour.commentaire || '';
            document.getElementById('sejour-actif').checked = sejour.actif === 1 || sejour.actif === true;
            currentDocument.innerHTML = sejour.document
                ? `Document actuel: <a href="/api/sejours/document/${sejour.id}" target="_blank">${sejour.document}</a>`
                : 'Aucun document attaché';
        } else {
            modalTitle.textContent = 'Créer un nouveau séjour';
            sejourForm.reset();
            sejourId.value = '';
            dateDebut.dispatchEvent(new Event('input', { bubbles: true }));
            dateFin.dispatchEvent(new Event('input', { bubbles: true }));
            dateActivation.dispatchEvent(new Event('input', { bubbles: true }));
            document.getElementById('sejour-actif').checked = false;
            currentDocument.innerHTML = '';
        }

        document.getElementById('sejour-modal').style.display = 'block';
    }

    async fetchSejourForEdit(sejourId) {
        try {
            const sejour = await this.model.fetchSejourForEdit(sejourId);
            this.showSejourModal(sejour);
        } catch (error) {
            console.error('Error fetching sejour for edit:', error);
            alert(`Erreur: ${error.message}`);
        }
    }

    async deleteSejour(sejourId) {
        try {
            await this.model.deleteSejour(sejourId);
            this.fetchSejours();
        } catch (error) {
            console.error('Error deleting sejour:', error);
            alert(`Erreur lors de la suppression: ${error.message}`);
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
            const item = this.selectedItem();
            
            if (!item) {
                alert('Veuillez sélectionner une randonnée ou un séjour');
                return;
            }
            
            const participants = await this.model.fetchItemParticipants(item.kind, item.id);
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
            const item = this.selectedItem();
            
            if (!item) {
                alert("Sélectionnez d'abord une randonnée ou un séjour");
                return;
            }
            
            const result = await this.model.deleteParticipant(item.kind, item.id, userId);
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
            const item = this.selectedItem();
            
            if (!item) {
                alert('Veuillez sélectionner une randonnée ou un séjour avant d\'ajouter un participant.');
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
            const item = this.selectedItem();
            const userId = document.getElementById('participant-user').value;
           
            if (!item || !userId) {
                alert('Veuillez sélectionner une randonnée ou un séjour et un utilisateur.');
                return;
            }
            
            await this.model.addParticipant(item.kind, item.id, userId);
            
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
            const item = this.selectedItem();
            
            if (!item) {
                alert('Veuillez sélectionner une randonnée ou un séjour');
                return;
            }

            const participants = await this.model.fetchItemParticipants(item.kind, item.id);
            let title = 'Sortie';
            let details = [];
            if (item.kind === 'sejour') {
                const sejour = await this.model.fetchSejourForEdit(item.id);
                title = sejour.titre || 'Séjour';
                details = [
                    `Type: Séjour`,
                    `Date de début: ${sejour.dateDebut || '-'}`,
                    `Date de fin: ${sejour.dateFin || '-'}`,
                    `Lieu: ${sejour.lieu || '-'}`,
                    `Commentaire: ${sejour.commentaire || '-'}`
                ];
            } else {
                const randonnee = await this.model.fetchEventForEdit(item.id);
                title = randonnee.name || 'Randonnée';
                details = [
                    `Type: Randonnée`,
                    `Date: ${randonnee.date ? new Date(randonnee.date).toLocaleDateString() : '-'}`,
                    `Lieu: ${randonnee.location || '-'}`,
                    `Durée (h): ${randonnee.duration || '-'}`,
                    `Distance (Km): ${randonnee.distance || '-'}`,
                    `Denivele (m): ${randonnee.denivele || '-'}`,
                    `Visiorando: ${randonnee.visiorando || '-'}`,
                    `Description: ${randonnee.description || '-'}`
                ];
            }

            // Créer le PDF
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF( { orientation: 'portrait', unit: 'mm', format: 'a4' } );

            doc.setFontSize(20);
            doc.text(title, 20, 20);
            doc.setFontSize(12);
            details.forEach((line, index) => {
                doc.text(line, 20, 40 + index * 10, { maxWidth: 170 });
            });
           
                
           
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
            doc.save(`${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.pdf`);

        } catch (error) {
            console.error('Error generating PDF:', error);
            alert(`Erreur lors de la génération du PDF: ${error.message}`);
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
