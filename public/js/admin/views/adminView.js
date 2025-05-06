// Admin View - Functions for rendering UI components

class AdminView {
    constructor() {
        this.tabs = document.querySelectorAll('.tab');
        this.tabContents = document.querySelectorAll('.tab-content');
        this.timestampEl = document.getElementById('timestamp');
    }

    // Update timestamp display
    updateTimestamp() {
        const now = new Date();
        this.timestampEl.textContent = `Dernière actualisation: ${now.toLocaleString()}`;
    }

    // Switch tabs
    activateTab(tabId) {
        // Remove active class from all tabs and contents
        this.tabs.forEach(t => t.classList.remove('active'));
        this.tabContents.forEach(c => c.classList.remove('active'));
        
        // Add active class to clicked tab and corresponding content
        const tab = document.querySelector(`.tab[data-tab="${tabId}"]`);
        if (tab) {
            tab.classList.add('active');
            const content = document.getElementById(tabId);
            if (content) {
                content.classList.add('active');
            }
        }
    }

    // Display users in a table
    displayUsers(users) {
        const usersData = document.getElementById('users-data');
        
        if (users.length === 0) {
            usersData.innerHTML = '<p>Aucun utilisateur trouvé.</p>';
            return;
        }
        
        let html = '<table>';
        html += '<tr><th>ID</th><th>Email</th><th>Prénom</th><th>Nom</th><th>Vérifié</th><th>Admin</th><th>Super Admin</th><th>Organisateur</th><th>Code</th><th>Photo</th><th>Date Création</th><th>Actions</th></tr>';
        
        users.forEach(user => {
            html += `<tr>
                <td>${user.id}</td>
                <td>${user.email}</td>
                <td>${user.firstName}</td>
                <td>${user.lastName}</td>
                <td>${user.isVerified ? 'Oui' : 'Non'}</td>
                <td>${user.admin ? 'Oui' : 'Non'}</td>
                <td>${user.superAdmin ? 'Oui' : 'Non'}</td>
                <td>
                    <label class="switch">
                        <input type="checkbox" class="organizer-toggle" data-email="${user.email}" ${user.organizer ? 'checked' : ''}>
                        <span class="slider round"></span>
                    </label>
                </td>
                <td>${user.verificationCode || '-'}</td>
                <td>${user.profilePicture ? '<img src="/uploads/' + user.profilePicture + '" width="50">' : '-'}</td>
                <td>${new Date(user.createdAt).toLocaleString()}</td>
                <td>
                    <button class="change-password-btn" data-email="${user.email}">Changer MdP</button>
                </td>
            </tr>`;
        });
        
        html += '</table>';
        usersData.innerHTML = html;
    }

    // Display events in a table
    displayEvents(events) {
        const eventsData = document.getElementById('events-data');
        
        if (!events || events.length === 0) {
            eventsData.innerHTML = '<p>Aucune randonnée trouvée.</p>';
            return;
        }
        
        let html = '<table>';
        html += '<tr><th>ID</th><th>Nom</th><th>Lieu</th><th>Point de départ</th><th>Date</th><th>Durée (h)</th><th>Difficulté</th><th>Créé par</th><th>Date Création</th><th>Actions</th></tr>';
        
        events.forEach(event => {
            const eventDate = event.date ? new Date(event.date) : null;
            const eventCreatedAt = event.createdAt ? new Date(event.createdAt) : null;
            
            html += `<tr>
                <td>${event.id || '-'}</td>
                <td>${event.name || '-'}</td>
                <td>${event.location || '-'}</td>
                <td>${event.startPoint || '-'}</td>
                <td>${eventDate ? eventDate.toLocaleString() : '-'}</td>
                <td>${event.duration || '-'}</td>
                <td>${event.difficulty || '-'}</td>
                <td>${event.createdBy || '-'}</td>
                <td>${eventCreatedAt ? eventCreatedAt.toLocaleString() : '-'}</td>
                <td>
                    <button class="view-participants-btn" data-event-id="${event.id}" data-event-name="${event.name || 'Sans nom'}">Voir participants</button>
                    <button class="notify-event-btn" data-event-id="${event.id}" data-event-name="${event.name || 'Sans nom'}">Envoyer notification</button>
                    <button class="edit-event-btn" data-event-id="${event.id}">Modifier</button>
                </td>
            </tr>`;
        });
        
        html += '</table>';
        eventsData.innerHTML = html;
    }

    // Display participants
    displayParticipants(participants) {
        const participantsData = document.getElementById('participants-data');
        
        if (participants.length === 0) {
            participantsData.innerHTML = '<p>Aucun participant trouvé.</p>';
            return;
        }
        
        let html = '<table>';
        html += '<tr><th>Activité</th><th>Participant</th><th>Statut</th><th>Date Inscription</th></tr>';
        
        participants.forEach(participant => {
            let statusHtml = participant.status;
            // Ajouter des couleurs au statut pour une meilleure visibilité
            if (participant.status === 'registered') {
                statusHtml = '<span style="color: green; font-weight: bold;">Inscrit</span>';
            } else if (participant.status === 'canceled') {
                statusHtml = '<span style="color: red; font-weight: bold;">Annulé</span>';
            } else if (participant.status === 'attended') {
                statusHtml = '<span style="color: blue; font-weight: bold;">Présent</span>';
            }
            
            html += `<tr>
                <td>${participant.id}</td>
                <td>${participant.userId}</td>
                <td>${participant.eventId}</td>
                <td>${statusHtml}</td>
                <td>${new Date(participant.registeredAt).toLocaleString()}</td>
            </tr>`;
        });
        
        html += '</table>';
        participantsData.innerHTML = html;
    }

    // Display event participants
    displayEventParticipants(participants, eventName, eventId) {
        const participantsContainer = document.getElementById('event-participants-container');
        const participantsTitle = document.getElementById('event-participants-title');
        const participantsData = document.getElementById('event-participants-data');
        const eventsData = document.getElementById('events-data');
        
        participantsTitle.textContent = `Participants pour l'événement: ${eventName} (ID: ${eventId})`;
        
        if (!participants || participants.length === 0) {
            participantsData.innerHTML = '<p>Aucun participant inscrit à cet événement.</p>';
            participantsContainer.style.display = 'block';
            eventsData.style.display = 'none';
            return;
        }
        
        // Afficher les participants dans un tableau
        let html = `
            <table>
                <thead>
                    <tr>
                        <th>Nom</th>
                        <th>Email</th>
                        <th>Statut</th>
                        <th>Date d'inscription</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        participants.forEach(participant => {
            let statusStyle = '';
            if (participant.status === 'registered') {
                statusStyle = 'color: green; font-weight: bold;';
            } else if (participant.status === 'canceled') {
                statusStyle = 'color: red; font-weight: bold;';
            } else if (participant.status === 'attended') {
                statusStyle = 'color: blue; font-weight: bold;';
            }
            
            html += `
                <tr>
                    <td>${participant.firstName} ${participant.lastName}</td>
                    <td>${participant.email || 'Non disponible'}</td>
                    <td style="${statusStyle}">${participant.status === 'registered' ? 'Inscrit' : participant.status === 'canceled' ? 'Annulé' : participant.status}</td>
                    <td>${new Date(participant.registeredAt).toLocaleString()}</td>
                </tr>
            `;
        });
        
        html += `
                </tbody>
            </table>
            <button id="back-to-events-btn" class="refresh-btn" style="margin-top: 15px;">Retour à la liste des événements</button>
        `;
        
        participantsData.innerHTML = html;
        
        // Afficher le conteneur de participants et masquer la liste des événements
        participantsContainer.style.display = 'block';
        eventsData.style.display = 'none';
    }

    // Display séjours
    displaySejours(sejours) {
        const sejoursData = document.getElementById('sejours-data');
        
        if (sejours.length === 0) {
            sejoursData.innerHTML = '<p>Aucun séjour trouvé.</p>';
            return;
        }
        
        let html = '<table>';
        html += '<tr><th>ID</th><th>Titre</th><th>Lieu</th><th>Jours</th><th>Date Début</th><th>Date Fin</th><th>Document</th><th>Date Création</th><th>Actions</th></tr>';
        
        sejours.forEach(sejour => {
            // Formater les dates
            const dateDebut = sejour.dateDebut ? new Date(sejour.dateDebut).toLocaleDateString() : '-';
            const dateFin = sejour.dateFin ? new Date(sejour.dateFin).toLocaleDateString() : '-';
            const createdAt = sejour.createdAt ? new Date(sejour.createdAt).toLocaleString() : '-';
            
            // Formater l'affichage du document
            const documentHtml = sejour.document 
                ? `<a href="${API_URL}/sejours/document/${sejour.id}" target="_blank">Télécharger</a>` 
                : '-';
            
            html += `<tr>
                <td>${sejour.id}</td>
                <td>${sejour.titre || '-'}</td>
                <td>${sejour.lieu || '-'}</td>
                <td>${sejour.nbjour || '-'}</td>
                <td>${dateDebut}</td>
                <td>${dateFin}</td>
                <td>${documentHtml}</td>
                <td>${createdAt}</td>
                <td>
                    <button class="edit-sejour-btn" data-sejour-id="${sejour.id}">Modifier</button>
                    <button class="delete-sejour-btn" data-sejour-id="${sejour.id}">Supprimer</button>
                </td>
            </tr>`;
        });
        
        html += '</table>';
        sejoursData.innerHTML = html;
    }

    // Display activités
    displayActivites(activites) {
        const activitesData = document.getElementById('activites-data');
        
        // Vérifier si activites est un tableau
        if (!activites) {
            activitesData.innerHTML = '<p class="error">Erreur: données non reçues</p>';
                return;
            }
            
        if (!Array.isArray(activites)) {
            console.error('Les activités reçues ne sont pas un tableau:', activites);
            activitesData.innerHTML = '<p class="error">Erreur: format de données incorrect</p>';
            return;
        }
        
        if (activites.length === 0) {
            activitesData.innerHTML = '<p>Aucune activité trouvée.</p>';
            return;
        }
            
        let html = '<table>';
        html += '<tr><th>ID</th><th>Titre</th><th>Type</th><th>Référence</th><th>Date Activation</th><th>Actif</th><th>Date Création</th><th>Actions</th></tr>';
        
        activites.forEach(activite => {
            // Formater les dates
            const dateActivation = activite.date_activation ? new Date(activite.date_activation).toLocaleDateString() : '-';
            const createdAt = activite.createdAt ? new Date(activite.createdAt).toLocaleString() : '-';
            
            // Formater l'affichage du statut actif
            const actifHtml = activite.actif 
                ? '<span style="color: green; font-weight: bold;">Oui</span>' 
                : '<span style="color: red; font-weight: bold;">Non</span>';
            
            html += `<tr>
                <td>${activite.id}</td>
                <td>${activite.titre || '-'}</td>
                <td>${activite.type || '-'}</td>
                <td>${activite.id_reference || '-'}</td>
                <td>${dateActivation}</td>
                <td>${actifHtml}</td>
                <td>${createdAt}</td>
                <td>
                    <button class="edit-activite-btn" data-activite-id="${activite.id}">Modifier</button>
                    <button class="delete-activite-btn" data-activite-id="${activite.id}">Supprimer</button>
                    <button class="toggle-activite-btn" data-activite-id="${activite.id}">${activite.actif ? 'Désactiver' : 'Activer'}</button>
                </td>
            </tr>`;
        });
        
        html += '</table>';
        activitesData.innerHTML = html;
    }

    // Populate activités select box
    populateActivitesSelect(activites) {
        const selectElement = document.getElementById('activite-select');
        
        // Conserver uniquement l'option par défaut
        selectElement.innerHTML = '<option value="">Sélectionner une activité</option>';
        
        // Ajouter les activités au sélecteur
        if (Array.isArray(activites) && activites.length > 0) {
            activites.forEach(activite => {
                if (activite.actif === 1) { 
                const option = document.createElement('option');
                option.value = activite.id;
                option.textContent = `${activite.id} - ${activite.titre} (${activite.type})`;
                selectElement.appendChild(option);
                }
            });
        } else {
            const option = document.createElement('option');
            option.disabled = true;
            option.textContent = 'Aucune activité disponible ou activité non active';
            selectElement.appendChild(option);
        }
    }

    // Initialize year options for the filter
    initYearOptions() {
        const yearSelect = document.getElementById('filter-year');
        // Vider les options existantes sauf la première
        while (yearSelect.options.length > 1) {
            yearSelect.remove(1);
        }
        
        // Ajouter les années de 2020 à l'année actuelle
        const currentYear = new Date().getFullYear();
        for (let year = currentYear; year >= 2020; year--) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            yearSelect.appendChild(option);
        }
    }

    // Show error message
    showError(elementId, message) {
        const element = document.getElementById(elementId);
        if (element) {
            element.innerHTML = `<div class="error">${message}</div>`;
        }
    }

    // Show success message
    showSuccess(elementId, message) {
        const element = document.getElementById(elementId);
        if (element) {
            element.innerHTML = `<div class="success">${message}</div>`;
        }
    }

    // Show modal
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';
        }
    }

    // Hide modal
    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
        }
    }

    // Display participants for a specific activity
    displayActivityParticipants(participants) {
        const container = document.getElementById('participants-data');
        
        if (!participants || participants.length === 0) {
            container.innerHTML = '<p>Aucun participant trouvé pour cette activité.</p>';
            return;
        }
        
        console.log('Participants data:', participants);
        
        // Ajouter le nombre total de participants
        const nombreTotal = participants.length;
        
        let html = `
            <div class="nombre-total" style="margin-bottom: 15px; font-weight: bold; font-size: 16px;">
                Nombre total de participants: ${nombreTotal}
            </div>
            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Nom</th>
                            <th>Prénom</th>
                            <th>Email</th>
                            <th>Statut</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        participants.forEach(participant => {
            console.log('Processing participant:', participant);
            
            let statusText = '';
            switch (participant.status) {
                case 'registered':
                    statusText = 'Inscrit';
                    break;
                case 'attended':
                    statusText = 'Présent';
                    break;
                case 'canceled':
                    statusText = 'Annulé';
                    break;
                default:
                    statusText = participant.status || 'Inconnu';
            }
            
            // Make sure we use the correct property for user ID
            const userId = participant.userId || participant.user_id || participant.id;
            
            html += `
                <tr>
                    <td>${participant.lastName || ''}</td>
                    <td>${participant.firstName || ''}</td>
                    <td>${participant.email || ''}</td>
                    <td>${statusText}</td>
                    <td>
                        <button class="delete-participant-btn" data-participant-id="${userId}" data-name="${participant.firstName || ''} ${participant.lastName || ''}">Supprimer</button>
                    </td>
                </tr>
            `;
        });
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
        
        container.innerHTML = html;
    }
}

// Export the instance
//const adminView = new AdminView(); 