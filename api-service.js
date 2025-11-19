/**
 * Service API pour communiquer avec le backend
 * Remplace la gestion locale des données par des appels HTTP
 */

class APIService {
    constructor() {
        // Essayer plusieurs ports possibles
        this.possiblePorts = [3000, 3001, 3002, 3003, 30001];
        this.baseURL = 'http://localhost:3000/api'; // Par défaut
        this.token = localStorage.getItem('token');
        this.connectionReady = false;
        this.connectionPromise = this.initializeConnection().catch(error => {
            console.warn('⚠️ Erreur lors de l\'initialisation de la connexion:', error.message);
            this.connectionReady = false;
            return false;
        });
    }

    // Détecter automatiquement le bon port
    async initializeConnection() {
        try {
            for (let port of this.possiblePorts) {
                try {
                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 2000); // Timeout de 2s
                    
                    const response = await fetch(`http://localhost:${port}/api/health`, {
                        signal: controller.signal
                    });
                    clearTimeout(timeoutId);
                    
                    if (response.ok) {
                        this.baseURL = `http://localhost:${port}/api`;
                        this.connectionReady = true;
                        console.log(`✅ Serveur détecté sur le port ${port}`);
                        return true;
                    }
                } catch (error) {
                    // Ignorer les erreurs de timeout ou de connexion refusée
                    if (error.name !== 'AbortError') {
                        console.debug(`Port ${port} non disponible:`, error.message);
                    }
                }
            }
            console.warn('⚠️ Aucun serveur détecté sur les ports habituels');
            this.connectionReady = false;
            return false;
        } catch (error) {
            console.error('Erreur critique lors de l\'initialisation:', error);
            this.connectionReady = false;
            return false;
        }
    }

    // Attendre que la connexion soit établie
    async waitForConnection() {
        return await this.connectionPromise;
    }

    // Configuration des headers pour les requêtes authentifiées
    getHeaders(includeAuth = true) {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (includeAuth && this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        return headers;
    }

    // Gestion des erreurs API
    async handleResponse(response) {
        const data = await response.json();
        
        if (!response.ok) {
            if (response.status === 401) {
                this.logout();
                throw new Error('Session expirée. Veuillez vous reconnecter.');
            }
            throw new Error(data.error || 'Erreur du serveur');
        }
        
        return data;
    }

    // Méthodes HTTP génériques pour compatibilité
    async get(endpoint) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Erreur GET:', error);
            throw error;
        }
    }

    async post(endpoint, data = {}) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Erreur POST:', error);
            throw error;
        }
    }

    async put(endpoint, data = {}) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Erreur PUT:', error);
            throw error;
        }
    }

    async delete(endpoint) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            return await this.handleResponse(response);
        } catch (error) {
            console.error('Erreur DELETE:', error);
            throw error;
        }
    }

    // === AUTHENTIFICATION ===
    
    async register(userData) {
        // Vérifier la connexion avant de continuer
        if (!this.connectionReady) {
            await this.waitForConnection();
            if (!this.connectionReady) {
                throw new Error('Service non disponible. Veuillez vérifier que le serveur est démarré.');
            }
        }
        
        const response = await fetch(`${this.baseURL}/auth/register`, {
            method: 'POST',
            headers: this.getHeaders(false),
            body: JSON.stringify(userData)
        });
        
        const data = await this.handleResponse(response);
        
        if (data.success) {
            this.token = data.data.token;
            localStorage.setItem('token', this.token);
            localStorage.setItem('user', JSON.stringify(data.data.user));
        }
        
        return data;
    }

    async login(credentials) {
        // Vérifier la connexion avant de continuer
        if (!this.connectionReady) {
            await this.waitForConnection();
            if (!this.connectionReady) {
                throw new Error('Service non disponible. Veuillez vérifier que le serveur est démarré.');
            }
        }
        
        const response = await fetch(`${this.baseURL}/auth/login`, {
            method: 'POST',
            headers: this.getHeaders(false),
            body: JSON.stringify(credentials)
        });
        
        const data = await this.handleResponse(response);
        
        if (data.success) {
            this.token = data.data.token;
            localStorage.setItem('token', this.token);
            localStorage.setItem('user', JSON.stringify(data.data.user));
        }
        
        return data;
    }

    logout() {
        this.token = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.reload();
    }

    async changePassword(passwords) {
        const response = await fetch(`${this.baseURL}/auth/change-password`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(passwords)
        });
        
        return await this.handleResponse(response);
    }

    // === PRODUITS ===

    async getProducts(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = `${this.baseURL}/products${queryString ? '?' + queryString : ''}`;
        
        const response = await fetch(url, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async getProduct(id) {
        const response = await fetch(`${this.baseURL}/products/${id}`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async createProduct(productData) {
        const response = await fetch(`${this.baseURL}/products`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(productData)
        });
        
        return await this.handleResponse(response);
    }

    async updateProduct(id, productData) {
        const response = await fetch(`${this.baseURL}/products/${id}`, {
            method: 'PUT',
            headers: this.getHeaders(),
            body: JSON.stringify(productData)
        });
        
        return await this.handleResponse(response);
    }

    async deleteProduct(id) {
        const response = await fetch(`${this.baseURL}/products/${id}`, {
            method: 'DELETE',
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async getCategories() {
        const response = await fetch(`${this.baseURL}/products/categories`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    // === FAVORIS ===

    async getFavorites() {
        const response = await fetch(`${this.baseURL}/favorites`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async addToFavorites(productId) {
        const response = await fetch(`${this.baseURL}/favorites/${productId}`, {
            method: 'POST',
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async removeFromFavorites(productId) {
        const response = await fetch(`${this.baseURL}/favorites/${productId}`, {
            method: 'DELETE',
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async checkFavorite(productId) {
        const response = await fetch(`${this.baseURL}/favorites/check/${productId}`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    // === CHAT ===

    async getConversations() {
        const response = await fetch(`${this.baseURL}/chat/conversations`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async getConversation(id) {
        const response = await fetch(`${this.baseURL}/chat/conversations/${id}`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async createConversation(conversationData) {
        const response = await fetch(`${this.baseURL}/chat/conversations`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(conversationData)
        });
        
        return await this.handleResponse(response);
    }

    async sendMessage(conversationId, messageData) {
        const response = await fetch(`${this.baseURL}/chat/conversations/${conversationId}/messages`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(messageData)
        });
        
        return await this.handleResponse(response);
    }

    async chatWithAI(message, context = null) {
        const response = await fetch(`${this.baseURL}/chat/ai`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify({ message, context })
        });
        
        return await this.handleResponse(response);
    }

    // === ACHATS ===

    async getPurchases(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = `${this.baseURL}/purchases${queryString ? '?' + queryString : ''}`;
        
        const response = await fetch(url, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async getSales(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = `${this.baseURL}/purchases/sales${queryString ? '?' + queryString : ''}`;
        
        const response = await fetch(url, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async getPurchase(id) {
        const response = await fetch(`${this.baseURL}/purchases/${id}`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async createPurchase(purchaseData) {
        const response = await fetch(`${this.baseURL}/purchases`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(purchaseData)
        });
        
        return await this.handleResponse(response);
    }

    async updatePurchaseStatus(id, status, notes = null) {
        const response = await fetch(`${this.baseURL}/purchases/${id}/status`, {
            method: 'PATCH',
            headers: this.getHeaders(),
            body: JSON.stringify({ status, notes })
        });
        
        return await this.handleResponse(response);
    }

    async addReview(purchaseId, reviewData) {
        const response = await fetch(`${this.baseURL}/purchases/${purchaseId}/review`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify(reviewData)
        });
        
        return await this.handleResponse(response);
    }

    async getPurchaseStats() {
        const response = await fetch(`${this.baseURL}/purchases/stats/summary`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    // === UTILISATEURS ===

    async getProfile() {
        const response = await fetch(`${this.baseURL}/users/profile`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async updateProfile(profileData) {
        const response = await fetch(`${this.baseURL}/users/profile`, {
            method: 'PUT',
            headers: this.getHeaders(),
            body: JSON.stringify(profileData)
        });
        
        const data = await this.handleResponse(response);
        
        // Mettre à jour le localStorage
        if (data.success) {
            localStorage.setItem('user', JSON.stringify(data.data.user));
        }
        
        return data;
    }

    async getUserProfile(userId) {
        const response = await fetch(`${this.baseURL}/users/${userId}`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async getDashboardStats() {
        const response = await fetch(`${this.baseURL}/users/dashboard/stats`, {
            headers: this.getHeaders()
        });
        
        return await this.handleResponse(response);
    }

    async deleteAccount(confirmPassword) {
        const response = await fetch(`${this.baseURL}/users/account`, {
            method: 'DELETE',
            headers: this.getHeaders(),
            body: JSON.stringify({ confirmPassword })
        });
        
        const data = await this.handleResponse(response);
        
        if (data.success) {
            this.logout();
        }
        
        return data;
    }

    // === UTILITAIRES ===

    isLoggedIn() {
        return !!this.token;
    }

    getCurrentUser() {
        const userData = localStorage.getItem('user');
        return userData ? JSON.parse(userData) : null;
    }

    // Méthode pour tester la connexion au serveur
    async testConnection() {
        try {
            const response = await fetch(`${this.baseURL.replace('/api', '')}/health`);
            return response.ok;
        } catch (error) {
            return false;
        }
    }
}

// Export du service pour utilisation globale
const apiService = new APIService();

// Fonctions globales pour maintenir la compatibilité avec le code existant
window.apiService = apiService;

// Fonctions d'authentification globales
window.login = async function(email, password) {
    try {
        const result = await apiService.login({ email, password });
        if (result.success) {
            showNotification('Connexion réussie !', 'success');
            return true;
        }
        return false;
    } catch (error) {
        showNotification(error.message, 'error');
        return false;
    }
};

window.register = async function(name, email, password) {
    try {
        const result = await apiService.register({ name, email, password });
        if (result.success) {
            showNotification('Inscription réussie !', 'success');
            return true;
        }
        return false;
    } catch (error) {
        showNotification(error.message, 'error');
        return false;
    }
};

window.logout = function() {
    apiService.logout();
};

// Test de connexion au démarrage
document.addEventListener('DOMContentLoaded', async () => {
    const isConnected = await apiService.testConnection();
    if (!isConnected) {
        showNotification('Impossible de se connecter au serveur. Certaines fonctionnalités peuvent ne pas fonctionner.', 'warning');
    }
});
