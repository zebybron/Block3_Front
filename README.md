# 🎨 Collector.shop - Frontend

Interface web moderne pour la plateforme de revente d'objets de collection Collector.shop.

## 📋 Prérequis

- Navigateur web moderne (Chrome, Firefox, Edge, Safari)
- Serveur web (Nginx, Apache) ou Live Server pour le développement
- Backend API en cours d'exécution

## 🚀 Installation

### Développement local

```bash
# Cloner le repository
git clone git@github.com:zebybron/Block3_Front.git
cd Frontend

# Option 1: Utiliser Live Server (VS Code)
# Clic droit sur collector_app.html > Open with Live Server

# Option 2: Serveur Python simple
python -m http.server 8080

# Option 3: Serveur Node.js
npx http-server -p 8080
```

Ouvrez ensuite http://localhost:8080 dans votre navigateur.

## 🐳 Déploiement Docker

```bash
# Build l'image
docker build -t collector-frontend .

# Lancer le conteneur
docker run -p 80:80 collector-frontend
```

Accès: http://localhost

## 🏗️ Structure

```
Frontend/
├── collector_app.html      # Page principale de l'application
├── admin-panel.html        # Interface d'administration
├── admin-panel.js          # Logique du panel admin
├── nginx.conf              # Configuration Nginx pour Docker
├── Dockerfile              # Image Docker Nginx
├── .dockerignore
├── .gitignore
└── README.md
```

## ✨ Fonctionnalités

### 🛍️ Utilisateur

- **Catalogue de produits** avec filtres et recherche
- **Système d'authentification** (inscription/connexion)
- **Profil utilisateur** personnalisable
- **Messagerie en temps réel** (WebSocket)
- **Gestion des favoris**
- **Publication d'annonces** (vendeurs)
- **Interface responsive** (mobile, tablette, desktop)

### 🛡️ Administrateur

- **Dashboard statistiques** en temps réel
- **Modération des produits** (approbation/rejet)
- **Gestion des utilisateurs** (rôles, suppression)
- **Gestion des catégories**
- **Historique de modération**

## 🔧 Configuration

### Configuration API

Modifiez l'URL de l'API dans `collector_app.html` et `admin-panel.js`:

```javascript
const API_BASE_URL = 'http://localhost:3000/api';
```

En production, changez pour votre domaine:
```javascript
const API_BASE_URL = 'https://api.votre-domaine.com/api';
```

### Configuration WebSocket

Le WebSocket se connecte automatiquement à la même origine que l'API:
```javascript
const socket = io('http://localhost:3000');
```

## 🎨 Technologies utilisées

- **HTML5** - Structure sémantique
- **CSS3** - Styles modernes avec animations
- **JavaScript (ES6+)** - Logique client
- **Bootstrap 5** - Framework CSS responsive
- **Bootstrap Icons** - Icônes
- **Socket.IO Client** - Chat temps réel
- **Fetch API** - Requêtes HTTP

## 📱 Pages principales

### collector_app.html
- Page d'accueil et catalogue
- Authentification
- Profil utilisateur
- Messagerie
- Publication de produits

### admin-panel.html
- Dashboard admin
- Modération des produits
- Gestion utilisateurs
- Gestion catégories
- Statistiques

## 🔒 Sécurité

- Authentification JWT stockée dans localStorage
- Content Security Policy (CSP) configurée
- Validation côté client des données
- Protection XSS via sanitization
- HTTPS recommandé en production

## 📊 API Endpoints utilisés

```javascript
// Authentification
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me

// Produits
GET    /api/products
GET    /api/products/:id
POST   /api/products
PUT    /api/products/:id
DELETE /api/products/:id

// Admin
GET /api/admin/products/pending
PUT /api/admin/products/:id/approve
PUT /api/admin/products/:id/reject
GET /api/admin/users
PUT /api/admin/users/:id/role
GET /api/admin/categories
GET /api/admin/stats

// Messages
GET  /api/messages/conversations
GET  /api/messages/conversation/:userId
POST /api/messages

// Favoris
GET    /api/favorites
POST   /api/favorites/:productId
DELETE /api/favorites/:productId
```

## 🌐 Déploiement en production

### Nginx

Copiez les fichiers dans `/var/www/html` ou utilisez la configuration Nginx fournie:

```bash
# Copier les fichiers
sudo cp -r * /var/www/html/

# Recharger Nginx
sudo systemctl reload nginx
```

### Apache

```bash
# Copier les fichiers
sudo cp -r * /var/www/html/

# Recharger Apache
sudo systemctl reload apache2
```

### Netlify / Vercel

Déployez directement depuis GitHub:
1. Connectez votre repository
2. Build command: (aucune)
3. Publish directory: `.`

### Docker avec Nginx

Le Dockerfile inclus configure Nginx automatiquement avec:
- Compression GZIP
- Cache des assets statiques
- Proxy vers le backend
- Support WebSocket

## 🎯 Variables d'environnement

Pour faciliter le déploiement multi-environnement, créez un fichier `config.js`:

```javascript
const CONFIG = {
    API_URL: window.location.hostname === 'localhost' 
        ? 'http://localhost:3000/api'
        : 'https://api.collector.shop/api',
    WS_URL: window.location.hostname === 'localhost'
        ? 'http://localhost:3000'
        : 'https://api.collector.shop'
};
```

## 🐛 Debugging

### Console du navigateur (F12)

Vérifiez les erreurs JavaScript et les requêtes réseau:
```javascript
// Activer les logs détaillés
localStorage.setItem('debug', 'true');
```

### Vérifier la connexion API

Ouvrez la console et testez:
```javascript
fetch('http://localhost:3000/api/health')
    .then(r => r.json())
    .then(console.log);
```

### WebSocket non connecté

Vérifiez que:
1. Le backend est démarré
2. Le token JWT est valide
3. Les ports ne sont pas bloqués par le pare-feu

## 📈 Performance

### Optimisations appliquées

- ✅ Lazy loading des images
- ✅ Minification CSS/JS (en production)
- ✅ Compression GZIP
- ✅ Cache des assets statiques
- ✅ Pagination des résultats
- ✅ Debouncing sur la recherche

### Améliorations futures

- [ ] Service Worker pour offline
- [ ] PWA (Progressive Web App)
- [ ] Image optimization (WebP)
- [ ] Code splitting
- [ ] CDN pour les assets

## 🤝 Contribution

1. Fork le projet
2. Créez une branche (`git checkout -b feature/amelioration`)
3. Commit (`git commit -m 'Ajout fonctionnalité'`)
4. Push (`git push origin feature/amelioration`)
5. Ouvrez une Pull Request

## 🔗 Liens

- Backend API: https://github.com/zebybron/Block3_Back
- Documentation API: Voir README du backend
- Demo live: (à venir)

## 📝 Licence

MIT

## 👤 Auteur

Teddy Corbillon - [@zebybron](https://github.com/zebybron)

---

**Bon développement ! 🚀**
