/**
 * Service WebSocket pour la messagerie en temps réel
 * Utilise Socket.IO pour la communication bidirectionnelle
 */

class ChatWebSocketService {
    constructor() {
        this.socket = null;
        this.connected = false;
        this.listeners = new Map();
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 2000;
    }

    /**
     * Connexion au serveur WebSocket
     * @param {string} token - Token JWT d'authentification
     */
    connect(token) {
        if (this.socket && this.connected) {
            console.log('💬 Déjà connecté au serveur WebSocket');
            return;
        }

        // Déterminer l'URL du serveur
        let serverUrl;
        if (window.location.protocol === 'file:') {
            // Si ouvert depuis un fichier local, toujours utiliser localhost:3000
            serverUrl = 'http://localhost:3000';
            console.warn('⚠️ Application ouverte depuis un fichier local. Utilisation de localhost:3000');
        } else if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            serverUrl = 'http://localhost:3000';
        } else {
            serverUrl = window.location.origin;
        }

        console.log('🔌 Connexion au serveur WebSocket:', serverUrl);

        this.socket = io(serverUrl, {
            auth: {
                token: token
            },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: this.reconnectDelay,
            reconnectionAttempts: this.maxReconnectAttempts
        });

        // Événements de connexion
        this.socket.on('connect', () => {
            console.log('✅ Connecté au serveur WebSocket');
            this.connected = true;
            this.reconnectAttempts = 0;
            this.emit('connected');
        });

        this.socket.on('disconnect', (reason) => {
            console.log('❌ Déconnecté du serveur WebSocket:', reason);
            this.connected = false;
            this.emit('disconnected', reason);
        });

        this.socket.on('connect_error', (error) => {
            console.error('❌ Erreur de connexion WebSocket:', error.message);
            this.reconnectAttempts++;
            
            if (this.reconnectAttempts >= this.maxReconnectAttempts) {
                console.error('❌ Nombre maximum de tentatives de reconnexion atteint');
                this.emit('connection_failed');
            }
        });

        // Événements de chat
        this.socket.on('new_message', (data) => {
            console.log('💬 Nouveau message reçu:', data);
            this.emit('new_message', data);
        });

        this.socket.on('new_message_notification', (data) => {
            console.log('🔔 Notification de nouveau message:', data);
            this.emit('new_message_notification', data);
        });

        this.socket.on('message_read', (data) => {
            console.log('✓ Message lu:', data);
            this.emit('message_read', data);
        });

        this.socket.on('messages_read', (data) => {
            console.log('✓ Messages lus:', data);
            this.emit('messages_read', data);
        });

        this.socket.on('message_deleted', (data) => {
            console.log('🗑️ Message supprimé:', data);
            this.emit('message_deleted', data);
        });

        this.socket.on('user_typing', (data) => {
            console.log('⌨️ Utilisateur en train d\'écrire:', data);
            this.emit('user_typing', data);
        });

        this.socket.on('user_stopped_typing', (data) => {
            console.log('⌨️ Utilisateur a arrêté d\'écrire:', data);
            this.emit('user_stopped_typing', data);
        });

        this.socket.on('user_connected', (data) => {
            console.log('👤 Utilisateur connecté:', data);
            this.emit('user_connected', data);
        });

        this.socket.on('user_disconnected', (data) => {
            console.log('👤 Utilisateur déconnecté:', data);
            this.emit('user_disconnected', data);
        });
    }

    /**
     * Déconnexion du serveur WebSocket
     */
    disconnect() {
        if (this.socket) {
            console.log('🔌 Déconnexion du serveur WebSocket');
            this.socket.disconnect();
            this.socket = null;
            this.connected = false;
        }
    }

    /**
     * Rejoindre une conversation
     * @param {string} conversationId - ID de la conversation
     */
    joinConversation(conversationId) {
        if (this.socket && this.connected) {
            console.log('👥 Rejoindre la conversation:', conversationId);
            this.socket.emit('join_conversation', conversationId);
        }
    }

    /**
     * Quitter une conversation
     * @param {string} conversationId - ID de la conversation
     */
    leaveConversation(conversationId) {
        if (this.socket && this.connected) {
            console.log('👋 Quitter la conversation:', conversationId);
            this.socket.emit('leave_conversation', conversationId);
        }
    }

    /**
     * Envoyer un message
     * @param {string} conversationId - ID de la conversation
     * @param {string} content - Contenu du message
     * @param {string} type - Type de message (text, image, etc.)
     */
    sendMessage(conversationId, content, type = 'text') {
        if (this.socket && this.connected) {
            console.log('📤 Envoi du message:', { conversationId, content });
            this.socket.emit('send_message', {
                conversationId,
                content,
                type
            });
        } else {
            console.error('❌ Non connecté au serveur WebSocket');
        }
    }

    /**
     * Marquer un message comme lu
     * @param {string} conversationId - ID de la conversation
     * @param {string} messageId - ID du message
     */
    markAsRead(conversationId, messageId) {
        if (this.socket && this.connected) {
            this.socket.emit('mark_read', {
                conversationId,
                messageId
            });
        }
    }

    /**
     * Notifier qu'on est en train d'écrire
     * @param {string} conversationId - ID de la conversation
     */
    startTyping(conversationId) {
        if (this.socket && this.connected) {
            this.socket.emit('typing_start', conversationId);
        }
    }

    /**
     * Notifier qu'on a arrêté d'écrire
     * @param {string} conversationId - ID de la conversation
     */
    stopTyping(conversationId) {
        if (this.socket && this.connected) {
            this.socket.emit('typing_stop', conversationId);
        }
    }

    /**
     * Écouter un événement
     * @param {string} event - Nom de l'événement
     * @param {Function} callback - Fonction de rappel
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    /**
     * Arrêter d'écouter un événement
     * @param {string} event - Nom de l'événement
     * @param {Function} callback - Fonction de rappel (optionnel)
     */
    off(event, callback) {
        if (!this.listeners.has(event)) return;
        
        if (callback) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        } else {
            this.listeners.delete(event);
        }
    }

    /**
     * Émettre un événement vers les listeners locaux
     * @param {string} event - Nom de l'événement
     * @param {*} data - Données de l'événement
     */
    emit(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Erreur dans le listener ${event}:`, error);
                }
            });
        }
    }

    /**
     * Vérifier si connecté
     * @returns {boolean}
     */
    isConnected() {
        return this.connected && this.socket && this.socket.connected;
    }
}

// Instance globale du service WebSocket
const chatWebSocket = new ChatWebSocketService();

// Initialiser la connexion WebSocket si l'utilisateur est connecté
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (token) {
        // Attendre un peu pour que l'API soit prête
        setTimeout(() => {
            chatWebSocket.connect(token);
        }, 1000);
    }
});
