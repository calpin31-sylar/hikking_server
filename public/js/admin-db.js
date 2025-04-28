// Structure MVC pour l'administration de la BDD

// ------------------- MODÈLE (Données et API) -------------------
const AdminModel = {
    // Configuration
    getCurrentHost: () => {
        return window.location.hostname;
    },
    
    API_URL: null, // Sera initialisé dans init()
    token: null,   // Sera initialisé dans init()
    userData: null, // Sera initialisé dans init()
    
    init() {
        this.API_URL = `http://${this.getCurrentHost()}:18000/api`;
        this.token = localStorage.getItem('token');
        this.userData = JSON.parse(localStorage.getItem('userData') || '{}');
        console.log("Données utilisateur:", this.userData);
        
        return this;
    },
    
    // API Methods
    async testDBConnection() {
        try {
            const response = await fetch(`${this.API_URL}/db/test`, {
                headers: {
                    'x-auth-token': this.token
                }
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors du test de connexion:', error);
            throw error;
        }
    },
    
    async createBackup() {
        try {
            const response = await fetch(`${this.API_URL}/db/backup`, {
                method: 'POST',
                headers: {
                    'x-auth-token': this.token
                }
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors de la création de la sauvegarde:', error);
            throw error;
        }
    },
    
    async getBackups() {
        try {
            const response = await fetch(`${this.API_URL}/db/backups`, {
                headers: {
                    'x-auth-token': this.token
                }
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors du chargement des sauvegardes:', error);
            throw error;
        }
    },
    
    async restoreBackup(backupId) {
        try {
            const response = await fetch(`${this.API_URL}/db/backups/${backupId}/restore`, {
                method: 'POST',
                headers: {
                    'x-auth-token': this.token
                }
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors de la restauration:', error);
            throw error;
        }
    },
    
    // Méthode pour récupérer les utilisateurs
    async getUsers() {
        try {
            const response = await fetch(`${this.API_URL}/admin/users`, {
                headers: {
                    'x-auth-token': this.token
                }
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors du chargement des utilisateurs:', error);
            throw error;
        }
    },
    
    // Méthode pour récupérer les événements
    async getEvents() {
        try {
            const response = await fetch(`${this.API_URL}/admin/events`, {
                headers: {
                    'x-auth-token': this.token
                }
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors du chargement des événements:', error);
            throw error;
        }
    },
    
    // Méthode pour récupérer les participants
    async getParticipants() {
        try {
            const response = await fetch(`${this.API_URL}/admin/participants`, {
                headers: {
                    'x-auth-token': this.token
                }
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors du chargement des participants:', error);
            throw error;
        }
    },
    
    // Méthode pour créer un utilisateur
    async createUser(userData) {
        try {
            const response = await fetch(`${this.API_URL}/admin/create-user`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': this.token
                },
                body: JSON.stringify(userData)
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors de la création de l\'utilisateur:', error);
            throw error;
        }
    },
    
    // Méthode pour créer un événement
    async createEvent(eventData) {
        try {
            const response = await fetch(`${this.API_URL}/admin/create-event`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-auth-token': this.token
                },
                body: JSON.stringify(eventData)
            });
            
            return await response.json();
        } catch (error) {
            console.error('Erreur lors de la création de l\'événement:', error);
            throw error;
        }
    },
    
    // Authentication
    isAdmin() {
        try {
            // Tenter de décoder le token JWT
            const tokenParts = this.token.split('.');
            if (tokenParts.length === 3) {
                const payload = JSON.parse(atob(tokenParts[1]));
                console.log("Token payload:", payload);
                
                // Vérifier les différentes façons dont "admin" pourrait être stocké
                return (
                    (payload.user && payload.user.admin === 1) || 
                    (this.userData.admin === 1) || 
                    (this.userData.role === 'admin')
                );
            }
            return false;
        } catch (error) {
            console.error("Erreur lors de la vérification des droits admin:", error);
            return false;
        }
    }
};

// ------------------- VUE (Affichage) -------------------
const AdminView = {
    elements: {
        debugResult: null,
        backupList: null,
        usersData: null,
        eventsData: null,
        participantsData: null,
        tabs: null,
        tabContents: null
    },
    
    init() {
        // Initialiser les références aux éléments DOM
        this.elements.debugResult = document.getElementById('debug-result');
        this.elements.backupList = document.getElementById('backup-list');
        this.elements.usersData = document.getElementById('users-data');
        this.elements.eventsData = document.getElementById('events-data');
        this.elements.participantsData = document.getElementById('participants-data');
        this.elements.tabs = document.querySelectorAll('.tab');
        this.elements.tabContents = document.querySelectorAll('.tab-content');
        
        // Initialiser la gestion des onglets
        this.initTabs();
        
        return this;
    },
    
    initTabs() {
        this.elements.tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // Retirer la classe active de tous les onglets
                this.elements.tabs.forEach(t => t.classList.remove('active'));
                
                // Ajouter la classe active à l'onglet cliqué
                tab.classList.add('active');
                
                // Masquer tous les contenus d'onglets
                this.elements.tabContents.forEach(content => {
                    content.classList.remove('active');
                });
                
                // Afficher le contenu correspondant à l'onglet
                const tabId = tab.getAttribute('data-tab');
                document.getElementById(tabId).classList.add('active');
            });
        });
    },
    
    showConnectionResult(success, message) {
        this.elements.debugResult.innerHTML = success
            ? `<div class="success">${message}</div>`
            : `<div class="error">${message}</div>`;
    },
    
    showBackups(backups) {
        if (!Array.isArray(backups)) {
            this.elements.backupList.innerHTML = '<div class="error">Format de données incorrect</div>';
            return;
        }
        
        if (backups.length === 0) {
            this.elements.backupList.innerHTML = '<p>Aucune sauvegarde trouvée</p>';
            return;
        }
        
        let html = '';
        
        backups.forEach(backup => {
            const date = new Date(backup.date);
            const size = this.formatFileSize(backup.size);
            
            html += `
                <div class="backup-item">
                    <span class="backup-date">${date.toLocaleString()}</span>
                    <span class="file-size">${size}</span>
                    <button class="restore-btn" data-backup-id="${backup.id}">Restaurer</button>
                </div>
            `;
        });
        
        this.elements.backupList.innerHTML = html;
    },
    
    showUsers(users) {
        if (!Array.isArray(users)) {
            this.elements.usersData.innerHTML = '<div class="error">Format de données incorrect</div>';
            return;
        }
        
        if (users.length === 0) {
            this.elements.usersData.innerHTML = '<p>Aucun utilisateur trouvé</p>';
            return;
        }
        
        let html = '<table>';
        html += `
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Nom</th>
                    <th>Email</th>
                    <th>Admin</th>
                    <th>Organisateur</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
        `;
        
        users.forEach(user => {
            html += `
                <tr>
                    <td>${user.id}</td>
                    <td>${user.firstName} ${user.lastName}</td>
                    <td>${user.email}</td>
                    <td>${user.admin ? 'Oui' : 'Non'}</td>
                    <td>${user.organizer ? 'Oui' : 'Non'}</td>
                    <td>
                        <button class="edit-user-btn" data-user-id="${user.id}">Modifier</button>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        this.elements.usersData.innerHTML = html;
    },
    
    showEvents(events) {
        if (!Array.isArray(events)) {
            this.elements.eventsData.innerHTML = '<div class="error">Format de données incorrect</div>';
            return;
        }
        
        if (events.length === 0) {
            this.elements.eventsData.innerHTML = '<p>Aucun événement trouvé</p>';
            return;
        }
        
        let html = '<table>';
        html += `
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Titre</th>
                    <th>Date</th>
                    <th>Lieu</th>
                    <th>Difficulté</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
        `;
        
        events.forEach(event => {
            const eventDate = new Date(event.date).toLocaleString();
            html += `
                <tr>
                    <td>${event.id}</td>
                    <td>${event.title || event.titre}</td>
                    <td>${eventDate}</td>
                    <td>${event.location || event.lieu || '-'}</td>
                    <td>${event.difficulty || event.difficulte || '-'}</td>
                    <td>
                        <button class="edit-event-btn" data-event-id="${event.id}">Modifier</button>
                        <button class="view-participants-btn" data-event-id="${event.id}">Participants</button>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        this.elements.eventsData.innerHTML = html;
    },
    
    showParticipants(participants) {
        if (!Array.isArray(participants)) {
            this.elements.participantsData.innerHTML = '<div class="error">Format de données incorrect</div>';
            return;
        }
        
        if (participants.length === 0) {
            this.elements.participantsData.innerHTML = '<p>Aucun participant trouvé</p>';
            return;
        }
        
        let html = '<table>';
        html += `
            <thead>
                <tr>
                    <th>Utilisateur</th>
                    <th>Événement</th>
                    <th>Statut</th>
                    <th>Date d'inscription</th>
                </tr>
            </thead>
            <tbody>
        `;
        
        participants.forEach(participant => {
            const registeredDate = new Date(participant.registeredAt).toLocaleString();
            html += `
                <tr>
                    <td>${participant.userId}</td>
                    <td>${participant.eventId}</td>
                    <td>${participant.status}</td>
                    <td>${registeredDate}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        this.elements.participantsData.innerHTML = html;
    },
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};

// ------------------- CONTRÔLEUR (Logique) -------------------
const AdminController = {
    model: null,
    view: null,
    
    init(model, view) {
        this.model = model;
        this.view = view;
        
        // Vérifier l'authentification
        this.checkAuth();
        
        // Initialiser les écouteurs d'événements
        this.initEventListeners();
        
        // Charger les données initiales
        this.loadInitialData();
        
        return this;
    },
    
    checkAuth() {
        if (!this.model.token) {
            window.location.href = '/views/index.html';
            return;
        }
        
        if (!this.model.isAdmin()) {
            localStorage.setItem('adminAccessError', 'Accès refusé. Vous devez être administrateur pour accéder à cette page.');
            window.location.href = '/views/index.html';
        }
    },
    
    initEventListeners() {
        // Test de connexion
        document.getElementById('test-connection-btn').addEventListener('click', () => {
            this.testConnection();
        });
        
        // Création de sauvegarde
        document.getElementById('create-backup-btn').addEventListener('click', () => {
            this.createBackup();
        });
        
        // Restauration de sauvegarde (délégation d'événement)
        document.getElementById('backup-list').addEventListener('click', (e) => {
            if (e.target.classList.contains('restore-btn')) {
                const backupId = e.target.getAttribute('data-backup-id');
                if (confirm('Êtes-vous sûr de vouloir restaurer cette sauvegarde ?')) {
                    this.restoreBackup(backupId);
                }
            }
        });
        
        // Actualisation des données
        document.getElementById('refresh-data').addEventListener('click', () => {
            this.loadInitialData();
        });
        
        // Gestion des formulaires
        const createEventForm = document.getElementById('create-event-form');
        if (createEventForm) {
            createEventForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleCreateEvent(e.target);
            });
        }
        
        const createUserForm = document.getElementById('create-user-form');
        if (createUserForm) {
            createUserForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleCreateUser(e.target);
            });
        }
        
        // Délégation d'événements pour les boutons d'action dans les tableaux
        document.getElementById('users-data').addEventListener('click', (e) => {
            if (e.target.classList.contains('edit-user-btn')) {
                const userId = e.target.getAttribute('data-user-id');
                // TODO: Implémenter l'édition d'utilisateur
                alert('Édition d\'utilisateur non implémentée pour l\'ID: ' + userId);
            }
        });
        
        document.getElementById('events-data').addEventListener('click', (e) => {
            if (e.target.classList.contains('edit-event-btn')) {
                const eventId = e.target.getAttribute('data-event-id');
                // TODO: Implémenter l'édition d'événement
                alert('Édition d\'événement non implémentée pour l\'ID: ' + eventId);
            } else if (e.target.classList.contains('view-participants-btn')) {
                const eventId = e.target.getAttribute('data-event-id');
                // TODO: Implémenter l'affichage des participants
                alert('Affichage des participants non implémenté pour l\'ID: ' + eventId);
            }
        });
    },
    
    loadInitialData() {
        // Mettre à jour le timestamp
        document.getElementById('timestamp').textContent = `Dernière actualisation: ${new Date().toLocaleString()}`;
        
        // Charger les backups, utilisateurs, événements et participants
        this.loadBackups();
        this.loadUsers();
        this.loadEvents();
        this.loadParticipants();
    },
    
    handleCreateUser(form) {
        const userData = {
            firstName: form.querySelector('#user-firstName').value,
            lastName: form.querySelector('#user-lastName').value,
            email: form.querySelector('#user-email').value,
            password: form.querySelector('#user-password').value,
            admin: form.querySelector('#user-admin').checked,
            organizer: form.querySelector('#user-organizer').checked
        };
        
        this.createUser(userData);
    },
    
    handleCreateEvent(form) {
        const eventData = {
            title: form.querySelector('#event-title').value,
            description: form.querySelector('#event-description').value,
            date: form.querySelector('#event-date').value,
            location: form.querySelector('#event-location').value,
            difficulty: form.querySelector('#event-difficulty').value,
            maxParticipants: form.querySelector('#event-max-participants').value
        };
        
        this.createEvent(eventData);
    },
    
    async testConnection() {
        try {
            const data = await this.model.testDBConnection();
            this.view.showConnectionResult(true, 'Connexion réussie à la base de données');
        } catch (error) {
            this.view.showConnectionResult(false, `Erreur: ${error.message}`);
        }
    },
    
    async createBackup() {
        try {
            const data = await this.model.createBackup();
            this.view.showConnectionResult(true, 'Sauvegarde créée avec succès');
            this.loadBackups(); // Recharger la liste
        } catch (error) {
            this.view.showConnectionResult(false, `Erreur: ${error.message}`);
        }
    },
    
    async loadBackups() {
        try {
            const backups = await this.model.getBackups();
            this.view.showBackups(backups);
        } catch (error) {
            this.view.showConnectionResult(false, `Erreur lors du chargement des sauvegardes: ${error.message}`);
        }
    },
    
    async restoreBackup(backupId) {
        try {
            const data = await this.model.restoreBackup(backupId);
            this.view.showConnectionResult(true, 'Sauvegarde restaurée avec succès');
        } catch (error) {
            this.view.showConnectionResult(false, `Erreur lors de la restauration: ${error.message}`);
        }
    },
    
    async loadUsers() {
        try {
            const users = await this.model.getUsers();
            this.view.showUsers(users);
        } catch (error) {
            console.error('Erreur lors du chargement des utilisateurs:', error);
            document.getElementById('users-data').innerHTML = `<div class="error">Erreur: ${error.message}</div>`;
        }
    },
    
    async loadEvents() {
        try {
            const events = await this.model.getEvents();
            this.view.showEvents(events);
        } catch (error) {
            console.error('Erreur lors du chargement des événements:', error);
            document.getElementById('events-data').innerHTML = `<div class="error">Erreur: ${error.message}</div>`;
        }
    },
    
    async loadParticipants() {
        try {
            const participants = await this.model.getParticipants();
            this.view.showParticipants(participants);
        } catch (error) {
            console.error('Erreur lors du chargement des participants:', error);
            document.getElementById('participants-data').innerHTML = `<div class="error">Erreur: ${error.message}</div>`;
        }
    },
    
    async createUser(userData) {
        try {
            const result = await this.model.createUser(userData);
            if (result.success) {
                document.getElementById('create-user-result').innerHTML = `<div class="success">${result.message}</div>`;
                document.getElementById('create-user-form').reset();
                this.loadUsers(); // Recharger la liste des utilisateurs
            } else {
                document.getElementById('create-user-result').innerHTML = `<div class="error">${result.message}</div>`;
            }
        } catch (error) {
            console.error('Erreur lors de la création de l\'utilisateur:', error);
            document.getElementById('create-user-result').innerHTML = `<div class="error">Erreur: ${error.message}</div>`;
        }
    },
    
    async createEvent(eventData) {
        try {
            const result = await this.model.createEvent(eventData);
            if (result.success) {
                document.getElementById('create-event-result').innerHTML = `<div class="success">${result.message}</div>`;
                document.getElementById('create-event-form').reset();
                this.loadEvents(); // Recharger la liste des événements
            } else {
                document.getElementById('create-event-result').innerHTML = `<div class="error">${result.message}</div>`;
            }
        } catch (error) {
            console.error('Erreur lors de la création de l\'événement:', error);
            document.getElementById('create-event-result').innerHTML = `<div class="error">Erreur: ${error.message}</div>`;
        }
    }
};

// Initialisation de l'application
window.addEventListener('DOMContentLoaded', () => {
    // Initialiser dans l'ordre: Modèle, Vue, puis Contrôleur
    const model = AdminModel.init();
    const view = AdminView.init();
    AdminController.init(model, view);
}); 