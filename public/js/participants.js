// Gestionnaire d'événements pour le chargement de l'onglet participants
document.querySelector('.tab[data-tab="participants"]').addEventListener('click', () => {
    loadActivitesList();
});

// Gestionnaire d'événement pour le bouton de chargement des participants
document.getElementById('load-participants-btn').addEventListener('click', () => {
    const activiteId = document.getElementById('activite-select').value;
    if (activiteId) {
        fetchActiviteParticipants(activiteId);
    } else {
        alert('Veuillez sélectionner une activité');
    }
});

// Charger la liste des activités pour le sélecteur
async function loadActivitesList() {
    try {
        const response = await fetch(`${API_URL}/activites`, {
            headers: {
                'x-auth-token': token
            }
        });
        
        if (!response.ok) {
            throw new Error(`Erreur lors du chargement des activités: ${response.statusText}`);
        }
        
        const activites = await response.json();
        
        // Remplir le sélecteur d'activités
        const selectElement = document.getElementById('activite-select');
        
        // Conserver uniquement l'option par défaut
        selectElement.innerHTML = '<option value="">Sélectionner une activité</option>';
        
        // Ajouter les activités au sélecteur
        if (Array.isArray(activites) && activites.length > 0) {
            activites.forEach(activite => {
                const option = document.createElement('option');
                option.value = activite.id;
                option.textContent = `${activite.id} - ${activite.titre} (${activite.type})`;
                selectElement.appendChild(option);
            });
        } else {
            const option = document.createElement('option');
            option.disabled = true;
            option.textContent = 'Aucune activité disponible';
            selectElement.appendChild(option);
        }
    } catch (error) {
        console.error('Erreur lors du chargement des activités:', error);
        alert(`Erreur: ${error.message}`);
    }
}

// Récupérer et afficher les participants d'une activité
async function fetchActiviteParticipants(activiteId) {
    try {
        document.getElementById('participants-data').innerHTML = '<p>Chargement des participants...</p>';
        
        const response = await fetch(`${API_URL}/activites/${activiteId}/participants`, {
            headers: {
                'x-auth-token': token
            }
        });
        
        if (!response.ok) {
            throw new Error(`Erreur lors du chargement des participants: ${response.statusText}`);
        }
        
        const participants = await response.json();
        displayActiviteParticipants(participants, activiteId);
    } catch (error) {
        console.error('Erreur lors du chargement des participants:', error);
        document.getElementById('participants-data').innerHTML = `<div class="error">${error.message}</div>`;
    }
}

// Afficher les participants dans un tableau
function displayActiviteParticipants(participants, activiteId) {
    const participantsData = document.getElementById('participants-data');
    
    // Récupérer le titre de l'activité sélectionnée
    const activiteSelect = document.getElementById('activite-select');
    const activiteOption = activiteSelect.options[activiteSelect.selectedIndex];
    const activiteTitle = activiteOption ? activiteOption.textContent : `Activité #${activiteId}`;
    
    if (!Array.isArray(participants)) {
        participantsData.innerHTML = '<p class="error">Erreur: format de données incorrect</p>';
        return;
    }
    
    if (participants.length === 0) {
        participantsData.innerHTML = `<p>Aucun participant trouvé pour l'activité: ${activiteTitle}</p>`;
        return;
    }
    
    let html = `<h3>Participants pour: ${activiteTitle}</h3>`;
    html += '<table>';
    html += '<tr><th>ID</th><th>Utilisateur</th><th>Nom complet</th><th>Email</th><th>Statut</th><th>Date d\'inscription</th><th>Actions</th></tr>';
    
    participants.forEach(participant => {
        // Formater les dates
        const registeredAt = participant.registeredAt ? new Date(participant.registeredAt).toLocaleString() : '-';
        
        // Formater l'affichage du statut
        let statusHtml = `<span class="status-${participant.status}">${participant.status}</span>`;
        
        // Construire le nom complet
        const fullName = `${participant.user.firstName || ''} ${participant.user.lastName || ''}`.trim() || '-';
        
        html += `<tr>
            <td>${participant.id}</td>
            <td>${participant.userId}</td>
            <td>${fullName}</td>
            <td>${participant.user.email || '-'}</td>
            <td>${statusHtml}</td>
            <td>${registeredAt}</td>
            <td>
                <button class="change-status-btn" data-participant-id="${participant.id}" data-user-id="${participant.userId}" data-status="attended">Marquer présent</button>
                <button class="change-status-btn" data-participant-id="${participant.id}" data-user-id="${participant.userId}" data-status="canceled">Annuler</button>
            </td>
        </tr>`;
    });
    
    html += '</table>';
    participantsData.innerHTML = html;
    
    // Ajouter des gestionnaires d'événements pour les boutons de changement de statut
    document.querySelectorAll('.change-status-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const participantId = btn.getAttribute('data-participant-id');
            const userId = btn.getAttribute('data-user-id');
            const newStatus = btn.getAttribute('data-status');
            
            if (confirm(`Êtes-vous sûr de vouloir changer le statut du participant #${participantId} à "${newStatus}" ?`)) {
                try {
                    const response = await fetch(`${API_URL}/activites/${activiteId}/participants/${participantId}/status`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'x-auth-token': token
                        },
                        body: JSON.stringify({
                            userId,
                            status: newStatus
                        })
                    });
                    
                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
                    }
                    
                    // Rafraîchir les données après mise à jour
                    fetchActiviteParticipants(activiteId);
                    alert('Statut du participant mis à jour avec succès');
                } catch (error) {
                    console.error('Erreur lors de la mise à jour du statut:', error);
                    alert(`Erreur: ${error.message}`);
                }
            }
        });
    });
} 