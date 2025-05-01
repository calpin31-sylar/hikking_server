// Admin Model - Functions for handling data operations

class AdminModel {
    constructor() {
        // Détecter l'URL actuelle pour faire fonctionner l'API sur tout appareil
        const getCurrentHost = () => {
            return window.location.hostname;
        };
        
        this.API_URL = `http://${getCurrentHost()}:18000/api`;
        this.token = localStorage.getItem('token');
    }

    // Fonction utilitaire pour les requêtes authentifiées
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
    }

    // Vérifier les droits d'administration
    async checkAdminRights() {
        try {
            if (!this.token) {
                localStorage.setItem('adminAccessError', 'Vous devez être connecté pour accéder à cette page.');
                window.location.href = '/index.html';
                return false;
            }
            
            const response = await this.fetchWithAuth(`${this.API_URL}/users/me`);
            
            if (!response.ok) {
                localStorage.setItem('adminAccessError', 'Erreur d\'authentification. Veuillez vous reconnecter.');
                window.location.href = '/index.html';
                return false;
            }
            
            const user = await response.json();
            
            if (!user.admin && !user.superAdmin && !user.organizer) {
                localStorage.setItem('adminAccessError', 'Accès refusé. Vous n\'avez pas les droits d\'administrateur ou d\'organisateur.');
                window.location.href = '/users.html';
                return false;
            } else {
                 console.log(user);
            }
            
            // Mettre à jour le localStorage avec les informations à jour de l'utilisateur
            try {
                let userInfo = {};
                const userInfoString = localStorage.getItem('userInfo');
                if (userInfoString) {
                    userInfo = JSON.parse(userInfoString);
                }
                
                userInfo.admin = user.admin === 1 || user.admin === true;
                userInfo.superAdmin = user.superAdmin === 1 || user.superAdmin === true;
                userInfo.organizer = user.organizer === 1 || user.organizer === true;
                
                localStorage.setItem('userInfo', JSON.stringify(userInfo));
            } catch (error) {
                console.error('Error updating user info in localStorage:', error);
            }
            
            return { 
                success: true, 
                superAdmin: user.superAdmin, 
                admin: user.admin, 
                organizer: user.organizer 
            };
        } catch (error) {
            console.error('Error checking admin rights:', error);
            localStorage.setItem('adminAccessError', 'Une erreur est survenue. Veuillez réessayer.');
            window.location.href = '/index.html';
            return false;
        }
    }

    // Vérifier si l'utilisateur est un super admin
    async checkSuperAdmin() {
        try {
            // Essayer d'abord avec les données mises en cache
            const userInfoString = localStorage.getItem('userInfo');
            if (userInfoString) {
                try {
                    const userInfo = JSON.parse(userInfoString);
                    if (userInfo.superAdmin === true) {
                        return true;
                    }
                } catch (error) {
                    console.error('Error parsing user info from localStorage:', error);
                }
            }

            // Si on n'a pas trouvé de superAdmin dans le localStorage, on vérifie via l'API
            if (this.token) {
                const response = await this.fetchWithAuth(`${this.API_URL}/users/me`);
                
                if (response.ok) {
                    const user = await response.json();
                    
                    // Mettre à jour le localStorage avec les informations à jour
                    const updatedUserInfo = {
                        ...JSON.parse(userInfoString || '{}'),
                        superAdmin: user.superAdmin
                    };
                    localStorage.setItem('userInfo', JSON.stringify(updatedUserInfo));
                    
                    return user.superAdmin === true;
                }
            }
            
            return false;
        } catch (error) {
            console.error('Error checking superAdmin status:', error);
            return false;
        }
    }

    // Récupérer les utilisateurs
    async fetchUsers() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/users`);
            if (!response.ok) throw new Error(`Erreur lors du chargement des utilisateurs: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('Error fetching users:', error);
            throw error;
        }
    }

    // Récupérer les participants
    async fetchParticipants() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/participants`);
            if (!response.ok) throw new Error(`Erreur lors du chargement des participants: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('Error fetching participants:', error);
            throw error;
        }
    }

    // Récupérer les événements/randonnées avec filtres
    async fetchEvents(filters = {}) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/events`);
            if (!response.ok) throw new Error(`Erreur lors du chargement des randonnées: ${response.statusText}`);
            let events = await response.json();
            
            // Appliquer les filtres
            if (filters.year || filters.month) {
                events = events.filter(event => {
                    if (!event.date) return false;
                    
                    const eventDate = new Date(event.date);
                    const eventYear = eventDate.getFullYear();
                    const eventMonth = eventDate.getMonth();
                    
                    // Filtrer par année si spécifié
                    if (filters.year && eventYear != filters.year) {
                        return false;
                    }
                    
                    // Filtrer par mois si spécifié
                    if (filters.month !== undefined && filters.month !== '' && eventMonth != filters.month) {
                        return false;
                    }
                    
                    return true;
                });
            }
            
            return events;
        } catch (error) {
            console.error('Error fetching events:', error);
            throw error;
        }
    }

    // Récupérer les participants d'un événement
    async fetchEventParticipants(eventId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/events/${eventId}/participants`);
            
            if (!response.ok) {
                throw new Error(`Erreur: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching event participants:', error);
            throw error;
        }
    }

    // Récupérer un événement pour édition
    async fetchEventForEdit(eventId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/events/${eventId}`);
            if (!response.ok) throw new Error(`Erreur lors du chargement de l'événement: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('Error fetching event for edit:', error);
            throw error;
        }
    }

    // Mettre à jour un événement
    async updateEvent(eventId, eventData) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/events/${eventId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(eventData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error updating event:', error);
            throw error;
        }
    }

    // Créer un événement
    async createEvent(eventData) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/events`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(eventData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error creating event:', error);
            throw error;
        }
    }

    // Récupérer les séjours avec filtres
    async fetchSejours(filters = {}) {
        try {
            // Construire l'URL avec les filtres
            let url = `${this.API_URL}/sejours`;
            const params = new URLSearchParams();
        
            if (filters.dateDebut) params.append('dateDebut', filters.dateDebut);
            if (filters.dateFin) params.append('dateFin', filters.dateFin);
            if (filters.lieu) params.append('lieu', filters.lieu);
            
            if (params.toString()) {
                url += `?${params.toString()}`;
            }
            
            const response = await this.fetchWithAuth(url);
            
            if (!response.ok) {
                throw new Error(`Erreur lors du chargement des séjours: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching sejours:', error);
            throw error;
        }
    }

    // Récupérer un séjour pour édition
    async fetchSejourForEdit(sejourId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/sejours/${sejourId}`);
            
            if (!response.ok) {
                throw new Error(`Erreur lors de la récupération du séjour: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching sejour for edit:', error);
            throw error;
        }
    }

    // Sauvegarder un séjour (création ou mise à jour)
    async saveSejour(formData) {
        try {
            const sejourId = formData.get('id');
            const isUpdate = sejourId && sejourId.trim() !== '';
            
            // Construire l'URL et la méthode en fonction de l'opération
            const url = isUpdate ? `${this.API_URL}/sejours/${sejourId}` : `${this.API_URL}/sejours`;
            const method = isUpdate ? 'PUT' : 'POST';
            
            const response = await this.fetchWithAuth(url, {
                method: method,
                body: formData
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error saving sejour:', error);
            throw error;
        }
    }

    // Supprimer un séjour
    async deleteSejour(sejourId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/sejours/${sejourId}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error deleting sejour:', error);
            throw error;
        }
    }

    // Récupérer les activités avec filtres
    async fetchActivites(filters = {}) {
        try {
            // Construire l'URL avec les filtres
            let url = `${this.API_URL}/activites`;
            const params = new URLSearchParams();
            
            if (filters.type) params.append('type', filters.type);
            if (filters.dateDebut) params.append('dateFrom', filters.dateDebut);
            if (filters.actif !== undefined) params.append('actif', filters.actif);
            
            if (params.toString()) {
                url += `?${params.toString()}`;
            }
            
            const response = await this.fetchWithAuth(url);
            
            if (!response.ok) {
                throw new Error(`Erreur lors du chargement des activités: ${response.statusText}`);
            }
            
            const data = await response.json();
            
            // S'assurer que les données sont un tableau
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error('Error fetching activites:', error);
            throw error;
        }
    }

    // Récupérer une activité pour édition
    async fetchActiviteForEdit(activiteId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/activites/${activiteId}`);
            
            if (!response.ok) {
                throw new Error(`Erreur lors de la récupération de l'activité: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching activite for edit:', error);
            throw error;
        }
    }

    // Créer une nouvelle activité
    async createActivite(activiteData) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/activites`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(activiteData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error creating activite:', error);
            throw error;
        }
    }

    // Mettre à jour une activité
    async updateActivite(activiteId, activiteData) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/activites/${activiteId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(activiteData)
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error updating activite:', error);
            throw error;
        }
    }

    // Supprimer une activité
    async deleteActivite(activiteId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/activites/${activiteId}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error deleting activite:', error);
            throw error;
        }
    }

    // Basculer l'état actif d'une activité
    async toggleActivite(activiteId) {
        try {
            // D'abord récupérer l'activité actuelle
            const activite = await this.fetchActiviteForEdit(activiteId);
            
            // Inverser l'état actif
            const newState = !activite.actif;
            
            // Mettre à jour l'activité
            return await this.updateActivite(activiteId, {
                ...activite,
                actif: newState
            });
        } catch (error) {
            console.error('Error toggling activite:', error);
            throw error;
        }
    }

    // Récupérer les participants d'une activité
    async fetchActivityParticipants(activityId) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/activites/${activityId}/participants`);
            
            if (!response.ok) {
                throw new Error(`Erreur lors de la récupération des participants: ${response.statusText}`);
            }
            console.log(response);
            return await response.json();
        } catch (error) {
            console.error('Error fetching activity participants:', error);
            throw error;
        }
    }

    // Exécuter une requête SQL personnalisée
    async executeQuery(query) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/query`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ query })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || response.statusText);
            }
            
            return data;
        } catch (error) {
            console.error('Error executing query:', error);
            throw error;
        }
    }

    // Tester la connexion à la base de données
    async testDbConnection() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/test-connection`);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || response.statusText);
            }
            
            return data;
        } catch (error) {
            console.error('Error testing connection:', error);
            throw error;
        }
    }

    // Vérifier l'intégrité de la base de données
    async testDbIntegrity() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/integrity`);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || response.statusText);
            }
            
            return data;
        } catch (error) {
            console.error('Error checking integrity:', error);
            throw error;
        }
    }

    // Récupérer les erreurs de la base de données
    async fetchDbErrors() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/errors`);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || response.statusText);
            }
            
            return data;
        } catch (error) {
            console.error('Error fetching errors:', error);
            throw error;
        }
    }

    // Créer une sauvegarde de la base de données
    async createBackup() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/backup`);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || response.statusText);
            }
            
            return data;
        } catch (error) {
            console.error('Error creating backup:', error);
            throw error;
        }
    }

    // Récupérer la liste des sauvegardes
    async fetchBackups() {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/backups`);
            
            if (!response.ok) {
                throw new Error(`Erreur lors du chargement des sauvegardes: ${response.statusText}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching backups:', error);
            throw error;
        }
    }

    // Restaurer une sauvegarde
    async restoreBackup(filename) {
        try {
            const response = await this.fetchWithAuth(`${this.API_URL}/admin/db/restore`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ filename })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || response.statusText);
            }
            
            return data;
        } catch (error) {
            console.error('Error restoring backup:', error);
            throw error;
        }
    }

    // Déconnexion
    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('userInfo');
        window.location.href = '/index.html';
    }

    // Delete/unregister a participant
    async deleteParticipant(activityId, userId) {
        if (!activityId || !userId) {
            throw new Error('Les IDs de l\'activité et de l\'utilisateur sont requis');
        }
        
        try {
            console.log(`Making API call to unregister user ${userId} from activity ${activityId}`);
            
            // Try to find the correct API endpoint
            let endpoint = `${this.API_URL}/activites/${activityId}/unregister`;
            
            const response = await this.fetchWithAuth(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: userId
                })
            });
            
            console.log('Unregister response status:', response.status);
            
            if (!response.ok) {
                let errorMessage = `Erreur HTTP: ${response.status}`;
                try {
                    const errorData = await response.json();
                    console.error('Error response:', errorData);
                    errorMessage = errorData.message || errorMessage;
                } catch (jsonError) {
                    console.error('Error parsing error response:', jsonError);
                }
                throw new Error(errorMessage);
            }
            
            return { success: true, message: 'Participant supprimé avec succès' };
        } catch (error) {
            console.error(`Error deleting participant (activityId=${activityId}, userId=${userId}):`, error);
            throw error;
        }
    }

    // Add a participant to an activity
    async addParticipant(activityId, userId) {
        try {
            console.log(`Making API call to register user ${userId} to activity ${activityId}`);
            
            const response = await this.fetchWithAuth(`${this.API_URL}/activites/${activityId}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: userId
                })
            });
            
            console.log('Register response status:', response.status);
            
            if (!response.ok) {
                const errorData = await response.json();
                console.error('Error response:', errorData);
                throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error(`Error adding participant (activityId=${activityId}, userId=${userId}):`, error);
            throw error;
        }
    }
}

// Export the model
//const adminModel = new AdminModel(); 
