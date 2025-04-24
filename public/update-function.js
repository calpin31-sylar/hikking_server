// Fonction pour mettre à jour le titre de l'activité en fonction de la référence sélectionnée
function updateTitreFromReference() {
    const typeSelect = document.getElementById('activite-type');
    const referenceSelect = document.getElementById('activite-reference');
    const titreInput = document.getElementById('activite-titre');
    
    const selectedType = typeSelect.value;
    const selectedId = referenceSelect.value;
    
    // Si aucune référence n'est sélectionnée, ne rien faire
    if (!selectedId) {
        return;
    }
    
    try {
        // Récupérer les données des références stockées
        const references = JSON.parse(referenceSelect.dataset.references || '[]');
        
        // Trouver la référence sélectionnée
        const selectedRef = references.find(ref => ref.id.toString() === selectedId.toString());
        
        if (selectedRef) {
            // Mettre à jour le titre en fonction du type - utiliser directement le nom ou titre de la référence
            if (selectedType === 'Randonnée') {
                titreInput.value = selectedRef.name;
            } else if (selectedType === 'Séjour') {
                titreInput.value = selectedRef.titre;
            } else if (selectedType === 'Evenement') {
                titreInput.value = `Événement ${selectedId}`;
            }
        }
    } catch (error) {
        console.error('Erreur lors de la mise à jour du titre:', error);
    }
} 