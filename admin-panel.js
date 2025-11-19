// Configuration API
const API_BASE_URL = 'http://localhost:3000/api';
let authToken = localStorage.getItem('token');
let currentUser = null;

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadStats();
    loadPendingProducts();
    
    // Charger les données quand on change d'onglet
    document.querySelectorAll('button[data-bs-toggle="pill"]').forEach(button => {
        button.addEventListener('shown.bs.tab', (e) => {
            const target = e.target.getAttribute('data-bs-target');
            if (target === '#all-products-tab') loadAllProducts();
            else if (target === '#users-tab') loadUsers();
            else if (target === '#categories-tab') loadCategories();
            else if (target === '#stats-tab') loadDetailedStats();
        });
    });
});

// Vérification authentification et droits admin
async function checkAuth() {
    if (!authToken) {
        alert('Vous devez être connecté pour accéder au panel admin');
        window.location.href = '/collector_app.html';
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        if (!response.ok) throw new Error('Non authentifié');

        const data = await response.json();
        currentUser = data.data.user;

        if (currentUser.role !== 'admin') {
            alert('Accès refusé : droits administrateur requis');
            window.location.href = '/collector_app.html';
        }
    } catch (error) {
        console.error('Erreur auth:', error);
        alert('Session expirée, veuillez vous reconnecter');
        window.location.href = '/collector_app.html';
    }
}

// Fonction utilitaire pour les requêtes API
async function apiRequest(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        }
    };

    if (body) options.body = JSON.stringify(body);

    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Erreur API');
    }

    return data;
}

// Charger les statistiques
async function loadStats() {
    try {
        // Produits en attente
        const pendingData = await apiRequest('/admin/products/pending');
        document.getElementById('statPending').textContent = pendingData.data.products.length;

        // Tous les produits pour compter par statut
        const allProductsData = await apiRequest('/products');
        const products = allProductsData.data.products;
        
        const approved = products.filter(p => p.status === 'approved').length;
        const rejected = products.filter(p => p.status === 'rejected').length;

        document.getElementById('statApproved').textContent = approved;
        document.getElementById('statRejected').textContent = rejected;

        // Nombre d'utilisateurs
        const usersData = await apiRequest('/admin/users');
        document.getElementById('statUsers').textContent = usersData.data.users.length;

    } catch (error) {
        console.error('Erreur chargement stats:', error);
    }
}

// Charger les produits en attente
async function loadPendingProducts() {
    const container = document.getElementById('pendingProductsContainer');
    container.innerHTML = '<div class="loading-spinner"><div class="spinner-border text-primary"></div></div>';

    try {
        const data = await apiRequest('/admin/products/pending');
        const products = data.data.products;

        if (products.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5 text-muted">
                    <i class="bi bi-check-circle" style="font-size: 4rem;"></i>
                    <h4 class="mt-3">Aucun produit en attente</h4>
                    <p>Tous les produits ont été traités</p>
                </div>
            `;
            return;
        }

        container.innerHTML = products.map(product => renderProductCard(product)).join('');
    } catch (error) {
        console.error('Erreur chargement produits pending:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle"></i> Erreur de chargement: ${error.message}
            </div>
        `;
    }
}

// Charger tous les produits
async function loadAllProducts() {
    const container = document.getElementById('allProductsContainer');
    const filterStatus = document.getElementById('filterStatus').value;
    
    container.innerHTML = '<div class="loading-spinner"><div class="spinner-border text-primary"></div></div>';

    try {
        const data = await apiRequest('/products');
        let products = data.data.products;

        // Filtrer par statut si nécessaire
        if (filterStatus) {
            products = products.filter(p => p.status === filterStatus);
        }

        if (products.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5 text-muted">
                    <i class="bi bi-inbox" style="font-size: 4rem;"></i>
                    <h4 class="mt-3">Aucun produit trouvé</h4>
                </div>
            `;
            return;
        }

        container.innerHTML = products.map(product => renderProductCard(product, true)).join('');
    } catch (error) {
        console.error('Erreur chargement tous produits:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle"></i> Erreur: ${error.message}
            </div>
        `;
    }
}

// Rendu d'une carte produit
function renderProductCard(product, showAllActions = false) {
    const imageUrl = product.images && product.images.length > 0 
        ? product.images[0].url || product.images[0]
        : 'https://via.placeholder.com/100';

    const statusBadge = product.status === 'pending' ? 'badge-pending' :
                       product.status === 'approved' ? 'badge-approved' : 'badge-rejected';

    const statusText = product.status === 'pending' ? 'En attente' :
                      product.status === 'approved' ? 'Approuvé' : 'Rejeté';

    const sellerName = product.seller?.username || product.sellerName || 'Inconnu';
    const sellerEmail = product.seller?.email || '';

    let actions = '';
    if (product.status === 'pending' || showAllActions) {
        actions = `
            <div class="d-flex flex-wrap gap-1 mt-2">
                ${product.status !== 'approved' ? `
                    <button class="btn btn-sm btn-success" onclick="approveProduct('${product._id}')" title="Approuver">
                        <i class="bi bi-check-circle"></i>
                    </button>
                ` : ''}
                ${product.status !== 'rejected' ? `
                    <button class="btn btn-sm btn-warning" onclick="showRejectModal('${product._id}')" title="Rejeter">
                        <i class="bi bi-x-circle"></i>
                    </button>
                ` : ''}
                <button class="btn btn-sm btn-danger" onclick="deleteProduct('${product._id}')" title="Supprimer">
                    <i class="bi bi-trash"></i>
                </button>
                <button class="btn btn-sm btn-info" onclick="viewProductDetails('${product._id}')" title="Détails">
                    <i class="bi bi-eye"></i>
                </button>
            </div>
        `;
    }

    return `
        <div class="product-card">
            <div class="row align-items-center">
                <div class="col-md-2">
                    <img src="${imageUrl}" alt="${product.title}" class="product-image">
                </div>
                <div class="col-md-6">
                    <h5 class="mb-2">${product.title}</h5>
                    <p class="text-muted mb-2 small">${product.description.substring(0, 150)}...</p>
                    <div class="d-flex gap-3 small">
                        <span><i class="bi bi-tag"></i> ${product.category}</span>
                        <span><i class="bi bi-cash"></i> ${product.price.toFixed(2)} €</span>
                        <span><i class="bi bi-box"></i> ${product.condition}</span>
                    </div>
                </div>
                <div class="col-md-2 text-center">
                    <div class="user-avatar mb-2">${sellerName.charAt(0).toUpperCase()}</div>
                    <small class="fw-bold">${sellerName}</small>
                    ${sellerEmail ? `<br><small class="text-muted">${sellerEmail}</small>` : ''}
                    <br><small class="text-muted">${new Date(product.createdAt).toLocaleDateString('fr-FR')}</small>
                </div>
                <div class="col-md-2 text-center">
                    <span class="status-badge ${statusBadge}">${statusText}</span>
                    ${product.rejectionReason ? `
                        <p class="text-danger small mt-2 mb-0">
                            <i class="bi bi-info-circle"></i> ${product.rejectionReason}
                        </p>
                    ` : ''}
                    ${actions}
                </div>
            </div>
        </div>
    `;
}

// Approuver un produit
async function approveProduct(productId) {
    if (!confirm('Confirmer l\'approbation de ce produit ?')) return;

    try {
        await apiRequest(`/admin/products/${productId}/approve`, 'PUT');
        showNotification('Produit approuvé avec succès !', 'success');
        loadStats();
        loadPendingProducts();
        if (document.getElementById('all-products-tab').classList.contains('active')) {
            loadAllProducts();
        }
    } catch (error) {
        showNotification('Erreur: ' + error.message, 'danger');
    }
}

// Afficher modal de rejet
function showRejectModal(productId) {
    document.getElementById('rejectProductId').value = productId;
    document.getElementById('rejectReason').value = '';
    document.getElementById('rejectReasonSelect').value = '';
    new bootstrap.Modal(document.getElementById('rejectModal')).show();
}

// Mettre à jour la raison de rejet
function updateRejectReason() {
    const select = document.getElementById('rejectReasonSelect');
    const textarea = document.getElementById('rejectReason');
    
    if (select.value && select.value !== 'Autre') {
        textarea.value = select.value;
    }
}

// Confirmer le rejet
async function confirmReject() {
    const productId = document.getElementById('rejectProductId').value;
    const reason = document.getElementById('rejectReason').value.trim();

    if (!reason) {
        alert('Veuillez indiquer une raison de rejet');
        return;
    }

    try {
        await apiRequest(`/admin/products/${productId}/reject`, 'PUT', { reason });
        bootstrap.Modal.getInstance(document.getElementById('rejectModal')).hide();
        showNotification('Produit rejeté', 'warning');
        loadStats();
        loadPendingProducts();
        if (document.getElementById('all-products-tab').classList.contains('active')) {
            loadAllProducts();
        }
    } catch (error) {
        showNotification('Erreur: ' + error.message, 'danger');
    }
}

// Supprimer un produit
async function deleteProduct(productId) {
    if (!confirm('ATTENTION: Supprimer définitivement ce produit ? Cette action est irréversible.')) return;

    try {
        await apiRequest(`/admin/products/${productId}`, 'DELETE');
        showNotification('Produit supprimé', 'info');
        loadStats();
        loadPendingProducts();
        if (document.getElementById('all-products-tab').classList.contains('active')) {
            loadAllProducts();
        }
    } catch (error) {
        showNotification('Erreur: ' + error.message, 'danger');
    }
}

// Voir détails produit (ouvre dans nouvel onglet)
function viewProductDetails(productId) {
    window.open(`/collector_app.html#product-${productId}`, '_blank');
}

// Charger les utilisateurs
async function loadUsers() {
    const container = document.getElementById('usersContainer');
    container.innerHTML = '<div class="loading-spinner"><div class="spinner-border text-primary"></div></div>';

    try {
        const data = await apiRequest('/admin/users');
        const users = data.data.users;

        container.innerHTML = `
            <div class="table-responsive">
                <table class="table table-hover">
                    <thead class="table-light">
                        <tr>
                            <th>Utilisateur</th>
                            <th>Email</th>
                            <th>Rôle</th>
                            <th>Inscription</th>
                            <th>Produits</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${users.map(user => `
                            <tr>
                                <td>
                                    <div class="d-flex align-items-center">
                                        <div class="user-avatar me-2">${user.username.charAt(0).toUpperCase()}</div>
                                        <strong>${user.username}</strong>
                                    </div>
                                </td>
                                <td>${user.email}</td>
                                <td>
                                    <select class="form-select form-select-sm" onchange="changeUserRole('${user._id}', this.value)">
                                        <option value="user" ${user.role === 'user' ? 'selected' : ''}>Utilisateur</option>
                                        <option value="seller" ${user.role === 'seller' ? 'selected' : ''}>Vendeur</option>
                                        <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                                    </select>
                                </td>
                                <td>${new Date(user.createdAt).toLocaleDateString('fr-FR')}</td>
                                <td>${user.products?.length || 0}</td>
                                <td>
                                    ${user._id !== currentUser._id ? `
                                        <button class="btn btn-sm btn-danger" onclick="deleteUser('${user._id}', '${user.username}')">
                                            <i class="bi bi-trash"></i>
                                        </button>
                                    ` : '<span class="text-muted">Vous</span>'}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement utilisateurs:', error);
        container.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    }
}

// Changer le rôle d'un utilisateur
async function changeUserRole(userId, newRole) {
    try {
        await apiRequest(`/admin/users/${userId}/role`, 'PUT', { role: newRole });
        showNotification('Rôle modifié avec succès', 'success');
        loadUsers();
    } catch (error) {
        showNotification('Erreur: ' + error.message, 'danger');
        loadUsers();
    }
}

// Supprimer un utilisateur
async function deleteUser(userId, username) {
    if (!confirm(`Supprimer définitivement l'utilisateur "${username}" ? Tous ses produits seront également supprimés.`)) return;

    try {
        await apiRequest(`/admin/users/${userId}`, 'DELETE');
        showNotification('Utilisateur supprimé', 'info');
        loadStats();
        loadUsers();
    } catch (error) {
        showNotification('Erreur: ' + error.message, 'danger');
    }
}

// Charger les catégories
async function loadCategories() {
    const container = document.getElementById('categoriesContainer');
    container.innerHTML = '<div class="loading-spinner"><div class="spinner-border text-primary"></div></div>';

    try {
        const data = await apiRequest('/admin/categories');
        const categories = data.data.categories;

        container.innerHTML = `
            <div class="row">
                ${categories.map(cat => `
                    <div class="col-md-4 mb-3">
                        <div class="card h-100">
                            <div class="card-body">
                                <div class="d-flex justify-content-between align-items-start">
                                    <div>
                                        <h5>${cat.icon || '📦'} ${cat.name}</h5>
                                        <p class="text-muted small mb-0">${cat.description || 'Aucune description'}</p>
                                    </div>
                                    <button class="btn btn-sm btn-danger" onclick="deleteCategory('${cat._id}', '${cat.name}')">
                                        <i class="bi bi-trash"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement catégories:', error);
        container.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    }
}

// Créer une catégorie
async function createCategory() {
    const name = document.getElementById('newCategoryName').value.trim();
    const description = document.getElementById('newCategoryDescription').value.trim();
    const icon = document.getElementById('newCategoryIcon').value.trim() || '📦';

    if (!name) {
        alert('Le nom est requis');
        return;
    }

    try {
        await apiRequest('/admin/categories', 'POST', { name, description, icon });
        bootstrap.Modal.getInstance(document.getElementById('newCategoryModal')).hide();
        showNotification('Catégorie créée avec succès', 'success');
        loadCategories();
    } catch (error) {
        showNotification('Erreur: ' + error.message, 'danger');
    }
}

// Supprimer une catégorie
async function deleteCategory(categoryId, categoryName) {
    if (!confirm(`Supprimer la catégorie "${categoryName}" ?`)) return;

    try {
        await apiRequest(`/admin/categories/${categoryId}`, 'DELETE');
        showNotification('Catégorie supprimée', 'info');
        loadCategories();
    } catch (error) {
        showNotification('Erreur: ' + error.message, 'danger');
    }
}

// Charger statistiques détaillées
async function loadDetailedStats() {
    try {
        const productsData = await apiRequest('/products');
        const products = productsData.data.products;

        // Compter par statut
        const statusCounts = {
            pending: products.filter(p => p.status === 'pending').length,
            approved: products.filter(p => p.status === 'approved').length,
            rejected: products.filter(p => p.status === 'rejected').length
        };

        // Créer graphique
        const ctx = document.getElementById('productsChart').getContext('2d');
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['En attente', 'Approuvés', 'Rejetés'],
                datasets: [{
                    data: [statusCounts.pending, statusCounts.approved, statusCounts.rejected],
                    backgroundColor: ['#f39c12', '#27ae60', '#e74c3c']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });

        // Activité récente
        const recent = products.slice(0, 10).map(p => `
            <div class="border-bottom py-2">
                <small><strong>${p.title}</strong></small><br>
                <small class="text-muted">${new Date(p.createdAt).toLocaleString('fr-FR')}</small>
            </div>
        `).join('');

        document.getElementById('recentActivity').innerHTML = recent;

    } catch (error) {
        console.error('Erreur stats détaillées:', error);
    }
}

// Notification toast
function showNotification(message, type = 'info') {
    const alertClass = `alert-${type}`;
    const alert = document.createElement('div');
    alert.className = `alert ${alertClass} position-fixed top-0 end-0 m-3`;
    alert.style.zIndex = '9999';
    alert.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="bi bi-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-triangle' : 'info-circle'} me-2"></i>
            ${message}
        </div>
    `;
    document.body.appendChild(alert);

    setTimeout(() => {
        alert.remove();
    }, 3000);
}

// Déconnexion
function logout() {
    if (confirm('Se déconnecter ?')) {
        localStorage.removeItem('token');
        window.location.href = '/collector_app.html';
    }
}
