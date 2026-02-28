/**
 * LendLog End User Interface - FIXED VERSION
 * Proper event handling with explicit parameters
 */

// Global state
let currentUser = null;
let userLoans = [];
let availableItems = [];
let pendingAvatarData = null; // Stores temporary avatar image data

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', function() {
    // Check for existing session
    const savedUser = localStorage.getItem('lendlog_user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showDashboard();
    }
    
    // Update available count on landing page
    updateLandingStats();
    
    // Subscribe to data store updates
    if (typeof DataStore !== 'undefined') {
        DataStore.subscribe(handleDataStoreUpdate);
    }
    
    // Listen for cross-tab updates
    window.addEventListener('storage', function(e) {
        if (e.key === 'lendlog_data_update') {
            refreshData();
        }
    });
    
    console.log('LendLog End User Interface initialized (FIXED VERSION)');
});

// ==================== DATA STORE SYNC ====================

function handleDataStoreUpdate(eventType, data) {
    console.log('DataStore update:', eventType, data);
    
    switch(eventType) {
        case 'LOAN_CREATED':
        case 'LOAN_RETURNED':
        case 'ITEM_STATUS_CHANGED':
            if (currentUser) {
                loadUserLoans();
                loadAvailableItems();
                updateUI();
            }
            updateLandingStats();
            break;
        case 'USER_UPDATED':
            if (currentUser && data.id === currentUser.id) {
                currentUser = { ...currentUser, ...data };
                localStorage.setItem('lendlog_user', JSON.stringify(currentUser));
                updateUserDisplay();
            }
            break;
    }
}

function refreshData() {
    if (currentUser) {
        loadUserLoans();
        loadAvailableItems();
    }
    updateLandingStats();
}

// ==================== NAVIGATION ====================

function showSection(sectionId) {
    document.querySelectorAll('.public-section').forEach(el => {
        el.classList.add('hidden');
    });
    const target = document.getElementById(`section-${sectionId}`);
    if (target) {
        target.classList.remove('hidden');
    }
}

function switchTab(tabId, clickedElement) {
    document.querySelectorAll('#user-nav .nav-link').forEach(link => {
        link.classList.remove('bg-indigo-50', 'text-indigo-600', 'active-tab');
        link.classList.add('text-slate-600');
    });
    
    let activeLink = clickedElement;
    if (!activeLink) {
        activeLink = document.querySelector(`#user-nav a[data-tab="${tabId}"]`);
    }
    if (!activeLink) {
        activeLink = document.querySelector(`#user-nav a[onclick*="'${tabId}'"]`);
    }
    
    if (activeLink) {
        activeLink.classList.add('bg-indigo-50', 'text-indigo-600', 'active-tab');
        activeLink.classList.remove('text-slate-600');
    }
    
    document.querySelectorAll('.dashboard-tab').forEach(el => el.classList.add('hidden'));
    
    const target = document.getElementById(`dash-${tabId}`);
    if (target) {
        target.classList.remove('hidden');
        
        if (tabId === 'my-items') loadUserLoans();
        if (tabId === 'history') loadHistory();
        if (tabId === 'browse') loadAvailableItems();
        if (tabId === 'profile') loadProfile();
    }
}

// ==================== MODALS ====================

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = '';
    }
}

function switchModal(closeId, openId) {
    closeModal(closeId);
    setTimeout(() => openModal(openId), 100);
}

// ==================== AUTHENTICATION ====================

function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    const result = DataStore.authenticateUser(email, password);
    
    if (result.success) {
        currentUser = result.user;
        localStorage.setItem('lendlog_user', JSON.stringify(currentUser));
        
        closeModal('login-modal');
        showDashboard();
        showToast(`Welcome back, ${currentUser.firstName}!`);
    } else {
        showToast(result.message || 'Login failed. Please try again.');
    }
}

function handleRegister(e) {
    e.preventDefault();
    
    const userData = {
        firstName: document.getElementById('reg-firstname').value,
        lastName: document.getElementById('reg-lastname').value,
        email: document.getElementById('reg-email').value,
        role: document.getElementById('reg-role').value,
        password: document.getElementById('reg-password').value
    };
    
    const result = DataStore.registerUser(userData);
    
    if (result.success) {
        currentUser = result.user;
        localStorage.setItem('lendlog_user', JSON.stringify(currentUser));
        
        closeModal('register-modal');
        showDashboard();
        showToast(`Welcome to LendLog, ${currentUser.firstName}!`);
    } else {
        showToast(result.message || 'Registration failed.');
    }
}

function logout() {
    currentUser = null;
    userLoans = [];
    localStorage.removeItem('lendlog_user');
    
    document.getElementById('user-dashboard').classList.add('hidden');
    document.getElementById('user-dashboard').classList.remove('flex');
    document.getElementById('public-interface').classList.remove('hidden');
    
    showSection('home');
    showToast('Logged out successfully.');
}

function showDashboard() {
    document.getElementById('public-interface').classList.add('hidden');
    const dashboard = document.getElementById('user-dashboard');
    dashboard.classList.remove('hidden');
    dashboard.classList.add('flex');
    
    updateUserDisplay();
    loadAvailableItems();
    loadUserLoans();
}

// ==================== AVATAR/PROFILE PICTURE FUNCTIONS ====================

let cropper = null;
let tempAvatarFile = null;

function triggerAvatarUpload() {
    document.getElementById('avatar-upload-input').click();
}

function previewAvatar(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        showToast('Please select an image file (JPEG, PNG, etc.)');
        event.target.value = '';
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
        showToast('Image must be less than 5MB');
        event.target.value = '';
        return;
    }
    
    tempAvatarFile = file;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        openAvatarCropper(e.target.result);
    };
    reader.readAsDataURL(file);
    
    event.target.value = '';
}

function openAvatarCropper(imageSrc) {
    const modal = document.getElementById('avatar-cropper-modal');
    const img = document.getElementById('cropper-image');
    
    img.src = imageSrc;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    
    img.onload = function() {
        if (cropper) {
            cropper.destroy();
        }
        
        cropper = new Cropper(img, {
            aspectRatio: 1,
            viewMode: 1,
            dragMode: 'move',
            autoCropArea: 0.8,
            restore: false,
            guides: true,
            center: true,
            highlight: false,
            cropBoxMovable: true,
            cropBoxResizable: true,
            toggleDragModeOnDblclick: false,
            minCropBoxWidth: 200,
            minCropBoxHeight: 200
        });
    };
}

function closeAvatarCropper() {
    const modal = document.getElementById('avatar-cropper-modal');
    modal.classList.add('hidden');
    document.body.style.overflow = '';
    
    if (cropper) {
        cropper.destroy();
        cropper = null;
    }
    
    tempAvatarFile = null;
}

function applyCroppedAvatar() {
    if (!cropper) return;
    
    const canvas = cropper.getCroppedCanvas({
        width: 400,
        height: 400,
        fillColor: '#fff',
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
    });
    
    const avatarData = canvas.toDataURL('image/jpeg', 0.9);
    
    pendingAvatarData = avatarData;
    
    updateAvatarPreview('edit-profile-avatar', avatarData);
    
    const removeBtn = document.getElementById('remove-avatar-btn');
    if (removeBtn) {
        removeBtn.classList.remove('hidden');
    }
    
    closeAvatarCropper();
    showToast('Avatar cropped! Click Save to apply changes.');
}

function updateAvatarPreview(baseId, imageData) {
    const img = document.getElementById(`${baseId}-img`);
    const text = document.getElementById(`${baseId}-text`);
    
    if (img && text) {
        img.src = imageData;
        img.classList.remove('hidden');
        text.classList.add('hidden');
    }
}

function removeAvatar(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    pendingAvatarData = 'REMOVE';
    
    const input = document.getElementById('avatar-upload-input');
    if (input) input.value = '';
    
    const initials = currentUser ? 
        (currentUser.firstName.charAt(0) + currentUser.lastName.charAt(0)).toUpperCase() : 
        'JD';
    
    const editImg = document.getElementById('edit-profile-avatar-img');
    const editText = document.getElementById('edit-profile-avatar-text');
    const removeBtn = document.getElementById('remove-avatar-btn');
    
    if (editImg && editText) {
        editImg.src = '';
        editImg.classList.add('hidden');
        editText.textContent = initials;
        editText.classList.remove('hidden');
    }
    
    if (removeBtn) {
        removeBtn.classList.add('hidden');
    }
    
    showToast('Avatar removed. Click Save to apply changes.');
}

function updateAllAvatars(imageData) {
    if (!currentUser) return;
    
    const initials = (currentUser.firstName.charAt(0) + currentUser.lastName.charAt(0)).toUpperCase();
    
    updateAvatarDisplay('user-avatar', imageData, initials);
    updateAvatarDisplay('profile-avatar', imageData, initials);
    updateAvatarDisplay('edit-profile-avatar', imageData, initials);
}

function updateAvatarDisplay(baseId, imageData, initials) {
    const img = document.getElementById(`${baseId}-img`);
    const text = document.getElementById(`${baseId}-text`);
    
    if (!img || !text) return;
    
    if (imageData && imageData !== 'null' && imageData !== '' && imageData !== 'REMOVE') {
        img.src = imageData;
        img.classList.remove('hidden');
        img.onerror = function() {
            img.classList.add('hidden');
            text.textContent = initials;
            text.classList.remove('hidden');
        };
        text.classList.add('hidden');
    } else {
        img.src = '';
        img.classList.add('hidden');
        text.textContent = initials;
        text.classList.remove('hidden');
    }
}

// ==================== PROFILE MANAGEMENT ====================

function openEditProfileModal() {
    if (!currentUser) return;
    
    document.getElementById('edit-firstname').value = currentUser.firstName;
    document.getElementById('edit-lastname').value = currentUser.lastName;
    document.getElementById('edit-email').value = currentUser.email;
    document.getElementById('edit-role').value = currentUser.role;
    
    pendingAvatarData = null;
    
    updateAllAvatars(currentUser.avatar);
    
    const removeBtn = document.getElementById('remove-avatar-btn');
    if (removeBtn) {
        if (currentUser.avatar && currentUser.avatar !== '') {
            removeBtn.classList.remove('hidden');
        } else {
            removeBtn.classList.add('hidden');
        }
    }
    
    openModal('edit-profile-modal');
}

function handleProfileUpdate(event) {
    event.preventDefault();
    
    if (!currentUser) return;
    
    const updates = {
        firstName: document.getElementById('edit-firstname').value.trim(),
        lastName: document.getElementById('edit-lastname').value.trim(),
        email: currentUser.email,
        role: currentUser.role
    };
    
    if (pendingAvatarData === 'REMOVE') {
        updates.avatar = null;
    } else if (pendingAvatarData) {
        updates.avatar = pendingAvatarData;
    }
    
    const result = DataStore.updateUser(currentUser.id, updates);
    
    if (result.success) {
        currentUser = { ...currentUser, ...updates };
        localStorage.setItem('lendlog_user', JSON.stringify(currentUser));
        
        updateUserDisplay();
        loadProfile();
        
        closeModal('edit-profile-modal');
        showToast('Profile updated successfully!');
        
        localStorage.setItem('lendlog_data_update', Date.now());
    } else {
        showToast(result.message || 'Failed to update profile');
    }
    
    pendingAvatarData = null;
}

function updateUserDisplay() {
    if (!currentUser) return;
    
    const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
    
    const nameEl = document.getElementById('user-name');
    const roleEl = document.getElementById('user-role');
    
    if (nameEl) nameEl.textContent = fullName;
    if (roleEl) roleEl.textContent = currentUser.role;
    
    updateAllAvatars(currentUser.avatar);
}

function loadProfile() {
    if (!currentUser) return;
    
    const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
    
    const elements = {
        'profile-name': fullName,
        'profile-fullname': fullName,
        'profile-email': currentUser.email,
        'profile-role': currentUser.role,
        'profile-role-display': currentUser.role
    };
    
    Object.entries(elements).forEach(([id, value]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    });
    
    updateAllAvatars(currentUser.avatar);
    
    const joinDate = currentUser.createdAt ? new Date(currentUser.createdAt) : new Date();
    const joinedEl = document.getElementById('profile-joined');
    if (joinedEl) {
        joinedEl.textContent = joinDate.toLocaleDateString('en-US', { 
            month: 'long', 
            year: 'numeric' 
        });
    }
    
    loadProfileStats();
    loadRecentActivity();
}

function loadProfileStats() {
    if (!currentUser || typeof DataStore === 'undefined') return;
    
    const activeLoans = DataStore.getUserLoans(currentUser.id);
    const history = DataStore.getUserLoanHistory(currentUser.id);
    
    const onTimeReturns = history.filter(record => {
        const returnedDate = new Date(record.returnedDate);
        const dueDate = new Date(record.dueDate);
        return returnedDate <= dueDate;
    }).length;
    
    const stats = {
        activeLoans: activeLoans.length,
        totalBorrowed: history.length + activeLoans.length,
        onTimeReturns: onTimeReturns,
        itemsOnHold: 0
    };
    
    const statElements = {
        'stat-active-loans': stats.activeLoans,
        'stat-total-borrowed': stats.totalBorrowed,
        'stat-on-time': stats.onTimeReturns,
        'stat-current-hold': stats.itemsOnHold
    };
    
    Object.entries(statElements).forEach(([id, value]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    });
}

function loadRecentActivity() {
    const container = document.getElementById('profile-recent-activity');
    if (!container || !currentUser) return;
    
    const loans = DataStore.getUserLoans(currentUser.id);
    const history = DataStore.getUserLoanHistory(currentUser.id);
    
    const activities = [
        ...loans.map(l => ({...l, type: 'active', date: l.borrowedDate})),
        ...history.map(h => ({...h, type: 'returned', date: h.returnedDate}))
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    
    if (activities.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400">
                <i class="fa-solid fa-clock-rotate-left text-3xl mb-2"></i>
                <p class="text-sm">No recent activity</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = activities.map(activity => {
        const isActive = activity.type === 'active';
        const icon = isActive ? 'fa-hand-holding' : 'fa-rotate-left';
        const colorClass = isActive ? 'bg-indigo-100 text-indigo-600' : 'bg-green-100 text-green-600';
        const text = isActive ? `Borrowed ${activity.itemName}` : `Returned ${activity.itemName}`;
        const date = new Date(activity.date).toLocaleDateString();
        
        return `
            <div class="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors activity-item cursor-pointer">
                <div class="w-10 h-10 rounded-full ${colorClass} flex items-center justify-center">
                    <i class="fa-solid ${icon}"></i>
                </div>
                <div class="flex-1">
                    <p class="font-medium text-slate-800 text-sm">${text}</p>
                    <p class="text-xs text-slate-500">${date}</p>
                </div>
                ${isActive ? '<span class="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">Active</span>' : ''}
            </div>
        `;
    }).join('');
}

function changeCoverPhoto() {
    showToast('Cover photo feature coming soon!');
}

// ==================== ITEM BROWSING ====================

function loadAvailableItems() {
    availableItems = DataStore.getAvailableItems();
    renderItems(availableItems);
    updateLandingStats();
}

function renderItems(items) {
    const grid = document.getElementById('items-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (items.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fa-solid fa-box-open text-4xl text-slate-300 mb-4"></i>
                <p class="text-slate-500">No items available at the moment.</p>
            </div>
        `;
        return;
    }
    
    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer';
        card.onclick = () => showItemDetail(item);
        
        card.innerHTML = `
            <div class="h-48 bg-slate-200 relative item-image-container">
                <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover">
                <span class="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    Available
                </span>
            </div>
            <div class="p-5">
                <div class="flex justify-between items-start mb-2">
                    <div>
                        <h3 class="font-bold text-lg text-slate-800">${item.name}</h3>
                        <p class="text-sm text-slate-500">${item.category} / ${item.subcategory}</p>
                    </div>
                </div>
                <p class="text-sm text-slate-600 mb-4 line-clamp-2">${item.description}</p>
                <div class="flex justify-between items-center pt-2 border-t border-slate-100">
                    <span class="text-xs text-slate-500">
                        <i class="fa-regular fa-clock mr-1"></i> Max ${item.maxLoanDays} days
                    </span>
                    <button onclick="event.stopPropagation(); borrowItem('${item.id}')" class="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
                        Borrow
                    </button>
                </div>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

function searchItems() {
    const query = document.getElementById('search-items').value.toLowerCase();
    const filtered = availableItems.filter(item => 
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.subcategory.toLowerCase().includes(query)
    );
    renderItems(filtered);
}

function showItemDetail(item) {
    const modal = document.getElementById('item-detail-modal');
    const content = document.getElementById('item-detail-content');
    
    content.innerHTML = `
        <div class="relative">
            <div class="h-64 bg-slate-200">
                <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover">
                <button onclick="closeModal('item-detail-modal')" class="absolute top-4 right-4 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center text-slate-600 hover:bg-white">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="p-6">
                <div class="flex justify-between items-start mb-4">
                    <div>
                        <span class="text-xs font-semibold text-indigo-600 uppercase tracking-wide">${item.category}</span>
                        <h2 class="text-2xl font-bold text-slate-800 mt-1">${item.name}</h2>
                    </div>
                    <span class="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                        Available
                    </span>
                </div>
                
                <div class="space-y-4 mb-6">
                    <div class="flex items-center gap-3 text-sm text-slate-600">
                        <i class="fa-solid fa-location-dot text-slate-400 w-5"></i>
                        <span>Location: ${item.location}</span>
                    </div>
                    <div class="flex items-center gap-3 text-sm text-slate-600">
                        <i class="fa-solid fa-clock text-slate-400 w-5"></i>
                        <span>Max loan period: ${item.maxLoanDays} days</span>
                    </div>
                    <div class="flex items-center gap-3 text-sm text-slate-600">
                        <i class="fa-solid fa-star text-slate-400 w-5"></i>
                        <span>Condition: ${item.condition}</span>
                    </div>
                </div>
                
                <p class="text-slate-600 mb-6">${item.description}</p>
                
                <button onclick="borrowItem('${item.id}'); closeModal('item-detail-modal');" class="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors">
                    Borrow This Item
                </button>
            </div>
        </div>
    `;
    
    openModal('item-detail-modal');
}

// ==================== BORROWING OPERATIONS ====================

let currentBorrowItem = null;

function borrowItem(itemId) {
    if (!currentUser) {
        showToast('Please log in to borrow items.');
        openModal('login-modal');
        return;
    }
    
    const item = DataStore.getItemById(itemId);
    if (!item) return;
    
    currentBorrowItem = item;
    
    document.getElementById('borrow-item-id').value = item.id;
    document.getElementById('borrow-item-name').textContent = item.name;
    document.getElementById('borrow-item-category').textContent = `${item.category} / ${item.subcategory}`;
    document.getElementById('borrow-item-image').src = item.image;
    document.getElementById('borrow-item-available').textContent = item.quantity || 1;
    
    const today = new Date();
    const maxDate = new Date();
    maxDate.setDate(today.getDate() + (item.maxLoanDays || 14));
    
    const borrowDateInput = document.getElementById('borrow-date');
    const returnDateInput = document.getElementById('borrow-return-date');
    
    borrowDateInput.valueAsDate = today;
    borrowDateInput.min = today.toISOString().split('T')[0];
    
    returnDateInput.valueAsDate = maxDate;
    returnDateInput.min = today.toISOString().split('T')[0];
    returnDateInput.max = maxDate.toISOString().split('T')[0];
    
    document.getElementById('borrow-quantity').value = 1;
    document.getElementById('borrow-quantity').max = item.quantity || 1;
    document.getElementById('borrow-reason').value = '';
    
    openModal('borrow-request-modal');
}

function adjustQuantity(delta) {
    const input = document.getElementById('borrow-quantity');
    const current = parseInt(input.value) || 1;
    const max = parseInt(input.max) || 1;
    const min = parseInt(input.min) || 1;
    
    const newValue = current + delta;
    if (newValue >= min && newValue <= max) {
        input.value = newValue;
    }
}

function handleBorrowRequest(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const itemId = formData.get('itemId');
    const borrowDate = formData.get('borrowDate');
    const returnDate = formData.get('returnDate');
    const quantity = parseInt(formData.get('quantity')) || 1;
    const reason = formData.get('reason');
    
    const item = DataStore.getItemById(itemId);
    if (!item) {
        showToast('Item not found.');
        return;
    }
    
    const borrow = new Date(borrowDate);
    const return_ = new Date(returnDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (borrow < today) {
        showToast('Borrow date cannot be in the past.');
        return;
    }
    
    if (return_ <= borrow) {
        showToast('Return date must be after borrow date.');
        return;
    }
    
    const daysDiff = Math.ceil((return_ - borrow) / (1000 * 60 * 60 * 24));
    if (daysDiff > (item.maxLoanDays || 14)) {
        showToast(`Maximum loan period is ${item.maxLoanDays || 14} days.`);
        return;
    }
    
    const result = DataStore.createLoan(itemId, currentUser.id, {
        borrowDate: borrowDate,
        dueDate: returnDate,
        quantity: quantity,
        reason: reason,
        requestDate: new Date().toISOString().split('T')[0]
    });
    
    if (result.success) {
        showToast(`Borrow request submitted for ${quantity} x "${item.name}"!`);
        closeModal('borrow-request-modal');
        
        loadAvailableItems();
        loadUserLoans();
        
        localStorage.setItem('lendlog_data_update', Date.now());
    } else {
        showToast(result.message || 'Failed to submit borrow request.');
    }
}

function loadUserLoans() {
    if (!currentUser) return;
    
    userLoans = DataStore.getUserLoans(currentUser.id);
    renderUserLoans();
    updateMyItemsBadge();
}

function renderUserLoans() {
    const tbody = document.getElementById('active-loans-body');
    const emptyMsg = document.getElementById('no-loans-msg');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (userLoans.length === 0) {
        emptyMsg.classList.remove('hidden');
        return;
    }
    
    emptyMsg.classList.add('hidden');
    
    userLoans.forEach(loan => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition-colors';
        
        const dueDate = new Date(loan.dueDate);
        const today = new Date();
        const daysRemaining = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
        
        let dueDateClass = '';
        let dueDateText = loan.dueDate;
        
        if (daysRemaining < 0) {
            dueDateClass = 'due-overdue';
            dueDateText = `${loan.dueDate} (${Math.abs(daysRemaining)} days overdue)`;
        } else if (daysRemaining <= 3) {
            dueDateClass = 'due-soon';
            dueDateText = `${loan.dueDate} (${daysRemaining} days left)`;
        }
        
        tr.innerHTML = `
            <td class="p-4">
                <div class="font-bold text-slate-800">${loan.itemName}</div>
                <div class="text-xs text-slate-500">${loan.itemCategory}</div>
            </td>
            <td class="p-4 text-slate-600">${loan.borrowedDate}</td>
            <td class="p-4 ${dueDateClass}">${dueDateText}</td>
            <td class="p-4">
                <span class="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Active</span>
            </td>
            <td class="p-4 text-right">
                <button onclick="returnItem('${loan.id}')" class="text-indigo-600 hover:text-indigo-800 text-sm font-medium mr-3">
                    Return
                </button>
                ${loan.renewalCount < 2 ? `
                    <button onclick="renewLoan('${loan.id}')" class="text-emerald-600 hover:text-emerald-800 text-sm font-medium">
                        Renew
                    </button>
                ` : ''}
            </td>
        `;
        
        tbody.appendChild(tr);
    });
}

function updateMyItemsBadge() {
    const badge = document.getElementById('my-items-badge');
    if (badge) {
        if (userLoans.length > 0) {
            badge.textContent = userLoans.length;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }
}

let currentReturnLoan = null;

function returnItem(loanId) {
    const loan = userLoans.find(l => l.id === loanId);
    if (!loan) return;
    
    currentReturnLoan = loan;
    
    document.getElementById('return-loan-id').value = loan.id;
    document.getElementById('return-item-name').textContent = loan.itemName;
    document.getElementById('return-loan-details').textContent = `Borrowed on: ${loan.borrowedDate} | Due: ${loan.dueDate}`;
    document.getElementById('return-quantity').textContent = loan.quantity || 1;
    
    const today = new Date();
    document.getElementById('return-date').valueAsDate = today;
    document.getElementById('return-date').max = today.toISOString().split('T')[0];
    
    document.getElementById('return-condition').value = '';
    document.getElementById('return-notes').value = '';
    removeReturnPhoto();
    
    openModal('return-equipment-modal');
}

function previewReturnPhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (file.size > 5 * 1024 * 1024) {
        showToast('Photo must be less than 5MB.');
        event.target.value = '';
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const preview = document.getElementById('return-photo-preview');
        const placeholder = document.getElementById('return-photo-placeholder');
        const removeBtn = document.getElementById('remove-return-photo-btn');
        const label = document.getElementById('return-photo-label');
        
        preview.src = e.target.result;
        preview.classList.remove('hidden');
        placeholder.classList.add('hidden');
        removeBtn.classList.remove('hidden');
        label.classList.remove('border-dashed', 'hover:bg-indigo-50');
        label.classList.add('border-solid');
    };
    reader.readAsDataURL(file);
}

function removeReturnPhoto(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    const input = document.getElementById('return-photo-input');
    const preview = document.getElementById('return-photo-preview');
    const placeholder = document.getElementById('return-photo-placeholder');
    const removeBtn = document.getElementById('remove-return-photo-btn');
    const label = document.getElementById('return-photo-label');
    
    input.value = '';
    preview.src = '';
    preview.classList.add('hidden');
    placeholder.classList.remove('hidden');
    removeBtn.classList.add('hidden');
    label.classList.add('border-dashed', 'hover:bg-indigo-50');
    label.classList.remove('border-solid');
}

function handleReturnEquipment(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const loanId = formData.get('loanId');
    const returnDate = formData.get('returnDate');
    const condition = formData.get('condition');
    const notes = formData.get('notes');
    const photoInput = document.getElementById('return-photo-input');
    
    if (!photoInput.files || photoInput.files.length === 0) {
        showToast('Please upload a photo of the equipment.');
        return;
    }
    
    const photoFile = photoInput.files[0];
    const reader = new FileReader();
    
    reader.onload = function(fileEvent) {
        const photoData = fileEvent.target.result;
        
        const result = DataStore.returnItem(loanId, 'user', {
            returnDate: returnDate,
            condition: condition,
            conditionNotes: notes,
            returnPhoto: photoData,
            actualReturnDate: new Date().toISOString()
        });
        
        if (result.success) {
            showToast(`Equipment returned successfully! Condition: ${condition}`);
            closeModal('return-equipment-modal');
            
            loadUserLoans();
            loadAvailableItems();
            loadHistory();
            
            localStorage.setItem('lendlog_data_update', Date.now());
        } else {
            showToast(result.message || 'Failed to process return.');
        }
    };
    
    reader.readAsDataURL(photoFile);
}

function renewLoan(loanId) {
    const result = DataStore.renewLoan(loanId);
    
    if (result.success) {
        showToast(`Loan extended! New due date: ${result.loan.dueDate}`);
        loadUserLoans();
    } else {
        showToast(result.message || 'Cannot renew loan.');
    }
}

// ==================== HISTORY ====================

function loadHistory() {
    if (!currentUser) return;
    
    const history = DataStore.getUserLoanHistory(currentUser.id);
    renderHistory(history);
}

function renderHistory(history) {
    const container = document.getElementById('history-list');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (history.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12">
                <i class="fa-solid fa-clock-rotate-left text-4xl text-slate-300 mb-4"></i>
                <p class="text-slate-500">No borrowing history yet.</p>
            </div>
        `;
        return;
    }
    
    history.sort((a, b) => new Date(b.returnedDate) - new Date(a.returnedDate));
    
    history.forEach(record => {
        const div = document.createElement('div');
        div.className = 'bg-white p-4 rounded-lg border border-slate-200 flex justify-between items-center';
        
        const onTime = new Date(record.returnedDate) <= new Date(record.dueDate);
        
        div.innerHTML = `
            <div class="flex items-center gap-4">
                <div class="w-10 h-10 rounded-full ${onTime ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'} flex items-center justify-center">
                    <i class="fa-solid fa-rotate-left"></i>
                </div>
                <div>
                    <p class="font-bold text-slate-800">${record.itemName}</p>
                    <p class="text-xs text-slate-500">Returned on ${record.returnedDate}</p>
                </div>
            </div>
            <span class="text-xs font-bold ${onTime ? 'text-green-600 bg-green-50' : 'text-amber-600 bg-amber-50'} px-2 py-1 rounded">
                ${onTime ? 'On Time' : 'Late'}
            </span>
        `;
        
        container.appendChild(div);
    });
}

// ==================== STATS & UPDATES ====================

function updateLandingStats() {
    const stats = DataStore.getStatistics();
    const countEl = document.getElementById('available-count');
    if (countEl) {
        countEl.textContent = `${stats.availableItems} Items`;
    }
    
    const textEl = document.getElementById('available-items-text');
    if (textEl) {
        textEl.textContent = `${stats.availableItems} items available for borrowing`;
    }
}

function updateUI() {
    if (currentUser) {
        loadUserLoans();
        updateMyItemsBadge();
    }
    loadAvailableItems();
}

// ==================== UTILITY ====================

function showToast(message) {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toast-message');
    
    msgEl.textContent = message;
    toast.classList.remove('translate-y-20', 'opacity-0');
    
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        document.querySelectorAll('[id$="-modal"]').forEach(modal => {
            if (!modal.classList.contains('hidden')) {
                closeModal(modal.id);
            }
        });
    }
});