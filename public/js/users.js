// Structure MVC pour la gestion des utilisateurs et événements

// ------------------- MODÈLE (Données et API) -------------------
const UserModel = {
    // Configuration
    getCurrentHost: () => {
        return window.location.hostname;
    },
    
    API_URL: null, // Sera initialisé dans init()
    token: null,   // Sera initialisé dans init()
    userData: null, // Sera initialisé dans init()
    currentEventId: null,
    
    init() {
        this.API_URL = `http://${this.getCurrentHost()}:18000/api`;
        this.token = localStorage.getItem('token');
        this.userData = JSON.parse(localStorage.getItem('userData') || '{}');
        console.log("Données utilisateur:", this.userData);
        
        return this;
    },
    
    // API Methods
    async fetchWithAuth(url, options = {}) {
        if (!this.token) {
            throw new Error('Vous devez être connecté pour effectuer cette action');
        }
        
        const headers = {
            ...options.headers,
            'x-auth-token': this.token
        };
        
        return fetch(url, {
            ...options,
            headers
        });
    },
    
    async getEvents(filters = {}) {
        try {
            let url = `${this.API_URL}/events`;
            
            // Add filters to URL if provided
            const queryParams = new URLSearchParams();
            if (filters.dateFrom) queryParams.append('dateFrom', filters.dateFrom);
            if (filters.dateTo) queryParams.append('dateTo', filters.dateTo);
            if (filters.difficulty) queryParams.append('difficulty', filters.difficulty);
            
            if (queryParams.toString()) {
                url += `?${queryParams.toString()}`;
            }
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error('Erreur lors du chargement des événements');
            }
            
            return await response.json();
        } catch (error) {
            console.error('Fetch events error:', error);
            throw error;
        }
    },
    
    async getEventDetails(eventId) {
        try {
            const response = await fetch(`${this.API_URL}/events/${eventId}`);
            
            if (!response.ok) {
                throw new Error('Erreur lors du chargement des détails de l\'événement');
            }
            
            return await response.json();
        } catch (error) {
            console.error('Fetch event details error:', error);
            throw error;
        }
    },
    
    async getEventParticipants(eventId) {
        try {
            const response = await fetch(`${this.API_URL}/events/${eventId}/participants`);
            
            if (!response.ok) {
                throw new Error('Erreur lors du chargement des participants');
            }
            
            return await response.json();
        } catch (error) {
            console.error('Fetch participants error:', error);
            throw error;
        }
    },
    
    async registerForEvent(eventId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/events/${eventId}/register`, {
                method: 'POST'
            });
            
            return await response.json();
        } catch (error) {
            console.error('Register for event error:', error);
            throw error;
        }
    },
    
    async cancelRegistration(eventId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/events/${eventId}/cancel`, {
                method: 'POST'
            });
            
            return await response.json();
        } catch (error) {
            console.error('Cancel registration error:', error);
            throw error;
        }
    },
    
    async getUserEvents() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/users/events`);
            
            if (!response.ok) {
                throw new Error('Erreur lors du chargement de vos événements');
            }
            
            return await response.json();
        } catch (error) {
            console.error('Fetch user events error:', error);
            throw error;
        }
    },
    
    async getUserProfile() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/users/me`);
            
            if (!response.ok) {
                throw new Error('Erreur lors de la récupération du profil utilisateur');
            }
            
            const user = await response.json();
            
            // Store user data
            localStorage.setItem('userData', JSON.stringify(user));
            this.userData = user;
            
            return user;
        } catch (error) {
            console.error('Error checking admin status:', error);
            throw error;
        }
    }
};

// ------------------- VUE (Affichage) -------------------
const UserView = {
    elements: null,
    
    init() {
        // Initialiser les références aux éléments DOM
        this.elements = {
            userNameEl: document.getElementById('user-name'),
            adminBtn: document.getElementById('admin-btn'),
            eventsList: document.getElementById('events-list'),
            eventDetails: document.getElementById('event-details'),
            registerEventBtn: document.getElementById('register-event-btn'),
            cancelRegistrationBtn: document.getElementById('cancel-registration-btn'),
            backToListBtn: document.getElementById('back-to-list-btn'),
            eventActionMessage: document.getElementById('event-action-message'),
            userEventsMessage: document.getElementById('user-events-message'),
            userEventsList: document.getElementById('user-events-list'),
            logoutBtn: document.getElementById('logout-btn')
        };
        
        // Vérification des éléments DOM
        let missingElements = [];
        for (const [key, element] of Object.entries(this.elements)) {
            if (!element) {
                console.warn(`Élément DOM manquant: ${key}`);
                missingElements.push(key);
            }
        }
        
        if (missingElements.length > 0) {
            console.error(`Éléments manquants: ${missingElements.join(', ')}`);
        }
        
        return this;
    },
    
    displayUserInfo(userData) {
        if (!this.elements.userNameEl) return;
        
        if (userData && userData.firstName) {
            // Nettoyer le contenu existant pour éviter les doublons
            this.elements.userNameEl.textContent = `${userData.firstName} ${userData.lastName || ''}`;
            
            // Afficher un badge organisateur si l'utilisateur est organisateur
            if (userData.organizer) {
                // Vérifier si le badge existe déjà pour éviter les doublons
                if (!document.querySelector('.organizer-badge')) {
                    const organizerBadge = document.createElement('span');
                    organizerBadge.textContent = "Organisateur";
                    organizerBadge.className = "organizer-badge";
                    this.elements.userNameEl.appendChild(organizerBadge);
                }
            }
        }
        
        // Check admin status and show/hide admin button
        if (this.elements.adminBtn) {
            if (userData.admin || userData.superAdmin) {
                this.elements.adminBtn.classList.remove('hidden');
            } else {
                this.elements.adminBtn.classList.add('hidden');
            }
        }
    },
    
    displayEvents(events) {
        if (!this.elements.eventsList) return;
        
        if (events.length === 0) {
            this.elements.eventsList.innerHTML = '<p>Aucun événement trouvé</p>';
            return;
        }
        
        this.elements.eventsList.innerHTML = '';
        events.forEach(event => {
            try {
                const eventDate = new Date(event.date);
                const formattedDate = eventDate.toLocaleDateString('fr-FR') + ' à ' + eventDate.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'});
                
                const eventCard = document.createElement('div');
                eventCard.className = 'event-card';
                eventCard.innerHTML = `
                    <h3>${event.name}</h3>
                    <p><strong>Lieu:</strong> ${event.location}</p>
                    <p><strong>Date:</strong> ${formattedDate}</p>
                    <p><strong>Difficulté:</strong> ${event.difficulty || 'Non spécifiée'}</p>
                    <button class="view-details-btn" data-id="${event.id}">Voir détails</button>
                `;
                this.elements.eventsList.appendChild(eventCard);
            } catch (error) {
                console.error('Erreur lors de l\'affichage d\'un événement:', error);
            }
        });
    },
    
    displayEventDetails(event, isRegistered) {
        if (!this.elements.eventDetails) return;
        
        // Display event details
        const detailsContent = document.getElementById('event-details-content');
        if (!detailsContent) return;
        
        try {
            const eventDate = new Date(event.date);
            const formattedDate = eventDate.toLocaleDateString('fr-FR') + ' à ' + eventDate.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'});
            
            detailsContent.innerHTML = `
                <h3>${event.name}</h3>
                <p><strong>Lieu:</strong> ${event.location}</p>
                <p><strong>Point de départ:</strong> ${event.startPoint}</p>
                <p><strong>Date:</strong> ${formattedDate}</p>
                <p><strong>Durée:</strong> ${event.duration} heure(s)</p>
                <p><strong>Difficulté:</strong> ${event.difficulty || 'Non spécifiée'}</p>
                <p><strong>Description:</strong> ${event.description || 'Aucune description'}</p>
                <p><strong>Organisateur:</strong> ${event.organizer ? `${event.organizer.firstName} ${event.organizer.lastName}` : 'Inconnu'}</p>
            `;
            
            // Show event details section and hide events list
            if (this.elements.eventsList) this.elements.eventsList.classList.add('hidden');
            this.elements.eventDetails.classList.remove('hidden');
            
            // Update registration buttons based on user status
            if (this.elements.registerEventBtn && this.elements.cancelRegistrationBtn) {
                if (isRegistered) {
                    this.elements.registerEventBtn.classList.add('hidden');
                    this.elements.cancelRegistrationBtn.classList.remove('hidden');
                } else {
                    this.elements.registerEventBtn.classList.remove('hidden');
                    this.elements.cancelRegistrationBtn.classList.add('hidden');
                }
            }
        } catch (error) {
            console.error('Erreur lors de l\'affichage des détails d\'un événement:', error);
        }
    },
    
    displayParticipants(participants) {
        const participantsEl = document.getElementById('event-participants');
        if (!participantsEl) return;
        
        try {
            if (!Array.isArray(participants) || participants.length === 0) {
                participantsEl.innerHTML = '<p>Aucun participant inscrit à cet événement.</p>';
                return;
            }
            
            // Afficher un tableau détaillé des participants
            let html = `
                <h4>Participants (${participants.length})</h4>
                <table style="width:100%; border-collapse: collapse; margin-top: 10px;">
                    <thead>
                        <tr>
                            <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Nom</th>
                            <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Email</th>
                            <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Statut</th>
                            <th style="text-align:left; padding:8px; border-bottom:1px solid #ddd;">Date d'inscription</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            
            participants.forEach(participant => {
                // Formater la date d'inscription
                const registeredDate = new Date(participant.registeredAt);
                const formattedDate = registeredDate.toLocaleDateString('fr-FR') + ' ' + 
                                    registeredDate.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'});
                
                // Déterminer la couleur du statut
                let statusColor = '#27ae60'; // vert par défaut pour "registered"
                if (participant.status === 'canceled') {
                    statusColor = '#e74c3c'; // rouge pour "canceled"
                } else if (participant.status === 'attended') {
                    statusColor = '#3498db'; // bleu pour "attended"
                }
                
                html += `
                    <tr>
                        <td style="padding:8px; border-bottom:1px solid #eee;">
                            ${participant.firstName} ${participant.lastName}
                        </td>
                        <td style="padding:8px; border-bottom:1px solid #eee;">
                            ${participant.email || 'Non disponible'}
                        </td>
                        <td style="padding:8px; border-bottom:1px solid #eee;">
                            <span style="color:${statusColor}; font-weight:bold;">
                                ${participant.status === 'registered' ? 'Inscrit' : 
                                  participant.status === 'canceled' ? 'Annulé' : 
                                  participant.status === 'attended' ? 'Présent' : participant.status}
                            </span>
                        </td>
                        <td style="padding:8px; border-bottom:1px solid #eee;">
                            ${formattedDate}
                        </td>
                    </tr>
                `;
            });
            
            html += `
                    </tbody>
                </table>
            `;
            
            participantsEl.innerHTML = html;
        } catch (error) {
            console.error('Erreur lors de l\'affichage des participants:', error);
            participantsEl.innerHTML = `<p class="error">Erreur: ${error.message}</p>`;
        }
    },
    
    displayUserEvents(events) {
        if (!this.elements.userEventsMessage || !this.elements.userEventsList) return;
        
        try {
            if (events.length === 0) {
                this.elements.userEventsMessage.textContent = 'Vous n\'êtes inscrit à aucun événement pour le moment.';
                this.elements.userEventsList.innerHTML = '';
                return;
            }
            
            this.elements.userEventsMessage.textContent = '';
            
            // Afficher les événements de l'utilisateur
            let html = '';
            events.forEach(event => {
                try {
                    // Protection contre des données manquantes
                    if (!event || !event.date) {
                        console.error('Événement invalide:', event);
                        return;
                    }
                    
                    const eventDate = new Date(event.date);
                    const formattedDate = eventDate.toLocaleDateString('fr-FR') + ' à ' + eventDate.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'});
                    
                    html += `
                        <div class="event-card">
                            <h3>${event.name || 'Sans nom'}</h3>
                            <p><strong>Lieu:</strong> ${event.location || 'Non spécifié'}</p>
                            <p><strong>Date:</strong> ${formattedDate}</p>
                            <p><strong>Difficulté:</strong> ${event.difficulty || 'Non spécifiée'}</p>
                            <p><strong>Statut:</strong> <span class="status">${event.status || 'Inscrit'}</span></p>
                            <div class="event-actions">
                                <button class="view-details-btn" data-id="${event.eventId}">Voir détails</button>
                                <button class="leave-event-btn" data-id="${event.eventId}">Se désinscrire</button>
                            </div>
                        </div>
                    `;
                } catch (eventError) {
                    console.error('Erreur lors du formatage d\'un événement:', eventError, event);
                }
            });
            
            // Si aucun événement valide n'a été affiché
            if (!html) {
                this.elements.userEventsMessage.textContent = 'Erreur lors de l\'affichage des événements. Format de données incorrect.';
                this.elements.userEventsMessage.className = 'error';
                this.elements.userEventsList.innerHTML = '';
                return;
            }
            
            this.elements.userEventsList.innerHTML = html;
        } catch (error) {
            console.error('Erreur lors de l\'affichage des événements utilisateur:', error);
        }
    },
    
    showActionMessage(message, isSuccess) {
        if (!this.elements.eventActionMessage) return;
        this.elements.eventActionMessage.textContent = message;
        this.elements.eventActionMessage.className = isSuccess ? 'success' : 'error';
    },
    
    showUserEventsMessage(message, isError = false) {
        if (!this.elements.userEventsMessage) return;
        this.elements.userEventsMessage.textContent = message;
        this.elements.userEventsMessage.className = isError ? 'error' : '';
    }
};

// ------------------- CONTRÔLEUR (Logique) -------------------
const UserController = {
    model: null,
    view: null,
    
    init(model, view) {
        this.model = model;
        this.view = view;
        
        // Vérifier l'authentification
        this.checkAuth();
        
        // Initialiser les écouteurs d'événements
        this.initEventListeners();
        
        return this;
    },
    
    async checkAuth() {
        if (!this.model.token) {
            // Redirect to login page if not authenticated
            window.location.href = '/';
            return;
        }
        
        try {
            // Get user profile and update UI
            const userData = await this.model.getUserProfile();
            this.view.displayUserInfo(userData);
            
            // Load events data
            this.loadInitialData();
        } catch (error) {
            console.error('Error during authentication check:', error);
            // If token is invalid, redirect to login
            localStorage.removeItem('token');
            localStorage.removeItem('userData');
            window.location.href = '/';
        }
    },
    
    initEventListeners() {
        // Admin button click handler
        if (this.view.elements.adminBtn) {
            this.view.elements.adminBtn.addEventListener('click', () => {
                window.location.href = '/admin-db';
            });
        }
        
        // Logout button click handler
        if (this.view.elements.logoutBtn) {
            this.view.elements.logoutBtn.addEventListener('click', () => {
                localStorage.removeItem('token');
                localStorage.removeItem('userData');
                window.location.href = '/';
            });
        }
        
        // Register for event button click handler
        if (this.view.elements.registerEventBtn) {
            this.view.elements.registerEventBtn.addEventListener('click', async () => {
                if (!this.model.currentEventId) return;
                
                try {
                    const data = await this.model.registerForEvent(this.model.currentEventId);
                    
                    if (!data.success) {
                        this.view.showActionMessage(data.message || 'Erreur lors de l\'inscription', false);
                        return;
                    }
                    
                    this.view.showActionMessage('Inscription réussie!', true);
                    
                    // Update buttons and refresh participants
                    if (this.view.elements.registerEventBtn && this.view.elements.cancelRegistrationBtn) {
                        this.view.elements.registerEventBtn.classList.add('hidden');
                        this.view.elements.cancelRegistrationBtn.classList.remove('hidden');
                    }
                    
                    const participants = await this.model.getEventParticipants(this.model.currentEventId);
                    this.view.displayParticipants(participants);
                    
                    // Mettre à jour la liste des événements de l'utilisateur
                    this.loadUserEvents();
                } catch (error) {
                    console.error('Register for event error:', error);
                    this.view.showActionMessage(error.message || 'Erreur de connexion au serveur', false);
                }
            });
        }
        
        // Cancel registration button click handler
        if (this.view.elements.cancelRegistrationBtn) {
            this.view.elements.cancelRegistrationBtn.addEventListener('click', async () => {
                if (!this.model.currentEventId) return;
                
                try {
                    const data = await this.model.cancelRegistration(this.model.currentEventId);
                    
                    if (!data.success) {
                        this.view.showActionMessage(data.message || 'Erreur lors de l\'annulation', false);
                        return;
                    }
                    
                    this.view.showActionMessage('Inscription annulée avec succès!', true);
                    
                    // Update buttons and refresh participants
                    if (this.view.elements.registerEventBtn && this.view.elements.cancelRegistrationBtn) {
                        this.view.elements.registerEventBtn.classList.remove('hidden');
                        this.view.elements.cancelRegistrationBtn.classList.add('hidden');
                    }
                    
                    const participants = await this.model.getEventParticipants(this.model.currentEventId);
                    this.view.displayParticipants(participants);
                    
                    // Mettre à jour la liste des événements de l'utilisateur
                    this.loadUserEvents();
                } catch (error) {
                    console.error('Cancel registration error:', error);
                    this.view.showActionMessage(error.message || 'Erreur de connexion au serveur', false);
                }
            });
        }
        
        // Back to list button click handler
        if (this.view.elements.backToListBtn) {
            this.view.elements.backToListBtn.addEventListener('click', () => {
                if (this.view.elements.eventsList && this.view.elements.eventDetails) {
                    this.view.elements.eventsList.classList.remove('hidden');
                    this.view.elements.eventDetails.classList.add('hidden');
                }
                
                if (this.view.elements.eventActionMessage) {
                    this.view.elements.eventActionMessage.textContent = '';
                }
                
                this.model.currentEventId = null;
            });
        }
        
        // Event delegation for dynamically created buttons
        document.addEventListener('click', async (e) => {
            // View event details buttons
            if (e.target.classList.contains('view-details-btn')) {
                const eventId = e.target.getAttribute('data-id');
                if (eventId) {
                    await this.showEventDetails(eventId);
                }
            }
            
            // Leave event buttons
            if (e.target.classList.contains('leave-event-btn')) {
                const eventId = e.target.getAttribute('data-id');
                if (eventId) {
                    try {
                        const data = await this.model.cancelRegistration(eventId);
                        
                        if (!data.success) {
                            this.view.showUserEventsMessage(data.message || 'Erreur lors de la désinscription', true);
                            return;
                        }
                        
                        this.view.showUserEventsMessage('Désinscription réussie!', false);
                        
                        // Refresh event lists
                        setTimeout(() => {
                            this.loadUserEvents();
                            this.loadEvents();
                        }, 1000);
                    } catch (error) {
                        console.error('Cancel event error:', error);
                        this.view.showUserEventsMessage(error.message || 'Erreur lors de la désinscription', true);
                    }
                }
            }
        });
    },
    
    loadInitialData() {
        this.loadEvents();
        this.loadUserEvents();
    },
    
    async loadEvents() {
        try {
            const events = await this.model.getEvents();
            this.view.displayEvents(events);
        } catch (error) {
            console.error('Error loading events:', error);
            if (this.view.elements.eventsList) {
                this.view.elements.eventsList.innerHTML = `<p class="error">Erreur de chargement des événements: ${error.message}</p>`;
            }
        }
    },
    
    async loadUserEvents() {
        if (!this.view.elements.userEventsMessage) return;
        
        try {
            this.view.showUserEventsMessage('Chargement de vos événements...');
            
            const userEvents = await this.model.getUserEvents();
            
            // S'assurer que userEvents est un tableau
            const eventsArray = Array.isArray(userEvents) ? userEvents : [];
            
            this.view.displayUserEvents(eventsArray);
        } catch (error) {
            console.error('Error loading user events:', error);
            this.view.showUserEventsMessage(error.message || 'Erreur lors du chargement de vos événements', true);
        }
    },
    
    async showEventDetails(eventId) {
        if (this.model.currentEventId === eventId && 
            this.view.elements.eventDetails && 
            !this.view.elements.eventDetails.classList.contains('hidden')) {
            // We're already viewing this event's details, so toggle back to list view
            if (this.view.elements.eventsList) this.view.elements.eventsList.classList.remove('hidden');
            if (this.view.elements.eventDetails) this.view.elements.eventDetails.classList.add('hidden');
            this.model.currentEventId = null;
            return;
        }
        
        try {
            const event = await this.model.getEventDetails(eventId);
            this.model.currentEventId = eventId;
            
            // Check if user is already registered for this event and hasn't canceled
            const isRegistered = event.participants && event.participants.some(p => 
                p.id === this.model.userData.id && p.status === 'registered'
            );
            
            // Display event details with registration status
            this.view.displayEventDetails(event, isRegistered);
            
            // Load and display participants
            const participants = await this.model.getEventParticipants(eventId);
            this.view.displayParticipants(participants);
        } catch (error) {
            console.error('Error showing event details:', error);
            if (this.view.elements.eventsList) {
                this.view.elements.eventsList.innerHTML += `<p class="error">Erreur: ${error.message}</p>`;
            }
        }
    }
};

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Initialiser dans l'ordre: Modèle, Vue, puis Contrôleur
        const model = UserModel.init();
        const view = UserView.init();
        UserController.init(model, view);
    } catch (error) {
        console.error('Erreur lors de l\'initialisation de l\'application:', error);
    }
}); 