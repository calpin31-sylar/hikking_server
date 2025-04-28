// Array of beautiful mountain background images
const mountainBackgrounds = [
    "https://images.unsplash.com/photo-1519681393784-d120267933ba?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80", // Blue mountain at night
    "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?ixlib=rb-4.0.3&auto=format&fit=crop&w=1476&q=80", // Sunny mountains with lake
    "https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80", // Mountain road
    "https://images.unsplash.com/photo-1536768139911-e290a59011e4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1471&q=80", // Mountain in clouds
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80"  // Mountain peak
];

// Configuration
const getCurrentHost = () => {
    return window.location.hostname;
};

const API_URL = `http://${getCurrentHost()}:18000/api`;
let token = localStorage.getItem('token');
let userData = JSON.parse(localStorage.getItem('userData') || '{}');

// DOM elements
const loginForm = document.getElementById('login-form');

// Function to set a random mountain background
function setRandomMountainBackground() {
    const randomIndex = Math.floor(Math.random() * mountainBackgrounds.length);
    const selectedBackground = mountainBackgrounds[randomIndex];
    
    // Créer un élément style et l'ajouter au document
    const styleElement = document.createElement('style');
    styleElement.textContent = `
        body::before {
            content: "";
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-image: url("${selectedBackground}");
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
            background-attachment: fixed;
            z-index: -1;
            pointer-events: none;
            opacity: 0.8;
            filter: brightness(0.7);
            transition: opacity 1s ease;
        }
    `;
    document.head.appendChild(styleElement);
}

// Check if user is already authenticated
function checkAuth() {
    // Vérifier s'il y a un message d'erreur d'accès admin
    const adminError = localStorage.getItem('adminAccessError');
    if (adminError) {
        const messageEl = document.getElementById('login-message');
        messageEl.textContent = adminError;
        messageEl.className = 'error';
        // Effacer le message d'erreur pour ne l'afficher qu'une fois
        localStorage.removeItem('adminAccessError');
    }
    
    if (token) {
        // Redirect to users.html if already logged in
        window.location.href = '/views/users.html';
    }
}

// Login form submission
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const messageEl = document.getElementById('login-message');
    
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            if (data.needsVerification) {
                messageEl.textContent = 'Veuillez vérifier votre email avant de vous connecter. Contactez l\'administrateur.';
                messageEl.className = 'error';
            } else {
                messageEl.textContent = data.message || 'Erreur de connexion';
                messageEl.className = 'error';
            }
            return;
        }
        
        // Store token and user data
        token = data.token;
        userData = data.user;
        localStorage.setItem('token', token);
        localStorage.setItem('userData', JSON.stringify(userData));
        
        // Redirect to users.html
        window.location.href = '/views/users.html';
    } catch (error) {
        console.error('Erreur lors de la connexion:', error);
        messageEl.textContent = 'Erreur de connexion. Veuillez réessayer.';
        messageEl.className = 'error';
    }
});

// Call the function when the page loads
window.addEventListener('DOMContentLoaded', () => {
    setRandomMountainBackground();
    checkAuth();
}); 