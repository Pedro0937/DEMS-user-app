/**
 * LendLog Shared Data Store
 * Simulates a backend database for the borrowing system
 * Both End User and Admin interfaces read/write to this store
 */

const DataStore = (function() {
    // Private data - simulates database tables
    let _users = [
        {
            id: 'USR001',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john.doe@school.edu',
            role: 'Student',
            password: 'password123', // In real app, this would be hashed
            status: 'Active',
            avatar: 'JD',
            createdAt: '2023-09-01'
        },
        {
            id: 'USR002',
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'jane.smith@school.edu',
            role: 'Teacher',
            password: 'password123',
            status: 'Active',
            avatar: 'JS',
            createdAt: '2023-09-02'
        },
        {
            id: 'USR003',
            firstName: 'Mike',
            lastName: 'Johnson',
            email: 'mike.j@school.edu',
            role: 'School Staff',
            password: 'password123',
            status: 'Active',
            avatar: 'MJ',
            createdAt: '2023-09-03'
        }
    ];

    let _inventory = [
        {
            id: 'ITEM001',
            name: 'MacBook Pro 16"',
            category: 'Electronics',
            subcategory: 'Laptops',
            description: 'High-performance laptop for design work',
            status: 'Available',
            condition: 'Excellent',
            location: 'Tech Library',
            maxLoanDays: 14,
            image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca4?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            addedDate: '2023-01-15',
            lastMaintenance: '2023-10-01'
        },
        {
            id: 'ITEM002',
            name: 'Design Principles',
            category: 'Books',
            subcategory: 'Design',
            description: 'Comprehensive guide to design fundamentals',
            status: 'Available',
            condition: 'Good',
            location: 'Main Library',
            maxLoanDays: 30,
            image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            addedDate: '2023-02-10',
            lastMaintenance: null
        },
        {
            id: 'ITEM003',
            name: 'DSLR Camera Kit',
            category: 'Media Equipment',
            subcategory: 'Cameras',
            description: 'Professional photography equipment with lenses',
            status: 'Available',
            condition: 'Good',
            location: 'Media Center',
            maxLoanDays: 7,
            image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            addedDate: '2023-03-05',
            lastMaintenance: '2023-09-15'
        },
        {
            id: 'ITEM004',
            name: 'Microscope Set',
            category: 'Lab Equipment',
            subcategory: 'Biology',
            description: 'Advanced microscope for biology labs',
            status: 'Available',
            condition: 'Excellent',
            location: 'Science Lab',
            maxLoanDays: 3,
            image: 'https://images.unsplash.com/photo-1581093458791-9f3c3900df4b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            addedDate: '2023-04-20',
            lastMaintenance: '2023-10-10'
        },
        {
            id: 'ITEM005',
            name: 'iPad Pro 12.9"',
            category: 'Electronics',
            subcategory: 'Tablets',
            description: 'Tablet for digital note-taking and design',
            status: 'Available',
            condition: 'Excellent',
            location: 'Tech Library',
            maxLoanDays: 14,
            image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            addedDate: '2023-05-12',
            lastMaintenance: '2023-09-20'
        },
        {
            id: 'ITEM006',
            name: 'Calculus Textbook Vol. 1',
            category: 'Books',
            subcategory: 'Mathematics',
            description: 'Essential calculus textbook for STEM students',
            status: 'Borrowed',
            condition: 'Good',
            location: 'Main Library',
            maxLoanDays: 30,
            image: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
            addedDate: '2023-01-20',
            lastMaintenance: null
        }
    ];

    let _loans = [
        {
            id: 'LOAN001',
            itemId: 'ITEM006',
            itemName: 'Calculus Textbook Vol. 1',
            itemCategory: 'Books',
            borrowerId: 'USR001',
            borrowerName: 'John Doe',
            borrowerEmail: 'john.doe@school.edu',
            borrowerRole: 'Student',
            borrowedDate: '2023-10-15',
            dueDate: '2023-11-14',
            returnedDate: null,
            status: 'Active',
            renewalCount: 0,
            notes: ''
        }
    ];

    let _loanHistory = [
        {
            id: 'HIST001',
            itemId: 'ITEM003',
            itemName: 'DSLR Camera Kit',
            borrowerId: 'USR002',
            borrowerName: 'Jane Smith',
            borrowedDate: '2023-09-01',
            dueDate: '2023-09-08',
            returnedDate: '2023-09-07',
            status: 'Returned',
            notes: 'Returned in excellent condition'
        }
    ];

    let _admins = [
        {
            id: 'ADM001',
            email: 'admin@school.edu',
            password: 'admin123', // In real app, hashed
            name: 'System Administrator',
            role: 'Super Admin',
            lastLogin: null
        }
    ];

    // Event system for real-time updates
    let _subscribers = [];

    // Private methods
    function _notify(eventType, data) {
        _subscribers.forEach(callback => {
            try {
                callback(eventType, data);
            } catch (e) {
                console.error('Error notifying subscriber:', e);
            }
        });
        
        // Also dispatch custom event for cross-window communication
        if (typeof window !== 'undefined') {
            const event = new CustomEvent('datastore-update', {
                detail: { type: eventType, data: data }
            });
            window.dispatchEvent(event);
        }
    }

    function _generateId(prefix) {
        return prefix + Date.now().toString(36).toUpperCase();
    }

    function _calculateDueDate(maxDays) {
        const date = new Date();
        date.setDate(date.getDate() + maxDays);
        return date.toISOString().split('T')[0];
    }

    // Public API
    return {
        // ==================== USER MANAGEMENT ====================
        
        /**
         * Authenticate user login
         */
        authenticateUser: function(email, password) {
            const user = _users.find(u => u.email === email && u.password === password);
            if (user) {
                return {
                    success: true,
                    user: {
                        id: user.id,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        email: user.email,
                        role: user.role,
                        avatar: user.avatar
                    }
                };
            }
            return { success: false, message: 'Invalid credentials' };
        },

        /**
         * Register new user
         */
        registerUser: function(userData) {
            // Check if email exists
            if (_users.find(u => u.email === userData.email)) {
                return { success: false, message: 'Email already registered' };
            }

            const newUser = {
                id: _generateId('USR'),
                ...userData,
                status: 'Active',
                avatar: (userData.firstName[0] + userData.lastName[0]).toUpperCase(),
                createdAt: new Date().toISOString().split('T')[0]
            };

            _users.push(newUser);
            _notify('USER_CREATED', newUser);
            
            return {
                success: true,
                user: {
                    id: newUser.id,
                    firstName: newUser.firstName,
                    lastName: newUser.lastName,
                    email: newUser.email,
                    role: newUser.role,
                    avatar: newUser.avatar
                }
            };
        },

        /**
         * Get all users (for admin)
         */
        getAllUsers: function() {
            return _users.map(u => ({
                id: u.id,
                firstName: u.firstName,
                lastName: u.lastName,
                email: u.email,
                role: u.role,
                status: u.status,
                avatar: u.avatar,
                createdAt: u.createdAt
            }));
        },

        /**
         * Get user by ID
         */
        getUserById: function(userId) {
            return _users.find(u => u.id === userId);
        },

        /**
         * Update user
         */
        updateUser: function(userId, updates) {
            const index = _users.findIndex(u => u.id === userId);
            if (index === -1) return { success: false, message: 'User not found' };

            _users[index] = { ..._users[index], ...updates };
            _notify('USER_UPDATED', _users[index]);
            return { success: true, user: _users[index] };
        },

        /**
         * Delete user
         */
        deleteUser: function(userId) {
            const index = _users.findIndex(u => u.id === userId);
            if (index === -1) return { success: false, message: 'User not found' };

            const deleted = _users.splice(index, 1)[0];
            _notify('USER_DELETED', deleted);
            return { success: true };
        },

        // ==================== INVENTORY MANAGEMENT ====================

        /**
         * Get all inventory items
         */
        getAllItems: function() {
            return _inventory.map(item => ({
                ...item,
                isAvailable: item.status === 'Available'
            }));
        },

        /**
         * Get available items only (for end users)
         */
        getAvailableItems: function() {
            return _inventory.filter(item => item.status === 'Available');
        },

        /**
         * Get item by ID
         */
        getItemById: function(itemId) {
            return _inventory.find(item => item.id === itemId);
        },

        /**
         * Add new item (admin)
         */
        addItem: function(itemData) {
            const newItem = {
                id: _generateId('ITEM'),
                ...itemData,
                status: 'Available',
                addedDate: new Date().toISOString().split('T')[0]
            };

            _inventory.push(newItem);
            _notify('ITEM_CREATED', newItem);
            return { success: true, item: newItem };
        },

        /**
         * Update item
         */
        updateItem: function(itemId, updates) {
            const index = _inventory.findIndex(i => i.id === itemId);
            if (index === -1) return { success: false, message: 'Item not found' };

            _inventory[index] = { ..._inventory[index], ...updates };
            _notify('ITEM_UPDATED', _inventory[index]);
            return { success: true, item: _inventory[index] };
        },

        /**
         * Delete item
         */
        deleteItem: function(itemId) {
            const index = _inventory.findIndex(i => i.id === itemId);
            if (index === -1) return { success: false, message: 'Item not found' };

            // Check if item is currently borrowed
            const activeLoan = _loans.find(l => l.itemId === itemId && l.status === 'Active');
            if (activeLoan) {
                return { success: false, message: 'Cannot delete item with active loan' };
            }

            const deleted = _inventory.splice(index, 1)[0];
            _notify('ITEM_DELETED', deleted);
            return { success: true };
        },

        // ==================== LOAN/BORROWING OPERATIONS ====================

        /**
         * Create new loan (when user borrows item)
         */
        createLoan: function(itemId, borrowerId) {
            const item = _inventory.find(i => i.id === itemId);
            const borrower = _users.find(u => u.id === borrowerId);

            if (!item) return { success: false, message: 'Item not found' };
            if (!borrower) return { success: false, message: 'User not found' };
            if (item.status !== 'Available') {
                return { success: false, message: 'Item is not available for borrowing' };
            }

            // Check if user already has this item
            const existingLoan = _loans.find(l => 
                l.itemId === itemId && 
                l.borrowerId === borrowerId && 
                l.status === 'Active'
            );
            if (existingLoan) {
                return { success: false, message: 'You already have this item on loan' };
            }

            const dueDate = _calculateDueDate(item.maxLoanDays);

            const newLoan = {
                id: _generateId('LOAN'),
                itemId: item.id,
                itemName: item.name,
                itemCategory: item.category,
                borrowerId: borrower.id,
                borrowerName: `${borrower.firstName} ${borrower.lastName}`,
                borrowerEmail: borrower.email,
                borrowerRole: borrower.role,
                borrowedDate: new Date().toISOString().split('T')[0],
                dueDate: dueDate,
                returnedDate: null,
                status: 'Active',
                renewalCount: 0,
                notes: ''
            };

            // Update item status
            item.status = 'Borrowed';

            _loans.push(newLoan);
            _notify('LOAN_CREATED', newLoan);
            _notify('ITEM_STATUS_CHANGED', { itemId: item.id, status: 'Borrowed' });

            return { success: true, loan: newLoan };
        },

        /**
         * Return item (user initiates return, admin confirms)
         */
        returnItem: function(loanId, returnedBy = 'user') {
            const loanIndex = _loans.findIndex(l => l.id === loanId);
            if (loanIndex === -1) return { success: false, message: 'Loan not found' };

            const loan = _loans[loanIndex];
            if (loan.status !== 'Active') {
                return { success: false, message: 'Loan is not active' };
            }

            const item = _inventory.find(i => i.id === loan.itemId);
            if (!item) return { success: false, message: 'Item not found' };

            // Update loan
            loan.status = 'Returned';
            loan.returnedDate = new Date().toISOString().split('T')[0];

            // Move to history
            _loanHistory.push({ ...loan });

            // Remove from active loans
            _loans.splice(loanIndex, 1);

            // Update item status back to available
            item.status = 'Available';

            _notify('LOAN_RETURNED', loan);
            _notify('ITEM_STATUS_CHANGED', { itemId: item.id, status: 'Available' });

            return { success: true, loan: loan };
        },

        /**
         * Get active loans for a specific user
         */
        getUserLoans: function(userId) {
            return _loans.filter(l => l.borrowerId === userId && l.status === 'Active');
        },

        /**
         * Get all active loans (for admin)
         */
        getAllActiveLoans: function() {
            return _loans.filter(l => l.status === 'Active');
        },

        /**
         * Get loan history for a user
         */
        getUserLoanHistory: function(userId) {
            return _loanHistory.filter(h => h.borrowerId === userId);
        },

        /**
         * Get all loan history (for admin)
         */
        getAllLoanHistory: function() {
            return _loanHistory;
        },

        /**
         * Renew loan (extend due date)
         */
        renewLoan: function(loanId) {
            const loan = _loans.find(l => l.id === loanId);
            if (!loan) return { success: false, message: 'Loan not found' };
            if (loan.status !== 'Active') {
                return { success: false, message: 'Cannot renew inactive loan' };
            }
            if (loan.renewalCount >= 2) {
                return { success: false, message: 'Maximum renewals reached' };
            }

            const item = _inventory.find(i => i.id === loan.itemId);
            const currentDue = new Date(loan.dueDate);
            currentDue.setDate(currentDue.getDate() + item.maxLoanDays);
            
            loan.dueDate = currentDue.toISOString().split('T')[0];
            loan.renewalCount++;

            _notify('LOAN_RENEWED', loan);
            return { success: true, loan: loan };
        },

        /**
         * Mark item as overdue (admin function)
         */
        markOverdue: function(loanId) {
            const loan = _loans.find(l => l.id === loanId);
            if (!loan) return { success: false, message: 'Loan not found' };

            loan.status = 'Overdue';
            _notify('LOAN_OVERDUE', loan);
            return { success: true, loan: loan };
        },

        // ==================== ADMIN AUTHENTICATION ====================

        /**
         * Authenticate admin
         */
        authenticateAdmin: function(email, password) {
            const admin = _admins.find(a => a.email === email && a.password === password);
            if (admin) {
                admin.lastLogin = new Date().toISOString();
                return {
                    success: true,
                    admin: {
                        id: admin.id,
                        email: admin.email,
                        name: admin.name,
                        role: admin.role
                    }
                };
            }
            return { success: false, message: 'Invalid admin credentials' };
        },

        // ==================== STATISTICS & REPORTS ====================

        /**
         * Get system statistics
         */
        getStatistics: function() {
            const now = new Date();
            
            return {
                totalUsers: _users.length,
                totalItems: _inventory.length,
                availableItems: _inventory.filter(i => i.status === 'Available').length,
                borrowedItems: _inventory.filter(i => i.status === 'Borrowed').length,
                maintenanceItems: _inventory.filter(i => i.status === 'Maintenance').length,
                activeLoans: _loans.filter(l => l.status === 'Active').length,
                overdueLoans: _loans.filter(l => {
                    if (l.status !== 'Active') return false;
                    return new Date(l.dueDate) < now;
                }).length,
                totalLoanHistory: _loanHistory.length,
                inventoryValue: _inventory.reduce((sum, item) => {
                    // Mock value calculation based on category
                    const values = {
                        'Electronics': 2000,
                        'Books': 80,
                        'Media Equipment': 1500,
                        'Lab Equipment': 3000,
                        'Furniture': 500
                    };
                    return sum + (values[item.category] || 100);
                }, 0)
            };
        },

        /**
         * Get overdue items list
         */
        getOverdueItems: function() {
            const now = new Date();
            return _loans.filter(l => {
                if (l.status !== 'Active') return false;
                return new Date(l.dueDate) < now;
            }).map(l => ({
                ...l,
                daysOverdue: Math.floor((now - new Date(l.dueDate)) / (1000 * 60 * 60 * 24))
            }));
        },

        // ==================== EVENT SUBSCRIPTION ====================

        /**
         * Subscribe to data changes
         */
        subscribe: function(callback) {
            _subscribers.push(callback);
            return () => {
                const index = _subscribers.indexOf(callback);
                if (index > -1) _subscribers.splice(index, 1);
            };
        },

        /**
         * Force refresh (for cross-tab communication)
         */
        refresh: function() {
            _notify('REFRESH', {});
        },

        // ==================== DEBUG & UTILITIES ====================

        /**
         * Reset all data (for testing)
         */
        resetData: function() {
            _loans = [];
            _loanHistory = [];
            _inventory.forEach(item => item.status = 'Available');
            _notify('DATA_RESET', {});
        },

        /**
         * Export all data (for backup)
         */
        exportData: function() {
            return {
                users: _users,
                inventory: _inventory,
                loans: _loans,
                history: _loanHistory,
                exportedAt: new Date().toISOString()
            };
        },

        /**
         * Get current state summary
         */
        getStateSummary: function() {
            return {
                users: _users.length,
                inventory: _inventory.length,
                activeLoans: _loans.length,
                history: _loanHistory.length
            };
        }
    };
})();

// Make available globally
if (typeof window !== 'undefined') {
    window.DataStore = DataStore;
}

// For module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataStore;
}

// ==================== EDIT & DELETE INVENTORY FUNCTIONS ====================

let currentEditImageFile = null;
let currentEditItemId = null;

// Open Edit Modal with item data
function editItem(itemId) {
    const item = DataStore.getItemById(itemId);
    if (!item) {
        showToast('Item not found');
        return;
    }
    
    currentEditItemId = itemId;
    currentEditImageFile = null;
    
    // Populate form fields
    document.getElementById('edit-item-id').value = itemId;
    document.getElementById('edit-item-name').value = item.name || '';
    document.getElementById('edit-item-category').value = item.category || 'Electronics';
    document.getElementById('edit-item-subcategory').value = item.subcategory || '';
    document.getElementById('edit-item-description').value = item.description || '';
    document.getElementById('edit-item-location').value = item.location || '';
    document.getElementById('edit-item-maxloandays').value = item.maxLoanDays || 14;
    document.getElementById('edit-item-status').value = item.status || 'Available';
    
    // Set current image preview
    const currentImage = item.image || 'https://images.unsplash.com/photo-1581093458791-9f3c3900df4b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80';
    document.getElementById('edit-item-current-image').src = currentImage;
    
    // Reset image upload
    document.getElementById('edit-item-image-input').value = '';
    document.getElementById('edit-image-preview').classList.add('hidden');
    document.getElementById('edit-image-preview-container').classList.remove('hidden');
    document.getElementById('edit-remove-image-btn').classList.add('hidden');
    
    // Close detail modal if open
    closeItemDetailModal();
    
    // Open edit modal
    openModal('edit-item-modal');
}

// Preview image for edit modal
function previewEditImage(event) {
    const file = event.target.files[0];
    if (file) {
        currentEditImageFile = file;
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const preview = document.getElementById('edit-image-preview');
            const previewContainer = document.getElementById('edit-image-preview-container');
            const removeBtn = document.getElementById('edit-remove-image-btn');
            
            preview.src = e.target.result;
            preview.classList.remove('hidden');
            previewContainer.classList.add('hidden');
            removeBtn.classList.remove('hidden');
        };
        
        reader.readAsDataURL(file);
    }
}

// Remove image selection in edit modal
function removeEditImage(event) {
    event.preventDefault();
    event.stopPropagation();
    
    currentEditImageFile = null;
    const fileInput = document.getElementById('edit-item-image-input');
    const preview = document.getElementById('edit-image-preview');
    const previewContainer = document.getElementById('edit-image-preview-container');
    const removeBtn = document.getElementById('edit-remove-image-btn');
    
    fileInput.value = '';
    preview.src = '';
    preview.classList.add('hidden');
    previewContainer.classList.remove('hidden');
    removeBtn.classList.add('hidden');
}

// Handle Edit Item Form Submission
function handleEditItem(e) {
    e.preventDefault();
    
    if (!currentEditItemId) {
        showToast('Error: No item selected for editing');
        return;
    }
    
    const form = e.target;
    const formData = new FormData(form);
    
    const updatedData = {
        name: formData.get('name'),
        category: formData.get('category'),
        subcategory: formData.get('subcategory'),
        description: formData.get('description'),
        location: formData.get('location'),
        maxLoanDays: parseInt(formData.get('maxLoanDays')) || 14,
        status: formData.get('status')
    };
    
    // Handle image update
    if (currentEditImageFile) {
        const reader = new FileReader();
        reader.onload = function(evt) {
            updatedData.image = evt.target.result;
            saveItemChanges(currentEditItemId, updatedData, form);
        };
        reader.readAsDataURL(currentEditImageFile);
    } else {
        // Keep existing image (don't change it)
        saveItemChanges(currentEditItemId, updatedData, form);
    }
}

// Save item changes to DataStore
function saveItemChanges(itemId, updatedData, form) {
    // Check if DataStore has updateItem method, otherwise use alternative
    let result;
    
    if (typeof DataStore.updateItem === 'function') {
        result = DataStore.updateItem(itemId, updatedData);
    } else {
        // Alternative: Get item directly and update
        const items = DataStore.getAllItems ? DataStore.getAllItems() : [];
        const itemIndex = items.findIndex(item => item.id === itemId);
        
        if (itemIndex !== -1) {
            // Merge updates with existing item
            items[itemIndex] = { ...items[itemIndex], ...updatedData };
            
            // Save back to storage if method exists
            if (DataStore.saveItems) {
                DataStore.saveItems(items);
            }
            
            result = { success: true, item: items[itemIndex] };
        } else {
            result = { success: false, message: 'Item not found' };
        }
    }
    
    if (result && result.success) {
        showToast(`Item "${updatedData.name}" updated successfully!`);
        closeModal('edit-item-modal');
        form.reset();
        currentEditItemId = null;
        currentEditImageFile = null;
        loadInventory();
        
        // Notify other tabs
        localStorage.setItem('lendlog_data_update', Date.now());
        
        // Refresh overview if visible
        if (!document.getElementById('admin-overview').classList.contains('hidden')) {
            loadOverview();
        }
    } else {
        showToast(result && result.message ? result.message : 'Failed to update item');
    }
}

// Delete Item Function
function deleteItem(itemId) {
    // Get item details for confirmation message
    const item = DataStore.getItemById(itemId);
    const itemName = item ? item.name : 'this item';
    
    // Show confirmation dialog
    const confirmed = confirm(`Are you sure you want to delete "${itemName}"?\n\nThis action cannot be undone.`);
    
    if (!confirmed) {
        return;
    }
    
    // Check if item is currently borrowed
    if (item && item.status === 'Borrowed') {
        alert(`Cannot delete "${itemName}" because it is currently borrowed.\nPlease process the return first.`);
        return;
    }
    
    // Perform deletion
    let result;
    
    if (typeof DataStore.deleteItem === 'function') {
        result = DataStore.deleteItem(itemId);
    } else {
        // Alternative deletion method
        const items = DataStore.getAllItems ? DataStore.getAllItems() : [];
        const itemIndex = items.findIndex(item => item.id === itemId);
        
        if (itemIndex !== -1) {
            const deletedItem = items.splice(itemIndex, 1)[0];
            
            // Save back to storage if method exists
            if (DataStore.saveItems) {
                DataStore.saveItems(items);
            }
            
            result = { success: true, item: deletedItem };
        } else {
            result = { success: false, message: 'Item not found' };
        }
    }
    
    if (result && result.success) {
        showToast(`Item "${itemName}" deleted successfully`);
        loadInventory();
        
        // Close detail modal if open
        closeItemDetailModal();
        
        // Notify other tabs
        localStorage.setItem('lendlog_data_update', Date.now());
        
        // Refresh overview if visible
        if (!document.getElementById('admin-overview').classList.contains('hidden')) {
            loadOverview();
        }
    } else {
        showToast(result && result.message ? result.message : 'Failed to delete item');
    }
}

// In createLoan function - accept extended data
function createLoan(itemId, userId, extendedData = {}) {
    const item = getItemById(itemId);
    const user = getUserById(userId);
    
    if (!item || !user) {
        return { success: false, message: 'Item or user not found' };
    }
    
    // Check quantity availability
    const requestedQty = extendedData.quantity || 1;
    const availableQty = (item.quantity || 1) - (item.borrowedQuantity || 0);
    
    if (requestedQty > availableQty) {
        return { success: false, message: `Only ${availableQty} units available` };
    }
    
    // Update borrowed quantity
    item.borrowedQuantity = (item.borrowedQuantity || 0) + requestedQty;
    if (item.borrowedQuantity >= item.quantity) {
        item.status = 'Borrowed';
    }
    
    const loan = {
        id: generateId(),
        itemId: itemId,
        itemName: item.name,
        itemCategory: `${item.category} / ${item.subcategory}`,
        userId: userId,
        borrowerName: `${user.firstName} ${user.lastName}`,
        borrowerEmail: user.email,
        borrowedDate: extendedData.borrowDate || new Date().toISOString().split('T')[0],
        dueDate: extendedData.dueDate || calculateDueDate(item.maxLoanDays),
        quantity: requestedQty,
        reason: extendedData.reason || '',
        renewalCount: 0,
        status: 'Active',
        ...extendedData
    };
    
    // Save loan...
    
    return { success: true, loan: loan };
}

// In returnItem function - accept extended data
function returnItem(loanId, returnedBy, extendedData = {}) {
    const loan = getLoanById(loanId);
    if (!loan) {
        return { success: false, message: 'Loan not found' };
    }
    
    const item = getItemById(loan.itemId);
    
    // Update item borrowed quantity
    if (item) {
        item.borrowedQuantity = Math.max(0, (item.borrowedQuantity || 0) - (loan.quantity || 1));
        if (item.borrowedQuantity < item.quantity) {
            item.status = 'Available';
        }
    }
    
    // Create return record with extended data
    const returnRecord = {
        ...loan,
        returnedDate: extendedData.returnDate || new Date().toISOString().split('T')[0],
        returnedBy: returnedBy,
        actualCondition: extendedData.condition || 'Good',
        conditionNotes: extendedData.conditionNotes || '',
        returnPhoto: extendedData.returnPhoto || null,
        ...extendedData
    };
    
    // Save to history and remove from active loans...
    
    return { success: true, loan: returnRecord };
}

