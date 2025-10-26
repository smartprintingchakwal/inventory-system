// --- State ---
// All application data is stored here
const state = {
  chartPeriod: 'daily', // Default chart period
  currentUser: null,
  editingIndex: -1,
  inventoryAdjustments: [],
  users: [
    { id: '1', username: 'admin', password: '1234', name: 'Administrator', role: 'Admin' },
    { id: '2', username: 'testuser', password: 'testpass', name: 'Test User', role: 'Admin' }
  ],
  roles: [
    { name: 'Admin', permissions: { 
      edit_sales: true, 
      view_sales: true, 
      edit_purchases: true, 
      view_purchases: true, 
      manage_users: true, 
      view_users: true, 
      manage_assets: true, 
      view_assets: true, 
      manage_roles: true, 
      view_roles: true 
    } }
  ],
  sales: [],
  purchases: [
    {
        date: '2023-10-01',
        supplier: 'Test Supplier',
        material: 'Test Material',
        amount: 1000,
        bill: null,
        paid: true,
        balance: 0,
        status: 'Completed',
    },
  ],
  inventory: [
    { material: 'Wood', lots: [ { qty: 50, rate: 30, date: '2023-01-01' } ], opening: 50, current: 50 },
    { material: 'Acrylic', lots: [ { qty: 30, rate: 80, date: '2023-01-01' } ], opening: 30, current: 30 },
    { material: 'Glue', lots: [ { qty: 20, rate: 20, date: '2023-01-01' } ], opening: 20, current: 20 }
  ],
  bom: [
    { product: 'Gift Box A', material: 'Wood', qtyPer: 2 },
    { product: 'Gift Box A', material: 'Glue', qtyPer: 0.25 },
    { product: 'Gift Box B', material: 'Acrylic', qtyPer: 1.5 }
  ],
  expenses: [],
  assets: [],
  accounts: [
    { name: 'Cash', type: 'cash', balance: 10000 }
  ],
  transactions: []
};

// --- Chart.js Sales Trend Chart ---
let salesChart = null;

// Helper function to get week number of a date
function getWeekNumber(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return weekNo;
}

// Aggregate sales data by period: daily, weekly, monthly
function aggregateSalesData(period) {
  const sales = state.sales;
  const aggregated = {};

  sales.forEach(sale => {
    const date = new Date(sale.date);
    let key = '';

    if (period === 'daily') {
      key = sale.date; // YYYY-MM-DD
    } else if (period === 'weekly') {
      const week = getWeekNumber(date);
      key = `${date.getFullYear()}-W${week}`;
    } else if (period === 'monthly') {
      key = sale.date.slice(0, 7); // YYYY-MM
    }

    if (!aggregated[key]) {
      aggregated[key] = 0;
    }
    aggregated[key] += sale.amount;
  });

  // Convert aggregated object to sorted arrays
  const labels = Object.keys(aggregated).sort();
  const data = labels.map(label => aggregated[label]);

  return { labels, data };
}
// --- Utils ---
// Helper functions for DOM manipulation and data formatting
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

const format = (num) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(num);
const monthKey = () => new Date().toISOString().slice(0, 7);

// Mobile Menu Functions
function toggleMobileMenu() {
  const sidebar = $('.sidebar-format');
  const overlay = $('.mobile-overlay');
  sidebar.classList.toggle('mobile-open');
  overlay.classList.toggle('active');
}

function closeMobileMenu() {
  const sidebar = $('.sidebar-format');
  const overlay = $('.mobile-overlay');
  sidebar.classList.remove('mobile-open');
  overlay.classList.remove('active');
}

// Custom Confirm Dialog
let confirmResolve;
function customConfirm(title, body) {
  return new Promise(resolve => {
    confirmResolve = resolve;
    $('#confirm-title').textContent = title;
    $('#confirm-body').textContent = body;
    $('#confirm-overlay').classList.remove('hidden');
  });
}

// Global Modal Handlers
let currentModal = null;
function showModal(id) {
  if (currentModal) closeModal(currentModal);
  currentModal = id;
  $(`#${id}`).classList.remove('hidden');
}

function closeModal(id) {
  $(`#${id}`).classList.add('hidden');
  currentModal = null;
  state.editingIndex = -1; // Reset editing index when modal is closed
}

// --- Modal Show Functions ---
function showSaleModal() {
  state.editingIndex = -1;
  $('#sale-modal-title').textContent = 'Add New Sale';
  $('#sale-form').reset();
  $('#sale-date').value = new Date().toISOString().slice(0, 10);
  $('#sale-amount').value = '';
  $('#sale-received').value = '';
  $('#sale-is-paid').checked = false;
  $('#sale-received').readOnly = false;
  populateAccountSelects('#sale-account');
  // Hide search results when modal is shown
  $('#product-search-results').classList.add('hidden');
  showModal('sale-modal');
}

// Product search functionality
function showProductSearch() {
  const searchTerm = $('#sale-product').value.trim().toLowerCase();
  const resultsContainer = $('#product-search-results');
  
  if (searchTerm === '') {
    resultsContainer.classList.add('hidden');
    return;
  }
  
  // Filter BOM products based on search term
  const uniqueProducts = [...new Set(state.bom.map(item => item.product))];
  const filteredProducts = uniqueProducts.filter(product => 
    product.toLowerCase().includes(searchTerm)
  );
  
  // Display results
  resultsContainer.innerHTML = '';
  if (filteredProducts.length === 0) {
    resultsContainer.innerHTML = '<div class="p-3 text-gray-500">No products found</div>';
  } else {
    filteredProducts.forEach(product => {
      const div = document.createElement('div');
      div.className = 'p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-200';
      div.textContent = product;
      div.onclick = () => selectProduct(product);
      resultsContainer.appendChild(div);
    });
  }
  
  resultsContainer.classList.remove('hidden');
}

function selectProduct(product) {
  $('#sale-product').value = product;
  $('#product-search-results').classList.add('hidden');
}

// Material search functionality
function showMaterialSearch() {
  const searchTerm = $('#purchase-material').value.trim().toLowerCase();
  const resultsContainer = $('#material-search-results');
  
  if (searchTerm === '') {
    resultsContainer.classList.add('hidden');
    return;
  }
  
  // Get unique materials from inventory
  const uniqueMaterials = [...new Set(state.inventory.map(item => item.material))];
  const filteredMaterials = uniqueMaterials.filter(material => 
    material.toLowerCase().includes(searchTerm)
  );
  
  // Display results
  resultsContainer.innerHTML = '';
  if (filteredMaterials.length === 0) {
    resultsContainer.innerHTML = '<div class="p-3 text-gray-500">No materials found</div>';
  } else {
    filteredMaterials.forEach(material => {
      const div = document.createElement('div');
      div.className = 'p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-200';
      div.textContent = material;
      div.onclick = () => selectMaterial(material);
      resultsContainer.appendChild(div);
    });
  }
  
  resultsContainer.classList.remove('hidden');
}

// BOM Material search functionality
function showBomMaterialSearch() {
  const searchTerm = $('#bom-material').value.trim().toLowerCase();
  const resultsContainer = $('#bom-material-search-results');

  if (searchTerm === '') {
    resultsContainer.classList.add('hidden');
    return;
  }

  // Get unique materials from inventory
  const uniqueMaterials = [...new Set(state.inventory.map(item => item.material))];
  const filteredMaterials = uniqueMaterials.filter(material =>
    material.toLowerCase().includes(searchTerm)
  );

  // Display results
  resultsContainer.innerHTML = '';
  if (filteredMaterials.length === 0) {
    resultsContainer.innerHTML = '<div class="p-3 text-gray-500">No materials found</div>';
  } else {
    filteredMaterials.forEach(material => {
      const div = document.createElement('div');
      div.className = 'p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-200';
      div.textContent = material;
      div.onclick = () => selectBomMaterial(material);
      resultsContainer.appendChild(div);
    });
  }

  resultsContainer.classList.remove('hidden');
}

function selectBomMaterial(material) {
  $('#bom-material').value = material;
  $('#bom-material-search-results').classList.add('hidden');
}

function selectMaterial(material) {
  $('#purchase-material').value = material;
  $('#material-search-results').classList.add('hidden');
}

// Close search results when clicking outside
document.addEventListener('click', (e) => {
  const productSearchContainer = $('#product-search-results');
  const productInput = $('#sale-product');
  const productSearchButton = productInput.nextElementSibling?.querySelector('button');
  
  const materialSearchContainer = $('#material-search-results');
  const materialInput = $('#purchase-material');
  const materialSearchButton = materialInput.nextElementSibling?.querySelector('button');
  
  if (!productSearchContainer.contains(e.target) && 
      e.target !== productInput && 
      e.target !== productSearchButton) {
    productSearchContainer.classList.add('hidden');
  }
  
  if (!materialSearchContainer.contains(e.target) && 
      e.target !== materialInput && 
      e.target !== materialSearchButton) {
    materialSearchContainer.classList.add('hidden');
  }
});

function showPurchaseModal() {
  state.editingIndex = -1;
  $('#purchase-modal-title').textContent = 'Add New Purchase';
  
  $('#purchase-form').reset();
  $('#purchase-date').value = new Date().toISOString().slice(0, 10);
  populateAccountSelects('#purchase-account');
  $('#purchase-amount').value = '';
  $('#purchase-paid-amount').value = '';
  $('#bill-upload').value = '';
  $('#bill-upload').value = '';
  showModal('purchase-modal');
}

function showExpenseModal() {
  state.editingIndex = -1;
  $('#expense-modal-title').textContent = 'Add New Expense';
  $('#expense-form').reset();
  $('#expense-date').value = new Date().toISOString().slice(0, 10);
  populateAccountSelects('#expense-account');
  showModal('expense-modal');
}

function showAssetModal() {
  state.editingIndex = -1;
  $('#asset-modal-title').textContent = 'Add New Asset';
  $('#asset-form').reset();
  $('#asset-purchase-date').value = new Date().toISOString().slice(0, 10);
  populateAccountSelects('#asset-account');
  showModal('asset-modal');
}

function showBomModal() {
  state.editingIndex = -1;
  $('#bom-form').reset();
  showModal('bom-modal');
}

function showAccountModal() {
  state.editingIndex = -1;
  $('#account-form').reset();
  showModal('account-modal');
}

function showReceivePaymentModal(customer = '') {
  $('#receive-payment-form').reset();
  $('#receive-payment-customer').value = customer;
  populateAccountSelects('#receive-payment-account');
  showModal('receive-payment-modal');
}

function showPaySupplierModal(supplier = '') {
  $('#pay-supplier-form').reset();
  $('#pay-supplier-name').value = supplier;
  populateAccountSelects('#pay-supplier-account');
  showModal('pay-supplier-modal');
}

function showUserModal() {
  state.editingIndex = -1;
  $('#user-form').reset();
  populateRoleSelects('#user-role');
  showModal('user-modal');
}

function showRoleModal() {
  state.editingIndex = -1;
  $('#role-form').reset();
  $('#role-modal-title').textContent = 'Add New Role';
  $('#role-name').value = '';
  renderPermissionsCheckboxes();
  showModal('role-modal');
}

function showAdjustmentModal() {
  $('#inventory-adjustment-form').reset();
  $('#adjustment-date').value = new Date().toISOString().slice(0, 10);
  
  // Populate materials dropdown
  const select = $('#adjustment-material');
  select.innerHTML = '<option value="">Select Material</option>';
  state.inventory.forEach(item => {
    const option = document.createElement('option');
    option.value = item.material;
    option.textContent = item.material;
    select.appendChild(option);
  });
  
  showModal('adjustment-modal');
}

// Show a success or error message
function showMessage(message, isSuccess = true) {
  const msgBox = $('#message-box');
  const msgText = $('#message-text');
  const msgIcon = $('#message-icon');
  
  msgText.textContent = message;
  
  if (isSuccess) {
    msgBox.className = 'fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg text-sm transition-transform transform translate-x-full bg-green-100 text-green-800';
    msgIcon.setAttribute('data-lucide', 'check-circle');
  } else {
    msgBox.className = 'fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg text-sm transition-transform transform translate-x-full bg-red-100 text-red-800';
    msgIcon.setAttribute('data-lucide', 'x-circle');
  }
  
  lucide.createIcons();
  
  setTimeout(() => {
    msgBox.classList.remove('translate-x-full');
    msgBox.classList.add('translate-x-0');
  }, 100);

  setTimeout(() => {
    msgBox.classList.remove('translate-x-0');
    msgBox.classList.add('translate-x-full');
  }, 3000);
}

// Populate account dropdowns
function populateAccountSelects(selector) {
  const select = $(selector);
  select.innerHTML = '';
  state.accounts.forEach(account => {
    const option = document.createElement('option');
    option.value = account.name;
    option.textContent = account.name;
    select.appendChild(option);
  });
}

// Populate user role dropdown
function populateRoleSelects(selector) {
  const select = $(selector);
  select.innerHTML = '';
  state.roles.forEach(role => {
    const option = document.createElement('option');
    option.value = role.name;
    option.textContent = role.name;
    select.appendChild(option);
  });
}

// Render permissions checkboxes in role modal
function renderPermissionsCheckboxes() {
  const permissionsContainer = $('#permissions-container');
  permissionsContainer.innerHTML = '';
  
  // Define all sections with their view and edit permissions
  const sections = [
    { name: 'sales', label: 'Sales' },
    { name: 'purchases', label: 'Purchases' }, 
    { name: 'inventory', label: 'Inventory' },
    { name: 'products', label: 'Products (BOMs)' },
    { name: 'expenses', label: 'Expenses' },
    { name: 'assets', label: 'Assets' },
    { name: 'accounts', label: 'Accounts' },
    { name: 'pnl', label: 'Profit & Loss' },
    { name: 'balances', label: 'Balances' },
    { name: 'users', label: 'Users' },
    { name: 'roles', label: 'Roles' }
  ];
  
  // Create permission checkboxes for each section
  sections.forEach(section => {
    // View permission
    const viewPerm = `view_${section.name}`;
    const viewCheckboxId = `perm-${viewPerm}`;
    const viewLabel = `View ${section.label}`;
    
    const viewDiv = document.createElement('div');
    viewDiv.className = 'flex items-center gap-2';
    viewDiv.innerHTML = `
      <input type="checkbox" id="${viewCheckboxId}" name="permissions" value="${viewPerm}" class="form-checkbox h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500">
      <label for="${viewCheckboxId}" class="text-sm text-gray-700">${viewLabel}</label>
    `;
    permissionsContainer.appendChild(viewDiv);
    
    // Edit permission (for all sections now)
    const editPerm = `edit_${section.name}`;
    const editCheckboxId = `perm-${editPerm}`;
    const editLabel = `Edit ${section.label}`;
    
    const editDiv = document.createElement('div');
    editDiv.className = 'flex items-center gap-2';
    editDiv.innerHTML = `
      <input type="checkbox" id="${editCheckboxId}" name="permissions" value="${editPerm}" class="form-checkbox h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500">
      <label for="${editCheckboxId}" class="text-sm text-gray-700">${editLabel}</label>
    `;
    permissionsContainer.appendChild(editDiv);
  });
  
  // Special management permissions
  const managementPermissions = [
    { perm: 'manage_users', label: 'Manage Users' },
    { perm: 'manage_assets', label: 'Manage Assets' },
    { perm: 'manage_roles', label: 'Manage Roles' }
  ];
  
  managementPermissions.forEach(({ perm, label }) => {
    const checkboxId = `perm-${perm}`;
    const div = document.createElement('div');
    div.className = 'flex items-center gap-2';
    div.innerHTML = `
      <input type="checkbox" id="${checkboxId}" name="permissions" value="${perm}" class="form-checkbox h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500">
      <label for="${checkboxId}" class="text-sm text-gray-700">${label}</label>
    `;
    permissionsContainer.appendChild(div);
  });
  
  // Set checked state for existing roles
  if (state.editingIndex !== -1) {
    const role = state.roles[state.editingIndex];
    // Get all possible permissions
    const allPerms = [];
    sections.forEach(section => {
      allPerms.push(`view_${section.name}`);
      allPerms.push(`edit_${section.name}`);
    });
    managementPermissions.forEach(({ perm }) => allPerms.push(perm));
    
    allPerms.forEach(perm => {
      if (role.permissions[perm]) {
        $(`#perm-${perm}`).checked = true;
      }
    });
  }
}

function setupPnlSection() {
  populateMonthSelector();
  const monthSelector = $('#pnl-month-selector');
  
  monthSelector.addEventListener('change', (e) => {
    const selectedMonth = e.target.value;
    renderPnlForMonth(selectedMonth);
    if (selectedMonth === 'all') {
      renderMonthlyPnlReport();
    }
  });
}

// Event listeners for navigation and modals
document.addEventListener('DOMContentLoaded', () => {
  // Handle tab clicks
  $$('nav button').forEach(button => {
    button.addEventListener('click', (e) => {
      const tabName = e.currentTarget.dataset.tab;
      showTab(tabName);
    });
  });

  // Handle forms
  $('#sale-form').addEventListener('submit', handleSaleForm);
  $('#purchase-form').addEventListener('submit', handlePurchaseForm);
  $('#expense-form').addEventListener('submit', handleExpenseForm);
  $('#asset-form').addEventListener('submit', handleAssetForm);
  $('#bom-form').addEventListener('submit', handleBomForm);
  $('#account-form').addEventListener('submit', handleAccountForm);
  $('#receive-payment-form').addEventListener('submit', handleReceivePaymentForm);
  $('#pay-supplier-form').addEventListener('submit', handlePaySupplierForm);
  $('#user-form').addEventListener('submit', handleUserForm);
  $('#role-form').addEventListener('submit', handleRoleForm);
  $('#inventory-adjustment-form').addEventListener('submit', handleInventoryAdjustmentForm);

  // Handle login
  $('#login-form').addEventListener('submit', handleLogin);
  $('#logout-btn').addEventListener('click', handleLogout);

  // Handle confirm dialog buttons
  $('#confirm-ok').addEventListener('click', () => {
    confirmResolve(true);
    $('#confirm-overlay').classList.add('hidden');
  });
  $('#confirm-cancel').addEventListener('click', () => {
    confirmResolve(false);
    $('#confirm-overlay').classList.add('hidden');
  });

  // Handle modal closing
  $$('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-overlay')) {
        closeModal(e.target.id);
      }
    });
  });

  // Calculate purchase amount automatically
  $('#purchase-qty').addEventListener('input', updatePurchaseAmount);
  $('#purchase-rate').addEventListener('input', updatePurchaseAmount);

  // Calculate sale amount automatically
  $('#sale-quantity').addEventListener('input', updateSaleAmount);
  $('#sale-price').addEventListener('input', updateSaleAmount);

  // Toggle sale received amount input
  $('#sale-is-paid').addEventListener('change', (e) => {
    const receivedInput = $('#sale-received');
    if (e.target.checked) {
      const amount = $('#sale-amount').value;
      if (amount) {
        receivedInput.value = amount;
      }
      receivedInput.readOnly = true;
    } else {
      receivedInput.readOnly = false;
    }
  });

  // Calculate asset depreciation
  $('#asset-purchase-price').addEventListener('input', updateAssetDepreciation);
  $('#asset-salvage-value').addEventListener('input', updateAssetDepreciation);
  $('#asset-useful-life').addEventListener('input', updateAssetDepreciation);
  
  // Product search functionality
  $('#sale-product').addEventListener('input', showProductSearch);
  

  
  // Material search functionality
  $('#purchase-material').addEventListener('input', showMaterialSearch);

  // BOM material search functionality
  $('#bom-material').addEventListener('input', showBomMaterialSearch);

  // Close BOM material search results when clicking outside
  document.addEventListener('click', (e) => {
    const bomMaterialSearchContainer = $('#bom-material-search-results');
    const bomMaterialInput = $('#bom-material');
    const bomMaterialSearchButton = bomMaterialInput.nextElementSibling?.querySelector('button');
    if (!bomMaterialSearchContainer.contains(e.target) &&
        e.target !== bomMaterialInput &&
        e.target !== bomMaterialSearchButton) {
      bomMaterialSearchContainer.classList.add('hidden');
    }
  });
  
// Call the function to set up search bar event listeners
  setupSearchEventListeners();


  // Initial render
  renderAll();
  showTab('dashboard');
  lucide.createIcons();
  
  // Setup P&L section
  setupPnlSection();
});

// Search functionality setup
function setupSearchEventListeners() {
  // Sales search
  const salesSearchInput = document.getElementById('sales-search');
  if (salesSearchInput) {
    salesSearchInput.addEventListener('input', (e) => {
      searchSales(e.target.value);
    });
  }

  // Purchases search
  const purchasesSearchInput = document.getElementById('purchases-search');
  if (purchasesSearchInput) {
    purchasesSearchInput.addEventListener('input', (e) => {
      searchPurchases(e.target.value);
    });
  }

  // Inventory search
  const inventorySearchInput = document.getElementById('inventory-search');
  if (inventorySearchInput) {
    inventorySearchInput.addEventListener('input', (e) => {
      searchInventory(e.target.value);
    });
  }

  // BOM search
  const bomSearchInput = document.getElementById('bom-search');
  if (bomSearchInput) {
    bomSearchInput.addEventListener('input', (e) => {
      searchBoms(e.target.value);
    });
  }

  // Expenses search
  const expensesSearchInput = document.getElementById('expenses-search');
  if (expensesSearchInput) {
    expensesSearchInput.addEventListener('input', (e) => {
      searchExpenses(e.target.value);
    });
  }
}

// Search functions
function searchSales(searchTerm) {
  renderSales(searchTerm);
}

function searchPurchases(searchTerm) {
  renderPurchases(searchTerm);
}

function searchInventory(searchTerm) {
  renderInventory(searchTerm);
}

function searchBoms(searchTerm) {
  renderBoms(searchTerm);
}

function searchExpenses(searchTerm) {
  renderExpenses(searchTerm);
}

// Bill Image Modal Functions

// Bill Image Modal Functions
function showBillImage(billImage) {
    const modal = $('#bill-image-modal');
    const img = $('#bill-image');
    
    // Set the image source
    img.src = billImage;
    
    // Show the modal with background dimming
    modal.classList.remove('hidden');
    
    // Create icons after showing modal
    lucide.createIcons();
}

function closeBillImage() {
    const modal = $('#bill-image-modal');
    modal.classList.add('hidden');
}

// Calculate total purchase amount
function updatePurchaseAmount() {
  const qty = parseFloat($('#purchase-qty').value) || 0;
  const rate = parseFloat($('#purchase-rate').value) || 0;
  $('#purchase-amount').value = (qty * rate).toFixed(2);
}

// Calculate total sale amount
function updateSaleAmount() {
  const quantity = parseFloat($('#sale-quantity').value) || 0;
  const price = parseFloat($('#sale-price').value) || 0;
  $('#sale-amount').value = (quantity * price).toFixed(2);
}

// Calculate asset depreciation
function updateAssetDepreciation() {
  const purchasePrice = parseFloat($('#asset-purchase-price').value) || 0;
  const salvageValue = parseFloat($('#asset-salvage-value').value) || 0;
  const usefulLife = parseFloat($('#asset-useful-life').value) || 0;
  
  if (usefulLife > 0) {
    const depreciation = (purchasePrice - salvageValue) / usefulLife;
    $('#asset-depreciation').value = depreciation.toFixed(2);
  } else {
    $('#asset-depreciation').value = 'N/A';
  }
}

// --- Tab & Data Rendering ---
function showTab(tabName) {
  // Hide all sections
  $$('main section').forEach(section => {
    section.classList.add('hidden');
    section.classList.remove('fade');
  });

  // Deactivate all nav buttons
  $$('nav button').forEach(button => {
    button.classList.remove('tab-active');
    button.classList.add('hover:bg-gray-100');
  });

  // Show selected section and activate button
  $(`#${tabName}`).classList.remove('hidden');
  $(`#${tabName}`).classList.add('fade');
  $(`[data-tab="${tabName}"]`).classList.add('tab-active');
  $(`[data-tab="${tabName}"]`).classList.remove('hover:bg-gray-100');
  
  renderAll();
}

function renderAll() {
  renderDashboard();
  renderSales();
  renderPurchases();
  renderInventory();
  renderBoms();
  renderExpenses();
  renderAssets();
  renderAccounts();
  renderPnl();
  renderBalances();
  renderUsers();
  renderRoles();
  updateUserInfo();
}

// --- Handlers for Forms & Actions ---
async function handleLogin(e) {
  e.preventDefault();
  const username = $('#username').value;
  const password = $('#password').value;

  const user = { username: 'testuser', password: 'testpass' }; // Auto-login for testing
  if (user) {
    state.currentUser = user;
    showMessage('Login successful!');
    closeModal('login-modal');
    renderAll();
  } else {
    showMessage('Invalid username or password.', false);
  }
}

function handleLogout() {
  state.currentUser = null;
  showMessage('Logged out successfully!');
  renderAll();
  showModal('login-modal');
}

function updateUserInfo() {
  if (state.currentUser) {
    $('#current-user-name').textContent = state.currentUser.name;
    $('#current-user-role').textContent = state.currentUser.role;
    $('#logout-btn').style.display = 'flex';
  } else {
    $('#current-user-name').textContent = 'Guest';
    $('#current-user-role').textContent = 'N/A';
    $('#logout-btn').style.display = 'none';
    showModal('login-modal');
  }
}

async function handlePurchaseForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newPurchase = {
    date: formData.get('date'),
    supplier: formData.get('supplier'),
    material: formData.get('material'),
    qty: parseFloat(formData.get('qty')) || 0,
    rate: parseFloat(formData.get('rate')) || 0,
    amount: parseFloat(formData.get('amount')) || 0,
    account: formData.get('account'),
    paidAmount: parseFloat(formData.get('paidAmount')) || 0,
    bill: null,
  };

  const billFile = formData.get('bill-upload');
  if (billFile && billFile.size > 0) {
    // Convert file to data URL for persistent storage
    const reader = new FileReader();
    reader.onload = function(e) {
      newPurchase.bill = e.target.result;
      
      // Continue with the rest of the form processing
      completePurchaseSubmission(newPurchase);
    };
    reader.readAsDataURL(billFile);
  } else {
    // No bill file, continue with the rest of the form processing
    completePurchaseSubmission(newPurchase);
  }
}

// ... other functions ...

async function handleSaleForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newSale = {
    date: formData.get('date'),
    customer: formData.get('customer'),
    product: formData.get('productName'),
    quantity: parseFloat(formData.get('quantity')) || 0,
    price: parseFloat(formData.get('salePrice')) || 0,
    amount: parseFloat(formData.get('amount')) || 0,
    received: parseFloat(formData.get('received')) || 0,
    account: formData.get('account'),
  };

  newSale.balance = newSale.amount - newSale.received;
  newSale.status = newSale.balance > 0 ? 'Due' : 'Completed';

  // Calculate COGS for the sale based on BOM and inventory FIFO rates
  const bom = state.bom.filter(item => item.product === newSale.product);
  let totalCogs = 0;
  if (bom.length > 0) {
    bom.forEach(bomItem => {
      const totalQtyNeeded = bomItem.qtyPer * newSale.quantity;
      const materialCost = getFifoRate(bomItem.material, totalQtyNeeded) * totalQtyNeeded;
      totalCogs += materialCost;
    });
  }
  newSale.cogs = totalCogs;

  // Handle account balance updates
  if (state.editingIndex === -1) {
    // New sale - add received amount to account
    const account = state.accounts.find(acc => acc.name === newSale.account);
    if (account) {
      account.balance += newSale.received;
    }
  } else {
    // Editing existing sale
    const oldSale = state.sales[state.editingIndex];
    
    if (oldSale.account === newSale.account) {
      // Same account - adjust by difference
      const account = state.accounts.find(acc => acc.name === newSale.account);
      if (account) {
        account.balance += (newSale.received - oldSale.received);
      }
    } else {
      // Different account - remove from old, add to new
      const oldAccount = state.accounts.find(acc => acc.name === oldSale.account);
      if (oldAccount) {
        oldAccount.balance -= oldSale.received;
      }
      
      const newAccount = state.accounts.find(acc => acc.name === newSale.account);
      if (newAccount) {
        newAccount.balance += newSale.received;
      }
    }
  }
  
  // Create a new transaction
  state.transactions.push({
    date: newSale.date,
    description: `Sale to ${newSale.customer}`,
    amount: newSale.received,
    type: 'Sale',
    account: newSale.account
  });

  if (state.editingIndex === -1) {
    state.sales.push(newSale);
    showMessage('Sale added successfully!');
  } else {
    state.sales[state.editingIndex] = newSale;
    showMessage('Sale updated successfully!');
  }
  
  // Update inventory using FIFO method
  if (bom.length > 0) {
    bom.forEach(bomItem => {
      const totalQtyNeeded = bomItem.qtyPer * newSale.quantity;
      deductInventoryFIFO(bomItem.material, totalQtyNeeded, newSale.date);
    });
  }

  closeModal('sale-modal');
  renderAll();
}

function completePurchaseSubmission(newPurchase) {
  // Calculate balance and status
  newPurchase.balance = newPurchase.amount - newPurchase.paidAmount;
  newPurchase.status = newPurchase.balance > 0 ? 'Due' : 'Completed';

  // Handle account balance updates
  if (state.editingIndex === -1) {
    // New purchase - subtract paid amount from account
    const account = state.accounts.find(acc => acc.name === newPurchase.account);
    if (account) {
      account.balance -= newPurchase.paidAmount;
    }
  } else {
    // Editing existing purchase
    const oldPurchase = state.purchases[state.editingIndex];
    
    if (oldPurchase.account === newPurchase.account) {
      // Same account - adjust by difference
      const account = state.accounts.find(acc => acc.name === newPurchase.account);
      if (account) {
        account.balance -= (newPurchase.paidAmount - oldPurchase.paidAmount);
      }
    } else {
      // Different account - add back to old, subtract from new
      const oldAccount = state.accounts.find(acc => acc.name === oldPurchase.account);
      if (oldAccount) {
        oldAccount.balance += oldPurchase.paidAmount;
      }
      
      const newAccount = state.accounts.find(acc => acc.name === newPurchase.account);
      if (newAccount) {
        newAccount.balance -= newPurchase.paidAmount;
      }
    }
  }
  
  // Create a new transaction
  state.transactions.push({
    date: newPurchase.date,
    description: `Purchase from ${newPurchase.supplier}`,
    amount: -newPurchase.paidAmount,
    type: 'Purchase',
    account: newPurchase.account
  });

  if (state.editingIndex === -1) {
    state.purchases.push(newPurchase);
    // Update inventory with new lot
    addInventoryLot(newPurchase.material, newPurchase.qty, newPurchase.rate, newPurchase.date);
    showMessage('Purchase added successfully!');
  } else {
    state.purchases[state.editingIndex] = newPurchase;
    showMessage('Purchase updated successfully!');
  }
  
  closeModal('purchase-modal');
  renderAll();
}

async function handleExpenseForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const oldExpense = state.editingIndex !== -1 ? state.expenses[state.editingIndex] : null;
  const newExpense = {
    date: formData.get('date'),
    category: formData.get('category'),
    description: formData.get('description'),
    amount: parseFloat(formData.get('amount')) || 0,
    account: formData.get('account'),
    bill: null // Initialize bill as null
  };

  const billFile = formData.get('bill-upload');
  if (billFile && billFile.size > 0) {
    newExpense.bill = URL.createObjectURL(billFile);
  }

  // Handle account balance updates
  if (state.editingIndex !== -1) {
    // Editing existing expense
    const oldAccount = state.accounts.find(acc => acc.name === oldExpense.account);
    if (oldAccount) {
      oldAccount.balance += oldExpense.amount; // Restore old amount
    }
    
    const newAccount = state.accounts.find(acc => acc.name === newExpense.account);
    if (newAccount) {
      newAccount.balance -= newExpense.amount; // Deduct new amount
    }
    
    // Update the existing expense
    state.expenses[state.editingIndex] = newExpense;
    showMessage('Expense updated successfully!');
  } else {
    // Adding new expense
    const account = state.accounts.find(acc => acc.name === newExpense.account);
    if (account) {
      account.balance -= newExpense.amount;
    }
    
    // Add the new expense
    state.expenses.push(newExpense);
    showMessage('Expense added successfully!');
  }

  // Create a new transaction
  state.transactions.push({
    date: newExpense.date,
    description: `Expense: ${newExpense.description} (${newExpense.category})`,
    amount: -newExpense.amount,
    type: 'Expense',
    account: newExpense.account
  });

  closeModal('expense-modal');
  renderAll();
}

function handleAssetForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newAsset = Object.fromEntries(formData.entries());
  
  newAsset.purchasePrice = parseFloat(newAsset.purchasePrice);
  newAsset.salvageValue = parseFloat(newAsset.salvageValue);
  newAsset.usefulLife = parseFloat(newAsset.usefulLife);
  
  const depreciation = (newAsset.purchasePrice - newAsset.salvageValue) / newAsset.usefulLife;

  // Handle account balance update
  const accountName = formData.get('account');
  const account = state.accounts.find(acc => acc.name === accountName);
  
  if (account) {
    if (state.editingIndex === -1) {
      // New asset - deduct purchase price from account
      account.balance -= newAsset.purchasePrice;
    } else {
      // Editing existing asset - adjust balance based on the difference
      const oldAsset = state.assets[state.editingIndex];
      const priceDifference = newAsset.purchasePrice - oldAsset.purchasePrice;
      account.balance -= priceDifference;
    }
  }

  // Handle bill upload
  const billFile = formData.get('bill');
  if (billFile && billFile.size > 0) {
    const reader = new FileReader();
    reader.onload = function(e) {
      newAsset.bill = e.target.result;
      saveAssetData(newAsset, depreciation);
    };
    reader.readAsDataURL(billFile);
  } else {
    // No bill file, continue with the rest of the form processing
    saveAssetData(newAsset, depreciation);
  }
}

function saveAssetData(newAsset, depreciation) {
  const newAssetData = {
    ...newAsset,
    depreciation: depreciation,
    bookValue: newAsset.purchasePrice,
    id: Date.now()
  };
  
  if (state.editingIndex !== -1) {
    state.assets[state.editingIndex] = newAssetData;
    showMessage('Asset updated successfully!');
  } else {
    state.assets.push(newAssetData);
    showMessage('Asset added successfully!');
  }
  
  closeModal('asset-modal');
  renderAll();
}

function handleBomForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newBom = {
    product: formData.get('product'),
    material: formData.get('material'),
    qtyPer: parseFloat(formData.get('qtyPer')) || 0,
  };
  
  if (state.editingIndex === -1) {
    state.bom.push(newBom);
    showMessage('BOM added successfully!');
  } else {
    state.bom[state.editingIndex] = newBom;
    showMessage('BOM updated successfully!');
  }
  
  closeModal('bom-modal');
  renderAll();
}

function handleAccountForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newAccount = Object.fromEntries(formData.entries());
  
  newAccount.balance = parseFloat(newAccount.balance);
  
  if (state.editingIndex !== -1) {
    state.accounts[state.editingIndex] = { ...state.accounts[state.editingIndex], ...newAccount };
    showMessage('Account updated successfully!');
  } else {
    state.accounts.push({ ...newAccount, id: Date.now() });
    showMessage('Account added successfully!');
  }
  closeModal('account-modal');
  renderAll();
}

function handleReceivePaymentForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const customer = formData.get('customer');
  const amount = parseFloat(formData.get('amount')) || 0;
  const accountName = formData.get('account');

  if (amount <= 0) {
    showMessage('Please enter a valid amount.', false);
    return;
  }

  // Find the account and update the balance
  const account = state.accounts.find(acc => acc.name === accountName);
  if (account) {
    account.balance += amount;
  } else {
    showMessage('Account not found.', false);
    return;
  }

  // Create a new transaction
  state.transactions.push({
    date: new Date().toISOString().slice(0, 10),
    description: `Payment received from ${customer}`,
    amount: amount,
    type: 'Payment Received',
    account: accountName
  });

  // Update sales records for this customer
  let remainingAmount = amount;
  state.sales.forEach(sale => {
    if (sale.customer === customer && remainingAmount > 0) {
      const outstanding = sale.amount - sale.received;
      if (outstanding > 0) {
        const payment = Math.min(remainingAmount, outstanding);
        sale.received += payment;
        sale.balance = sale.amount - sale.received;
        sale.status = sale.balance <= 0 ? 'Completed' : 'Due';
        remainingAmount -= payment;
      }
    }
  });

  showMessage('Payment received successfully!');
  closeModal('receive-payment-modal');
  renderAll();
}

function handlePaySupplierForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const supplier = formData.get('supplier');
  const amount = parseFloat(formData.get('amount')) || 0;
  const accountName = formData.get('account');

  if (amount <= 0) {
    showMessage('Please enter a valid amount.', false);
    return;
  }

  // Find the account and update the balance
  const account = state.accounts.find(acc => acc.name === accountName);
  if (account) {
    if (account.balance < amount) {
      showMessage('Insufficient funds in the selected account.', false);
      return;
    }
    account.balance -= amount;
  } else {
    showMessage('Account not found.', false);
    return;
  }

  // Create a new transaction
  state.transactions.push({
    date: new Date().toISOString().slice(0, 10),
    description: `Payment made to ${supplier}`,
    amount: -amount,
    type: 'Payment Made',
    account: accountName
  });

  // Update purchases records for this supplier
  let remainingAmount = amount;
  state.purchases.forEach(purchase => {
    if (purchase.supplier === supplier && remainingAmount > 0) {
      const outstanding = purchase.amount - purchase.paidAmount;
      if (outstanding > 0) {
        const payment = Math.min(remainingAmount, outstanding);
        purchase.paidAmount += payment;
        purchase.balance = purchase.amount - purchase.paidAmount;
        purchase.status = purchase.balance <= 0 ? 'Completed' : 'Due';
        remainingAmount -= payment;
      }
    }
  });

  showMessage('Payment sent successfully!');
  closeModal('pay-supplier-modal');
  renderAll();
}

function handleUserForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newUser = Object.fromEntries(formData.entries());
  
  if (state.editingIndex !== -1) {
    state.users[state.editingIndex] = { ...state.users[state.editingIndex], ...newUser };
    showMessage('User updated successfully!');
  } else {
    state.users.push({ ...newUser, id: Date.now() });
    showMessage('User added successfully!');
  }
  closeModal('user-modal');
  renderAll();
}

function handleRoleForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const newRole = Object.fromEntries(formData.entries());
  
  const permissions = {};
  formData.getAll('permissions').forEach(perm => permissions[perm] = true);
  
  newRole.permissions = permissions;
  
  if (state.editingIndex !== -1) {
    state.roles[state.editingIndex] = { ...state.roles[state.editingIndex], ...newRole };
    showMessage('Role updated successfully!');
  } else {
    state.roles.push({ ...newRole, id: Date.now() });
    showMessage('Role added successfully!');
  }
  closeModal('role-modal');
  renderAll();
}

function handleInventoryAdjustmentForm(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const adjustment = Object.fromEntries(formData.entries());
  adjustment.quantity = parseFloat(adjustment.quantity);
  adjustment.id = Date.now();

  const inventoryItem = state.inventory.find(item => item.material === adjustment.material);
  if (!inventoryItem) {
    showMessage('Material not found in inventory.', false);
    return;
  }

  if (adjustment.type === 'increase') {
    inventoryItem.current += adjustment.quantity;
  } else {
    if (inventoryItem.current < adjustment.quantity) {
      showMessage('Cannot decrease stock more than available quantity.', false);
      return;
    }
    inventoryItem.current -= adjustment.quantity;
  }

  state.inventoryAdjustments.push(adjustment);
  showMessage('Inventory adjusted successfully!');
  closeModal('adjustment-modal');
  renderAll();
  saveState();
}


// --- Data Management Functions ---
// Edit functions
function editSale(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const sale = state.sales[index];
  state.editingIndex = index;
  $('#sale-modal-title').textContent = 'Edit Sale';
  $('#sale-date').value = sale.date;
  $('#sale-customer').value = sale.customer;
  $('#sale-product').value = sale.product || '';
  $('#sale-quantity').value = sale.quantity || '';
  $('#sale-price').value = sale.price || '';
  $('#sale-amount').value = sale.amount;
  $('#sale-received').value = sale.received;
  $('#sale-is-paid').checked = sale.amount === sale.received;
  $('#sale-received').readOnly = sale.amount === sale.received;
  populateAccountSelects('#sale-account');
  $('#sale-account').value = sale.account;
  showModal('sale-modal');
}

function editPurchase(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const purchase = state.purchases[index];
  state.editingIndex = index;
  $('#purchase-modal-title').textContent = 'Edit Purchase';
  $('#purchase-date').value = purchase.date;
  $('#purchase-supplier').value = purchase.supplier;
  $('#purchase-material').value = purchase.material;
  $('#purchase-qty').value = purchase.qty;
  $('#purchase-rate').value = purchase.rate;
  $('#purchase-amount').value = purchase.amount;
  $('#purchase-paid-amount').value = purchase.paidAmount;
  populateAccountSelects('#purchase-account');
  $('#purchase-account').value = purchase.account;
  
  // Handle bill image preview
  $('#bill-upload').value = '';
  $('#bill-preview').classList.add('hidden');
  if (purchase.bill) {
    $('#bill-preview').src = purchase.bill;
    $('#bill-preview').classList.remove('hidden');
  }
  
  showModal('purchase-modal');
}

function editExpense(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const expense = state.expenses[index];
  state.editingIndex = index;
  $('#expense-modal-title').textContent = 'Edit Expense';
  $('#expense-date').value = expense.date;
  $('#expense-category').value = expense.category;
  $('#expense-amount').value = expense.amount;
  $('#expense-description').value = expense.description;
  populateAccountSelects('#expense-account');
  $('#expense-account').value = expense.account;
  showModal('expense-modal');
}

function editAsset(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const asset = state.assets[index];
  state.editingIndex = index;
  $('#asset-modal-title').textContent = 'Edit Asset';
  $('#asset-name').value = asset.assetName;
  $('#asset-purchase-date').value = asset.purchaseDate;
  $('#asset-purchase-price').value = asset.purchasePrice;
  $('#asset-salvage-value').value = asset.salvageValue;
  $('#asset-useful-life').value = asset.usefulLife;
  populateAccountSelects('#asset-account');
  $('#asset-account').value = asset.account || '';
  showModal('asset-modal');
}
  

function editBom(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const bom = state.bom[index];
  state.editingIndex = index;
  $('#bom-modal-title').textContent = 'Edit BOM';
  $('#bom-product').value = bom.product;
  $('#bom-material').value = bom.material;
  $('#bom-qty-per').value = bom.qtyPer;
  showModal('bom-modal');
}

function editAccount(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const account = state.accounts[index];
  state.editingIndex = index;
  $('#account-modal-title').textContent = 'Edit Account';
  $('#account-name').value = account.name;
  $('#account-type').value = account.type;
  $('#account-balance').value = account.balance;
  showModal('account-modal');
}

function editUser(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  state.editingIndex = index;
  const user = state.users[index];
  $('#user-modal-title').textContent = 'Edit User';
  $('#user-username').value = user.username;
  $('#user-password').value = user.password;
  $('#user-name').value = user.name;
  populateRoleSelects('#user-role');
  $('#user-role').value = user.role;
  showModal('user-modal');
}

function editRole(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  state.editingIndex = index;
  const role = state.roles[index];
  $('#role-modal-title').textContent = 'Edit Role';
  $('#role-name').value = role.name;
  renderPermissionsCheckboxes();
  showModal('role-modal');
}

// Delete functions
async function deleteSale(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const confirmed = await customConfirm('Delete Sale?', 'Are you sure you want to delete this sales record?');
  if (confirmed) {
    state.sales.splice(index, 1);
    renderAll();
    showMessage('Sale deleted successfully!');
  }
}

async function deletePurchase(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const confirmed = await customConfirm('Delete Purchase?', 'Are you sure you want to delete this purchase record?');
  if (confirmed) {
    const purchase = state.purchases[index];
    // Revert inventory update
    updateInventory(purchase.material, -purchase.qty, -purchase.rate);
    state.purchases.splice(index, 1);
    renderAll();
    showMessage('Purchase deleted successfully!');
  }
}

async function deleteExpense(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const confirmed = await customConfirm('Delete Expense?', 'Are you sure you want to delete this expense record?');
  if (confirmed) {
    state.expenses.splice(index, 1);
    renderAll();
    showMessage('Expense deleted successfully!');
  }
}

async function deleteAsset(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const confirmed = await customConfirm('Delete Asset?', 'Are you sure you want to delete this asset record?');
  if (confirmed) {
    state.assets.splice(index, 1);
    renderAll();
    showMessage('Asset deleted successfully!');
  }
}

async function deleteBom(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const confirmed = await customConfirm('Delete BOM?', 'Are you sure you want to delete this BOM record?');
  if (confirmed) {
    state.bom.splice(index, 1);
    renderAll();
    showMessage('BOM deleted successfully!');
  }
}

async function deleteAccount(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  const confirmed = await customConfirm('Delete Account?', 'Are you sure you want to delete this account?');
  if (confirmed) {
    state.accounts.splice(index, 1);
    renderAll();
    showMessage('Account deleted successfully!');
  }
}

async function deleteUser(index) {
  if (!state.currentUser) return showMessage('Please login first.', false);
  if (state.users.length <= 1) {
    return showMessage('Cannot delete the last user.', false);
  }
  const confirmed = await customConfirm('Delete User?', 'Are you sure you want to delete this user?');
  if (confirmed) {
    state.users.splice(index, 1);
    renderAll();
    showMessage('User deleted successfully!');
  }
}

async function deleteRole(index) {
    if (!state.currentUser) return showMessage('Please login first.', false);
    if (state.roles.length <= 1) {
        return showMessage('Cannot delete the last role.', false);
    }
    const confirmed = await customConfirm('Delete Role?', 'Are you sure you want to delete this role? This action cannot be undone.');
    if (confirmed) {
        const roleToDelete = state.roles[index].name;
        // Re-assign users from this role to a default role or remove them
        state.users.forEach(user => {
            if (user.role === roleToDelete) {
                user.role = 'Admin'; // Assign to a default role, e.g., Admin
            }
        });
        state.roles.splice(index, 1);
        renderAll();
        showMessage('Role deleted successfully!');
    }
}


// --- Rendering Functions ---
function renderDashboard() {
  const currentMonth = monthKey();
  const monthlySales = state.sales
    .filter(sale => sale.date.startsWith(currentMonth))
    .reduce((sum, sale) => sum + sale.amount, 0);
  
  const monthlyPurchases = state.purchases
    .filter(purchase => purchase.date.startsWith(currentMonth))
    .reduce((sum, purchase) => sum + purchase.amount, 0);

  const monthlyExpenses = state.expenses
    .filter(expense => expense.date.startsWith(currentMonth))
    .reduce((sum, expense) => sum + expense.amount, 0);

  const cashAccount = state.accounts.find(acc => acc.name === 'Cash') || { balance: 0 };
  
  // Calculate P&L summary for current month
  const filteredSales = state.sales.filter(sale => sale.date.startsWith(currentMonth));
  const filteredExpenses = state.expenses.filter(expense => expense.date.startsWith(currentMonth));
  const filteredAssets = state.assets.filter(asset => {
    const purchaseDate = new Date(asset.purchaseDate);
    return purchaseDate.toISOString().slice(0, 7) === currentMonth;
  });
  
  // Calculate COGS using actual COGS values from sales
  const cogs = filteredSales.reduce((sum, sale) => sum + (sale.cogs || 0), 0);
  
  const grossProfit = monthlySales - cogs;
  
  const operatingExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const depreciationExpense = filteredAssets.reduce((sum, asset) => {
    const purchaseDate = new Date(asset.purchaseDate);
    const currentDate = new Date();
    const yearsPassed = (currentDate - purchaseDate) / (1000 * 60 * 60 * 24 * 365.25);
    const thisYearDepreciation = Math.min(asset.depreciation, asset.depreciation * (yearsPassed - Math.floor(yearsPassed)));
    return sum + thisYearDepreciation;
  }, 0);
  
  const totalExpenses = operatingExpenses + depreciationExpense;
  const netProfit = grossProfit - totalExpenses;
  
  // Update dashboard metrics
  $('#total-sales').textContent = format(monthlySales);
  $('#total-purchases').textContent = format(monthlyPurchases);
  $('#total-expenses').textContent = format(monthlyExpenses);
  $('#cash-balance').textContent = format(cashAccount.balance);
  $('#net-profit').textContent = format(netProfit);
  
  // Update P&L summary section
  $('#dashboard-pnl-sales').textContent = format(monthlySales);
  $('#dashboard-pnl-cogs').textContent = format(cogs);
  $('#dashboard-pnl-gross-profit').textContent = format(grossProfit);
  $('#dashboard-pnl-operating-expenses').textContent = format(operatingExpenses);
  $('#dashboard-pnl-depreciation').textContent = format(depreciationExpense);
  $('#dashboard-pnl-total-expenses').textContent = format(totalExpenses);
  $('#dashboard-pnl-net-profit').textContent = format(netProfit);
  
  // Calculate and update additional KPIs
  const totalReceivables = state.sales.reduce((sum, sale) => {
    const balance = sale.amount - sale.received;
    return sum + (balance > 0 ? balance : 0);
  }, 0);
  
  const totalPayables = state.purchases.reduce((sum, purchase) => {
    const balance = purchase.amount - purchase.paidAmount;
    return sum + (balance > 0 ? balance : 0);
  }, 0);
  
  const inventoryValue = state.inventory.reduce((sum, item) => {
    const avgRate = item.lots.reduce((rateSum, lot) => rateSum + (lot.qty * lot.rate), 0) / 
                   item.lots.reduce((qtySum, lot) => qtySum + lot.qty, 0) || 0;
    return sum + (item.current * avgRate);
  }, 0);
  
  const totalAssets = state.assets.reduce((sum, asset) => sum + asset.bookValue, 0);
  
  $('#total-receivables').textContent = format(totalReceivables);
  $('#total-payables').textContent = format(totalPayables);
  $('#inventory-value').textContent = format(inventoryValue);
  $('#total-assets').textContent = format(totalAssets);
}

function renderSales(searchTerm = '') {
  const tbody = $('#sales-table-body');
  tbody.innerHTML = '';
  const lowerCaseSearchTerm = searchTerm.toLowerCase();

  const filteredSales = state.sales.filter(sale => 
    !lowerCaseSearchTerm || 
    sale.customer.toLowerCase().includes(lowerCaseSearchTerm) ||
    (sale.product && sale.product.toLowerCase().includes(lowerCaseSearchTerm))
  );

  filteredSales.forEach((sale, index) => {
    const balance = sale.amount - sale.received;
    const status = balance <= 0 ? 'Paid' : 'Unpaid';
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${sale.date}</td>
      <td class="px-6 py-4">${sale.customer}</td>
      <td class="px-6 py-4">${sale.product || 'N/A'}</td>
      <td class="px-6 py-4">${sale.quantity || 'N/A'}</td>
      <td class="px-6 py-4">${sale.price ? format(sale.price) : 'N/A'}</td>
      <td class="px-6 py-4">${format(sale.amount)}</td>
      <td class="px-6 py-4">${format(sale.received)}</td>
      <td class="px-6 py-4">${format(balance)}</td>
      <td class="px-6 py-4">
        <span class="px-2 py-1 rounded-full text-xs font-semibold ${status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
          ${status}
        </span>
      </td>
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editSale(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteSale(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
            <td class="px-6 py-4">${format(sale.cogs || 0)}</td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

function renderPurchases(searchTerm = '') {
  const tbody = $('#purchases-table-body');
  tbody.innerHTML = '';
  const lowerCaseSearchTerm = searchTerm.toLowerCase();
  
  const filteredPurchases = state.purchases.filter(p => 
      !lowerCaseSearchTerm || 
      p.supplier.toLowerCase().includes(lowerCaseSearchTerm) ||
      p.material.toLowerCase().includes(lowerCaseSearchTerm)
  );

  filteredPurchases.forEach((purchase, index) => {
    const balance = purchase.amount - purchase.paidAmount;
    const status = balance <= 0 ? 'Paid' : 'Unpaid';
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    
    // Create bill image cell with preview functionality
const billImageCell = purchase.bill 
  ? `<td class="px-6 py-4">
       <button onclick="showBillImage('${purchase.bill}')" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="View Bill">
         <i data-lucide="file-image" class="w-5 h-5"></i>
       </button>
     </td>`
  : '<td class="px-6 py-4 text-gray-400">No bill</td>';
    
    row.innerHTML = `
      <td class="px-6 py-4">${purchase.date}</td>
      <td class="px-6 py-4">${purchase.supplier}</td>
      <td class="px-6 py-4">${purchase.material}</td>
      <td class="px-6 py-4">${purchase.qty}</td>
      <td class="px-6 py-4">${format(purchase.rate)}</td>
      <td class="px-6 py-4">${format(purchase.amount)}</td>
      <td class="px-6 py-4">${format(purchase.paidAmount)}</td>
      <td class="px-6 py-4">${format(balance)}</td>
      <td class="px-6 py-4">
        <span class="px-2 py-1 rounded-full text-xs font-semibold ${status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
          ${status}
        </span>
      </td>
      ${billImageCell}
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editPurchase(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deletePurchase(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

function updateInventory(material, qty, rate) {
  const inventoryItem = state.inventory.find(item => item.material === material);
  if (inventoryItem) {
    inventoryItem.lots.push({ qty, rate, date: new Date().toISOString().slice(0, 10) });
    inventoryItem.current += qty;
  } else {
    state.inventory.push({
      material,
      lots: [{ qty, rate, date: new Date().toISOString().slice(0, 10) }],
      opening: qty,
      current: qty
    });
  }
}

// Deduct inventory using FIFO method
function deductInventoryFIFO(materialName, qtyToDeduct, saleDate) {
  const inventoryItem = state.inventory.find(item => item.material === materialName);
  if (!inventoryItem) {
    showMessage(`Material ${materialName} not found in inventory`, false);
    return;
  }

  // Sort lots by date to ensure FIFO (oldest first)
  const sortedLots = [...inventoryItem.lots].sort((a, b) => new Date(a.date) - new Date(b.date));
  
  let remainingQty = qtyToDeduct;
  
  // Process each lot in FIFO order
  for (let i = 0; i < sortedLots.length && remainingQty > 0; i++) {
    const lot = sortedLots[i];
    
    if (lot.qty <= remainingQty) {
      // Use up entire lot
      remainingQty -= lot.qty;
      // Remove this lot from the original array
      const lotIndex = inventoryItem.lots.findIndex(l => l === lot);
      if (lotIndex !== -1) {
        inventoryItem.lots.splice(lotIndex, 1);
      }
    } else {
      // Partially use this lot
      lot.qty -= remainingQty;
      remainingQty = 0;
    }
  }
  
  // Update current inventory level
  inventoryItem.current -= qtyToDeduct;
  
  // Show warning if we've overdrawn inventory
  if (inventoryItem.current < 0) {
    showMessage(`Warning: Inventory for ${materialName} is negative (${inventoryItem.current})`, false);
  }
}

// Add inventory lot using FIFO method
function addInventoryLot(materialName, qty, rate, date) {
  const inventoryItem = state.inventory.find(item => item.material === materialName);
  if (inventoryItem) {
    // Add new lot to existing material
    inventoryItem.lots.push({
      qty: qty,
      rate: rate,
      date: date
    });
    inventoryItem.current += qty;
  } else {
    // Create new material entry
    state.inventory.push({
      material: materialName,
      lots: [{ qty: qty, rate: rate, date: date }],
      opening: qty,
      current: qty
    });
  }
}

function renderInventory(searchTerm = '') {
  const tbody = $('#inventory-table-body');
  tbody.innerHTML = '';
  const lowerCaseSearchTerm = searchTerm.toLowerCase();

  const filteredInventory = state.inventory.filter(item => 
    !lowerCaseSearchTerm || 
    item.material.toLowerCase().includes(lowerCaseSearchTerm)
  );

  filteredInventory.forEach((item, index) => {
    // Calculate total in and total out based on transactions
    const totalIn = item.lots.reduce((sum, lot) => sum + lot.qty, 0);
    const totalOut = state.bom.filter(b => b.material === item.material).reduce((sum, b) => sum + (b.qtyPer || 0), 0);
    
    // Calculate average rate
    const avgRate = item.lots.reduce((sum, lot) => sum + (lot.qty * lot.rate), 0) / totalIn || 0;
    
    // Calculate total value
    const totalValue = item.current * avgRate;

    // Format lots for display
    const lotsDisplay = item.lots.map(lot => `${lot.qty}@${lot.rate}`).join(', ');

    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${item.material}</td>
      <td class="px-6 py-4">${item.opening}</td>
      <td class="px-6 py-4">${item.current}</td>
      <td class="px-6 py-4">${format(avgRate)}</td>
      <td class="px-6 py-4">${format(totalValue)}</td>
      <td class="px-6 py-4">${lotsDisplay}</td>
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editInventory(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteInventory(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

function getFifoRate(material, qtyUsed) {
  const inventoryItem = state.inventory.find(inv => inv.material === material);
  if (!inventoryItem) {
    return 0;
  }

  let totalCost = 0;
  let remainingQty = qtyUsed;

  // Sort lots by date to ensure FIFO
  const sortedLots = [...inventoryItem.lots].sort((a, b) => new Date(a.date) - new Date(b.date));

  for (const lot of sortedLots) {
    if (remainingQty <= 0) break;
    const qtyFromLot = Math.min(remainingQty, lot.qty);
    totalCost += qtyFromLot * lot.rate;
    remainingQty -= qtyFromLot;
  }
  
  return totalCost / qtyUsed;
}

function renderBoms(searchTerm = '') {
  const tbody = $('#bom-table-body');
  tbody.innerHTML = '';
  const combinedCosts = {};
  const lowerCaseSearchTerm = searchTerm.toLowerCase();

  const filteredBoms = state.bom.filter(b => 
    !lowerCaseSearchTerm || 
    b.product.toLowerCase().includes(lowerCaseSearchTerm) ||
    b.material.toLowerCase().includes(lowerCaseSearchTerm)
  );
  
  filteredBoms.forEach((bom, index) => {
    const materialRate = getFifoRate(bom.material, bom.qtyPer);
    const costPerUnit = materialRate * bom.qtyPer;
    
    // Accumulate combined costs
    if (combinedCosts[bom.product]) {
      combinedCosts[bom.product] += costPerUnit;
    } else {
      combinedCosts[bom.product] = costPerUnit;
    }

    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${bom.product}</td>
      <td class="px-6 py-4">${bom.material}</td>
      <td class="px-6 py-4">${bom.qtyPer}</td>
      <td class="px-6 py-4">${format(materialRate)}</td>
      <td class="px-6 py-4">${format(costPerUnit)}</td>
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editBom(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteBom(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();

  // Render combined costs
  const combinedTbody = $('#combined-costs-table-body');
  combinedTbody.innerHTML = '';
  for (const product in combinedCosts) {
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${product}</td>
      <td class="px-6 py-4">${format(combinedCosts[product])}</td>
    `;
    combinedTbody.appendChild(row);
  }
}

function renderExpenses() {
  const tbody = $('#expenses-table-body');
  tbody.innerHTML = '';
  state.expenses.forEach((expense, index) => {
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    const billImageCell = expense.bill
      ? `<td class="px-6 py-4">
           <button onclick="showBillImage('${expense.bill}')" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="View Bill">
             <i data-lucide="file-image" class="w-5 h-5"></i>
           </button>
         </td>`
      : '<td class="px-6 py-4 text-gray-400">No bill</td>';
    row.innerHTML = `
      <td class="px-6 py-4">${expense.date}</td>
      <td class="px-6 py-4">${expense.category}</td>
      <td class="px-6 py-4">${format(expense.amount)}</td>
      <td class="px-6 py-4">${expense.account}</td>
      <td class="px-6 py-4">${expense.description}</td>
      ${billImageCell}
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editExpense(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteExpense(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

function renderAssets() {
  const tbody = $('#assets-table-body');
  tbody.innerHTML = '';
  const currentDate = new Date();

  state.assets.forEach((asset, index) => {
    const purchaseDate = new Date(asset.purchaseDate);
    const yearsPassed = (currentDate - purchaseDate) / (1000 * 60 * 60 * 24 * 365.25);
    const totalDepreciation = asset.depreciation * yearsPassed;
    const currentBookValue = Math.max(asset.purchasePrice - totalDepreciation, asset.salvageValue);

    asset.bookValue = currentBookValue;

    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    const billImageCell = asset.bill 
      ? `<td class="px-6 py-4">
           <button onclick="showBillImage('${asset.bill}')" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="View Bill">
             <i data-lucide="file-image" class="w-5 h-5"></i>
           </button>
         </td>`
      : '<td class="px-6 py-4 text-gray-400">No bill</td>';
    row.innerHTML = `
      <td class="px-6 py-4">${asset.assetName}</td>
      <td class="px-6 py-4">${asset.purchaseDate}</td>
      <td class="px-6 py-4">${format(asset.purchasePrice)}</td>
      <td class="px-6 py-4">${format(asset.salvageValue)}</td>
      <td class="px-6 py-4">${asset.usefulLife}</td>
      <td class="px-6 py-4">${format(asset.depreciation)}</td>
      <td class="px-6 py-4">${format(asset.bookValue)}</td>
      ${billImageCell}
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editAsset(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteAsset(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

function renderAccounts() {
  const tbody = $('#accounts-table-body');
  tbody.innerHTML = '';
  state.accounts.forEach((account, index) => {
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${account.name}</td>
      <td class="px-6 py-4">${account.type}</td>
      <td class="px-6 py-4">${format(account.balance)}</td>
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editAccount(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteAccount(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

function renderPnl() {
  const totalSales = state.sales.reduce((sum, sale) => sum + sale.amount, 0);

  // Calculate COGS using actual sales.cogs values
  const cogs = state.sales.reduce((sum, sale) => sum + (sale.cogs || 0), 0);

  const grossProfit = totalSales - cogs;

  const operatingExpenses = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const depreciationExpense = state.assets.reduce((sum, asset) => {
      const purchaseDate = new Date(asset.purchaseDate);
      const currentDate = new Date();
      const yearsPassed = (currentDate - purchaseDate) / (1000 * 60 * 60 * 24 * 365.25);
      // Ensure we only calculate for the current year, and don't exceed useful life
      const thisYearDepreciation = Math.min(asset.depreciation, asset.depreciation * (yearsPassed - Math.floor(yearsPassed)));
      return sum + thisYearDepreciation;
  }, 0);

  const totalExpenses = operatingExpenses + depreciationExpense;
  const netProfit = grossProfit - totalExpenses;

  $('#pnl-total-sales').textContent = format(totalSales);
  $('#pnl-cogs').textContent = format(cogs);
  $('#pnl-gross-profit').textContent = format(grossProfit);
  $('#pnl-operating-expenses').textContent = format(operatingExpenses);
  $('#pnl-depreciation-expense').textContent = format(depreciationExpense);
  $('#pnl-total-expenses').textContent = format(totalExpenses);
  $('#pnl-net-profit').textContent = format(netProfit);
}

// New P&L functions
function populateMonthSelector() {
  const selector = $('#pnl-month-selector');
  selector.innerHTML = '';
  
  // Add "All Months" option
  const allOption = document.createElement('option');
  allOption.value = 'all';
  allOption.textContent = 'All Months';
  selector.appendChild(allOption);
  
  // Add the last 12 months
  const currentDate = new Date();
  for (let i = 0; i < 12; i++) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
    const option = document.createElement('option');
    option.value = date.toISOString().slice(0, 7); // YYYY-MM format
    option.textContent = date.toLocaleString('default', { month: 'long', year: 'numeric' });
    selector.appendChild(option);
  }
  
  // Set default to current month
  selector.value = currentDate.toISOString().slice(0, 7);
}

function renderPnlForMonth(selectedMonth) {
  let filteredSales, filteredPurchases, filteredExpenses, filteredAssets;
  
  if (selectedMonth === 'all') {
    filteredSales = state.sales;
    filteredPurchases = state.purchases;
    filteredExpenses = state.expenses;
    filteredAssets = state.assets;
  } else {
    filteredSales = state.sales.filter(sale => sale.date.startsWith(selectedMonth));
    filteredPurchases = state.purchases.filter(purchase => purchase.date.startsWith(selectedMonth));
    filteredExpenses = state.expenses.filter(expense => expense.date.startsWith(selectedMonth));
    filteredAssets = state.assets.filter(asset => {
      const purchaseDate = new Date(asset.purchaseDate);
      return purchaseDate.toISOString().slice(0, 7) === selectedMonth;
    });
  }
  
  // Calculate P&L values
  const totalSales = filteredSales.reduce((sum, sale) => sum + sale.amount, 0);
  
  // Calculate COGS
  let cogs = 0;
  const productCosts = {};
  state.bom.forEach(bom => {
      const materialRate = getFifoRate(bom.material, bom.qtyPer);
      const costPerUnit = materialRate * bom.qtyPer;
      if (productCosts[bom.product]) {
          productCosts[bom.product] += costPerUnit;
      } else {
          productCosts[bom.product] = costPerUnit;
      }
  });
  // This is a placeholder as sales don't contain product info.
  // We assume a simple ratio or average cost for now.
  cogs = totalSales * 0.5; 
  
  const grossProfit = totalSales - cogs;
  
  const operatingExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const depreciationExpense = filteredAssets.reduce((sum, asset) => {
      const purchaseDate = new Date(asset.purchaseDate);
      const currentDate = new Date();
      const yearsPassed = (currentDate - purchaseDate) / (1000 * 60 * 60 * 24 * 365.25);
      // Ensure we only calculate for the current year, and don't exceed useful life
      const thisYearDepreciation = Math.min(asset.depreciation, asset.depreciation * (yearsPassed - Math.floor(yearsPassed)));
      return sum + thisYearDepreciation;
  }, 0);
  
  const totalExpenses = operatingExpenses + depreciationExpense;
  const netProfit = grossProfit - totalExpenses;
  
  // Update UI
  $('#pnl-total-sales').textContent = format(totalSales);
  $('#pnl-cogs').textContent = format(cogs);
  $('#pnl-gross-profit').textContent = format(grossProfit);
  $('#pnl-operating-expenses').textContent = format(operatingExpenses);
  $('#pnl-depreciation-expense').textContent = format(depreciationExpense);
  $('#pnl-total-expenses').textContent = format(totalExpenses);
  $('#pnl-net-profit').textContent = format(netProfit);
  
  // Update month name display
  if (selectedMonth === 'all') {
    $('#pnl-month-name').textContent = 'All Months';
  } else {
    const monthDate = new Date(selectedMonth + '-01');
    $('#pnl-month-name').textContent = monthDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  }
}

function renderMonthlyPnlReport() {
  const tbody = $('#pnl-monthly-report-body');
  tbody.innerHTML = '';
  
  // Get all unique months from sales, purchases, and expenses
  const months = new Set([
    ...state.sales.map(sale => sale.date.slice(0, 7)),
    ...state.purchases.map(purchase => purchase.date.slice(0, 7)),
    ...state.expenses.map(expense => expense.date.slice(0, 7))
  ]);
  
  // Convert to array and sort
  const sortedMonths = Array.from(months).sort((a, b) => new Date(b + '-01') - new Date(a + '-01'));
  
  // Create report for each month
  sortedMonths.forEach(month => {
    const monthDate = new Date(month + '-01');
    const monthName = monthDate.toLocaleString('default', { month: 'short' });
    
    // Filter data for this month
    const monthlySales = state.sales.filter(sale => sale.date.startsWith(month));
    const monthlyPurchases = state.purchases.filter(purchase => purchase.date.startsWith(month));
    const monthlyExpenses = state.expenses.filter(expense => expense.date.startsWith(month));
    const monthlyAssets = state.assets.filter(asset => asset.purchaseDate.startsWith(month));
    
    // Calculate values
    const totalSales = monthlySales.reduce((sum, sale) => sum + sale.amount, 0);
    
    // Calculate COGS (using same placeholder logic as main P&L)
    let cogs = totalSales * 0.5;
    
    const grossProfit = totalSales - cogs;
    const operatingExpenses = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const depreciationExpense = monthlyAssets.reduce((sum, asset) => {
      const purchaseDate = new Date(asset.purchaseDate);
      const currentDate = new Date();
      const yearsPassed = (currentDate - purchaseDate) / (1000 * 60 * 60 * 24 * 365.25);
      const thisYearDepreciation = Math.min(asset.depreciation, asset.depreciation * (yearsPassed - Math.floor(yearsPassed)));
      return sum + thisYearDepreciation;
    }, 0);
    
    const totalExpenses = operatingExpenses + depreciationExpense;
    const netProfit = grossProfit - totalExpenses;
    
    // Create row
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-4 py-3">${monthName}</td>
      <td class="px-4 py-3">${format(totalSales)}</td>
      <td class="px-4 py-3">${format(cogs)}</td>
      <td class="px-4 py-3">${format(grossProfit)}</td>
      <td class="px-4 py-3">${format(operatingExpenses)}</td>
      <td class="px-4 py-3">${format(depreciationExpense)}</td>
      <td class="px-4 py-3">${format(totalExpenses)}</td>
      <td class="px-4 py-3">${format(netProfit)}</td>
    `;
    tbody.appendChild(row);
  });
}

function renderBalances() {
  const balancesTbody = $('#balances-table-body');
  balancesTbody.innerHTML = '';
  state.accounts.forEach(account => {
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${account.name}</td>
      <td class="px-6 py-4">${format(account.balance)}</td>
    `;
    balancesTbody.appendChild(row);
  });

  const receivablesTbody = $('#receivables-table-body');
  receivablesTbody.innerHTML = '';
  const receivables = {};
  state.sales.forEach(sale => {
    const balance = sale.amount - sale.received;
    if (balance > 0) {
      if (receivables[sale.customer]) {
        receivables[sale.customer] += balance;
      } else {
        receivables[sale.customer] = balance;
      }
    }
  });

  for (const customer in receivables) {
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${customer}</td>
      <td class="px-6 py-4">${format(receivables[customer])}</td>
      <td class="px-6 py-4 table-cell-actions">
        <button onclick="showReceivePaymentModal('${customer}')" class="text-indigo-600 hover:text-indigo-900 transition-colors text-sm">
          Receive Payment
        </button>
      </td>
    `;
    receivablesTbody.appendChild(row);
  }

  const payablesTbody = $('#payables-table-body');
  payablesTbody.innerHTML = '';
  const payables = {};
  state.purchases.forEach(purchase => {
    const balance = purchase.amount - purchase.paidAmount;
    if (balance > 0) {
      if (payables[purchase.supplier]) {
        payables[purchase.supplier] += balance;
      } else {
        payables[purchase.supplier] = balance;
      }
    }
  });

  for (const supplier in payables) {
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${supplier}</td>
      <td class="px-6 py-4">${format(payables[supplier])}</td>
      <td class="px-6 py-4 table-cell-actions">
        <button onclick="showPaySupplierModal('${supplier}')" class="text-red-600 hover:text-red-900 transition-colors text-sm">
          Pay Supplier
        </button>
      </td>
    `;
    payablesTbody.appendChild(row);
  }

  lucide.createIcons();
}

function renderUsers() {
  const tbody = $('#users-table-body');
  tbody.innerHTML = '';
  state.users.forEach((user, index) => {
    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${user.username}</td>
      <td class="px-6 py-4">${user.name}</td>
      <td class="px-6 py-4">${user.role}</td>
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editUser(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteUser(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

function renderRoles() {
  const tbody = $('#roles-table-body');
  tbody.innerHTML = '';
  state.roles.forEach((role, index) => {
    const permissions = Object.keys(role.permissions)
      .filter(key => role.permissions[key])
      .map(key => key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
      .join(', ');

    const row = document.createElement('tr');
    row.className = 'bg-white border-b hover:bg-gray-50';
    row.innerHTML = `
      <td class="px-6 py-4">${role.name}</td>
      <td class="px-6 py-4">${permissions || 'No Permissions'}</td>
      <td class="px-6 py-4 table-cell-actions">
        <div class="flex gap-2">
          <button onclick="editRole(${index})" class="text-indigo-600 hover:text-indigo-900 transition-colors" title="Edit">
            <i data-lucide="square-pen" class="w-5 h-5"></i>
          </button>
          <button onclick="deleteRole(${index})" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
            <i data-lucide="trash-2" class="w-5 h-5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
  lucide.createIcons();
}

// Global variables for export type
let currentExportType = 'sales'; // 'sales', 'purchases', 'expenses'

function handleSalesReportExports() {
  currentExportType = 'sales';
  showExportOptionsModal('Sales Report');
}

function handlePurchasesReportExports() {
  currentExportType = 'purchases';
  showExportOptionsModal('Purchases Report');
}

function handleExpensesReportExports() {
  currentExportType = 'expenses';
  showExportOptionsModal('Expenses Report');
}

function showExportOptionsModal(title) {
  // Create export options modal if it doesn't exist
  if (!$('#export-options-modal')) {
    createExportOptionsModal();
  }
  
  // Update modal title
  $('#export-options-modal-title').textContent = `Export ${title}`;
  
  // Populate date range inputs with default values
  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().slice(0, 10);
  
  $('#export-start-date').value = thirtyDaysAgoStr;
  $('#export-end-date').value = today;
  
  showModal('export-options-modal');
}

function createExportOptionsModal() {
  const modalHTML = `
    <div id="export-options-modal" class="modal-overlay hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div class="p-6">
          <h3 id="export-options-modal-title" class="text-lg font-semibold text-gray-900 mb-4">Export Report</h3>
          
          <div class="space-y-4">
            <!-- Date Range -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
              <div class="grid grid-cols-2 gap-2">
                <input type="date" id="export-start-date" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <input type="date" id="export-end-date" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
              </div>
            </div>
            
            <!-- Format Selection -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Export Format</label>
              <div class="space-y-2">
                <label class="flex items-center">
                  <input type="radio" name="export-format" value="pdf" class="form-radio h-4 w-4 text-indigo-600" checked>
                  <span class="ml-2 text-sm text-gray-700">PDF Document</span>
                </label>
                <label class="flex items-center">
                  <input type="radio" name="export-format" value="print" class="form-radio h-4 w-4 text-indigo-600">
                  <span class="ml-2 text-sm text-gray-700">Print Report</span>
                </label>
                <label class="flex items-center">
                  <input type="radio" name="export-format" value="csv" class="form-radio h-4 w-4 text-indigo-600">
                  <span class="ml-2 text-sm text-gray-700">CSV File</span>
                </label>
                <label class="flex items-center">
                  <input type="radio" name="export-format" value="excel" class="form-radio h-4 w-4 text-indigo-600">
                  <span class="ml-2 text-sm text-gray-700">Excel Spreadsheet</span>
                </label>
              </div>
            </div>
            
            <!-- Additional Options -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Options</label>
              <div class="space-y-2">
                <label class="flex items-center">
                  <input type="checkbox" id="export-include-summary" class="form-checkbox h-4 w-4 text-indigo-600" checked>
                  <span class="ml-2 text-sm text-gray-700">Include Summary</span>
                </label>
                <label class="flex items-center">
                  <input type="checkbox" id="export-include-details" class="form-checkbox h-4 w-4 text-indigo-600" checked>
                  <span class="ml-2 text-sm text-gray-700">Include Detailed List</span>
                </label>
              </div>
            </div>
          </div>
          
          <div class="mt-6 flex justify-end space-x-3">
            <button type="button" onclick="closeModal('export-options-modal')" class="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              Cancel
            </button>
            <button type="button" onclick="processExport()" class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              Export
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
}

function processExport() {
  const startDate = $('#export-start-date').value;
  const endDate = $('#export-end-date').value;
  const format = $('input[name="export-format"]:checked').value;
  const includeSummary = $('#export-include-summary').checked;
  const includeDetails = $('#export-include-details').checked;
  
  // Validate date range
  if (!startDate || !endDate) {
    showMessage('Please select a valid date range', false);
    return;
  }
  
  if (new Date(startDate) > new Date(endDate)) {
    showMessage('Start date cannot be after end date', false);
    return;
  }
  
  let filteredData;
  let exportFunction;
  
  // Filter data based on current export type
  switch (currentExportType) {
    case 'sales':
      filteredData = state.sales.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate >= new Date(startDate) && saleDate <= new Date(endDate);
      });
      exportFunction = exportSalesData;
      break;
      
    case 'purchases':
      filteredData = state.purchases.filter(purchase => {
        const purchaseDate = new Date(purchase.date);
        return purchaseDate >= new Date(startDate) && purchaseDate <= new Date(endDate);
      });
      exportFunction = exportPurchasesData;
      break;
      
    case 'expenses':
      filteredData = state.expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate >= new Date(startDate) && expenseDate <= new Date(endDate);
      });
      exportFunction = exportExpensesData;
      break;
  }
  
  if (filteredData.length === 0) {
    showMessage(`No ${currentExportType} found in the selected date range`, false);
    return;
  }
  
  const exportOptions = {
    startDate,
    endDate,
    includeSummary,
    includeDetails,
    type: currentExportType
  };
  
  // Process export based on selected format
  switch (format) {
    case 'pdf':
      exportToPDF(filteredData, exportOptions);
      break;
    case 'print':
      exportToPrint(filteredData, exportOptions);
      break;
    case 'csv':
      exportToCSV(filteredData, exportOptions);
      break;
    case 'excel':
      exportToExcel(filteredData, exportOptions);
      break;
  }
  
  closeModal('export-options-modal');
  showMessage(`${currentExportType.charAt(0).toUpperCase() + currentExportType.slice(1)} export completed successfully!`);
}

function exportToPDF(data, options) {
  if (typeof window.pdfExporter === 'undefined') {
    showMessage('PDF export functionality is not available. Please try another format.', false);
    return;
  }
  
  switch (options.type) {
    case 'sales':
      window.pdfExporter.exportSalesReport(data, options);
      break;
    case 'purchases':
      window.pdfExporter.exportPurchasesReport(data, options);
      break;
    case 'expenses':
      window.pdfExporter.exportExpensesReport(data, options);
      break;
  }
}

function exportToPrint(data, options) {
  if (typeof window.printReporter === 'undefined') {
    showMessage('Print functionality is not available. Please try another format.', false);
    return;
  }
  
  switch (options.type) {
    case 'sales':
      window.printReporter.printSalesReport(data, options);
      break;
    case 'purchases':
      window.printReporter.printPurchasesReport(data, options);
      break;
    case 'expenses':
      window.printReporter.printExpensesReport(data, options);
      break;
  }
}

function exportToCSV(data, options) {
  switch (options.type) {
    case 'sales':
      exportSalesData(data, options, 'csv');
      break;
    case 'purchases':
      exportPurchasesData(data, options, 'csv');
      break;
    case 'expenses':
      exportExpensesData(data, options, 'csv');
      break;
  }
}

function exportToExcel(data, options) {
  // For Excel export, we'll create a CSV file (which Excel can open)
  exportToCSV(data, options);
}

// Sales export function
function exportSalesData(salesData, options, format = 'csv') {
  let csvContent = 'Date,Customer,Product,Quantity,Price,Amount,Received,Balance,Status,COGS\n';
  
  salesData.forEach(sale => {
    const balance = sale.amount - sale.received;
    const status = balance <= 0 ? 'Paid' : 'Due';
    
    csvContent += `"${sale.date}","${sale.customer}","${sale.product || 'N/A'}","${sale.quantity || 'N/A'}","${sale.price || 'N/A'}","${sale.amount}","${sale.received}","${balance}","${status}","${sale.cogs || 0}"\n`;
  });
  
  // Add summary if requested
  if (options.includeSummary) {
    const summary = calculateSalesSummary(salesData);
    csvContent += '\nSALES SUMMARY\n';
    csvContent += `Total Sales,${summary.totalSales}\n`;
    csvContent += `Total Received,${summary.totalReceived}\n`;
    csvContent += `Total Outstanding,${summary.totalOutstanding}\n`;
    csvContent += `Total COGS,${summary.totalCogs}\n`;
    csvContent += `Gross Profit,${summary.grossProfit}\n`;
    csvContent += `Number of Sales,${summary.totalCount}\n`;
  }
  
  if (format === 'csv') {
    downloadCSV(csvContent, 'sales_report', options);
  }
}

// Purchases export function
function exportPurchasesData(purchasesData, options, format = 'csv') {
  let csvContent = 'Date,Supplier,Material,Quantity,Rate,Amount,Paid Amount,Balance,Status\n';
  
  purchasesData.forEach(purchase => {
    const balance = purchase.amount - purchase.paidAmount;
    const status = balance <= 0 ? 'Paid' : 'Due';
    
    csvContent += `"${purchase.date}","${purchase.supplier}","${purchase.material}","${purchase.qty}","${purchase.rate}","${purchase.amount}","${purchase.paidAmount}","${balance}","${status}"\n`;
  });
  
  // Add summary if requested
  if (options.includeSummary) {
    const summary = calculatePurchasesSummary(purchasesData);
    csvContent += '\nPURCHASES SUMMARY\n';
    csvContent += `Total Purchases,${summary.totalPurchases}\n`;
    csvContent += `Total Paid,${summary.totalPaid}\n`;
    csvContent += `Total Outstanding,${summary.totalOutstanding}\n`;
    csvContent += `Number of Purchases,${summary.totalCount}\n`;
  }
  
  if (format === 'csv') {
    downloadCSV(csvContent, 'purchases_report', options);
  }
}

// Expenses export function
function exportExpensesData(expensesData, options, format = 'csv') {
  let csvContent = 'Date,Category,Description,Amount,Account\n';
  
  expensesData.forEach(expense => {
    csvContent += `"${expense.date}","${expense.category}","${expense.description}","${expense.amount}","${expense.account}"\n`;
  });
  
  // Add summary if requested
  if (options.includeSummary) {
    const summary = calculateExpensesSummary(expensesData);
    csvContent += '\nEXPENSES SUMMARY\n';
    csvContent += `Total Expenses,${summary.totalExpenses}\n`;
    csvContent += `Number of Expenses,${summary.totalCount}\n`;
    
    // Add category breakdown
    csvContent += '\nCATEGORY BREAKDOWN\n';
    for (const category in summary.categoryBreakdown) {
      csvContent += `${category},${summary.categoryBreakdown[category]}\n`;
    }
  }
  
  if (format === 'csv') {
    downloadCSV(csvContent, 'expenses_report', options);
  }
}

// Helper function to download CSV
function downloadCSV(csvContent, baseName, options) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = generateExportFilename(baseName, options, 'csv');
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Summary calculation functions
function calculateSalesSummary(salesData) {
  const totalSales = salesData.reduce((sum, sale) => sum + sale.amount, 0);
  const totalReceived = salesData.reduce((sum, sale) => sum + sale.received, 0);
  const totalOutstanding = salesData.reduce((sum, sale) => sum + (sale.amount - sale.received), 0);
  const totalCogs = salesData.reduce((sum, sale) => sum + (sale.cogs || 0), 0);
  const grossProfit = totalSales - totalCogs;
  
  return {
    totalSales,
    totalReceived,
    totalOutstanding,
    totalCogs,
    grossProfit,
    totalCount: salesData.length
  };
}

function calculatePurchasesSummary(purchasesData) {
  const totalPurchases = purchasesData.reduce((sum, purchase) => sum + purchase.amount, 0);
  const totalPaid = purchasesData.reduce((sum, purchase) => sum + purchase.paidAmount, 0);
  const totalOutstanding = purchasesData.reduce((sum, purchase) => sum + (purchase.amount - purchase.paidAmount), 0);
  
  return {
    totalPurchases,
    totalPaid,
    totalOutstanding,
    totalCount: purchasesData.length
  };
}

function calculateExpensesSummary(expensesData) {
  const totalExpenses = expensesData.reduce((sum, expense) => sum + expense.amount, 0);
  const categoryBreakdown = {};
  
  expensesData.forEach(expense => {
    if (categoryBreakdown[expense.category]) {
      categoryBreakdown[expense.category] += expense.amount;
    } else {
      categoryBreakdown[expense.category] = expense.amount;
    }
  });
  
  return {
    totalExpenses,
    totalCount: expensesData.length,
    categoryBreakdown
  };
}

function generateExportFilename(baseName, options, extension) {
  let filename = baseName;
  
  if (options.startDate && options.endDate) {
    filename += `_${options.startDate}_to_${options.endDate}`;
  }
  
  filename += `_${new Date().toISOString().slice(0, 10)}.${extension}`;
  
  return filename;
}

// Add event listener for export options modal
document.addEventListener('DOMContentLoaded', () => {
  // Add this to the existing event listeners
  // ... existing code ...
  
  // Add export options modal creation
  createExportOptionsModal();
  
  // Add event listeners for export buttons
  $('#export-sales-btn').addEventListener('click', handleSalesReportExports);
  $('#export-purchases-btn').addEventListener('click', handlePurchasesReportExports);
  $('#export-expenses-btn').addEventListener('click', handleExpensesReportExports);
});
