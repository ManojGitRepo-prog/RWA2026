// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Storage fallback
const STORAGE_KEY = 'mcs_flats_data';
const LOGO_KEY = 'mcs_logo_data';

// State
let flats = [];
let appLogoData = null;
let useAPI = false;

// DOM Elements
const form = document.getElementById('addFlatForm');
const tableBody = document.querySelector('#flatTable tbody');
const emptyState = document.getElementById('emptyState');
const reportBtn = document.getElementById('reportBtn');
const invoiceBtn = document.getElementById('invoiceBtn');
const toastContainer = document.getElementById('toastContainer');

// Modals
const reportModal = document.getElementById('reportModal');
const closeReportBtn = document.getElementById('closeReportBtn');
const invoiceModal = document.getElementById('invoiceModal');
const closeInvoiceBtn = document.getElementById('closeInvoiceBtn');

// Logo
const logoInput = document.getElementById('logoInput');
const uploadLogoBtn = document.getElementById('uploadLogoBtn');
const appLogoImg = document.getElementById('appLogo');
const invoiceLogoImg = document.getElementById('invoiceLogo');

// Invoice Elements
const invoiceFlatSelect = document.getElementById('invoiceFlatSelect');
const invoicePreview = document.getElementById('invoicePreview');
const doPrintBtn = document.getElementById('doPrintBtn');
const downloadInvoiceBtn = document.getElementById('downloadInvoiceBtn');
const printAllBtn = document.getElementById('printAllBtn');
const printAllContainer = document.getElementById('printAllContainer');

// Status & Dashboard
const connectionStatus = document.getElementById('connectionStatus');
const statusText = document.getElementById('statusText');
const searchInput = document.getElementById('searchInput');
const statTotalFlats = document.getElementById('statTotalFlats');
const statTotalPaidCount = document.getElementById('statTotalPaidCount');
const statTotalPending = document.getElementById('statTotalPending');
const statTotalRemaining = document.getElementById('statTotalRemaining');

// Settings & Export
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const settingsForm = document.getElementById('settingsForm');
const exportCsvBtn = document.getElementById('exportCsvBtn');

let appSettings = {
    orgName: 'Eternal Perseverance Association',
    orgAddress: 'Phase 1, Sector 2, New Delhi - 110001',
    treasurerName: 'Treasurer'
};

// ============ SERVER HEALTH CHECK ============

async function checkServerHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`, {
            method: 'GET',
            signal: AbortSignal.timeout(2000)
        });
        return response.ok;
    } catch (error) {
        return false;
    }
}

// ============ API HELPER FUNCTIONS ============

async function fetchFlats() {
    if (!useAPI) {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    }

    try {
        const response = await fetch(`${API_BASE_URL}/flats`);
        if (!response.ok) throw new Error('Failed to fetch flats');
        return await response.json();
    } catch (error) {
        console.error('Error fetching flats:', error);
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    }
}

async function createFlat(flatData) {
    if (!useAPI) {
        // Check for duplicate
        const flats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        if (flats.some(f => f.flatNo === flatData.flatNo)) {
            showToast(`Flat ${flatData.flatNo} already exists!`, 'default');
            return null;
        }

        const newFlat = {
            id: Date.now(),
            ...flatData,
            status: 'pending'
        };
        flats.push(newFlat);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(flats));
        return newFlat;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/flats`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(flatData)
        });

        if (response.status === 409) {
            showToast(`Flat ${flatData.flatNo} already exists!`, 'default');
            return null;
        }

        if (!response.ok) throw new Error('Failed to create flat');
        return await response.json();
    } catch (error) {
        console.error('Error creating flat:', error);
        showToast('Failed to add flat', 'default');
        return null;
    }
}

async function updateFlatStatus(id, status) {
    if (!useAPI) {
        const flats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        const flat = flats.find(f => f.id === id);
        if (flat) {
            flat.status = status;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(flats));
            return { message: 'Updated' };
        }
        return null;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/flats/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        if (!response.ok) throw new Error('Failed to update flat');
        return await response.json();
    } catch (error) {
        console.error('Error updating flat:', error);
        showToast('Failed to update flat', 'default');
        return null;
    }
}

async function deleteFlatAPI(id) {
    if (!useAPI) {
        let flats = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        flats = flats.filter(f => f.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(flats));
        return { message: 'Deleted' };
    }

    try {
        const response = await fetch(`${API_BASE_URL}/flats/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete flat');
        return await response.json();
    } catch (error) {
        console.error('Error deleting flat:', error);
        showToast('Failed to delete flat', 'default');
        return null;
    }
}

async function fetchLogo() {
    if (!useAPI) {
        return localStorage.getItem(LOGO_KEY) || null;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/logo`);
        if (!response.ok) throw new Error('Failed to fetch logo');
        const data = await response.json();
        return data.logo;
    } catch (error) {
        console.error('Error fetching logo:', error);
        return localStorage.getItem(LOGO_KEY) || null;
    }
}

async function uploadLogoAPI(logoData) {
    if (!useAPI) {
        localStorage.setItem(LOGO_KEY, logoData);
        return { message: 'Saved' };
    }

    try {
        const response = await fetch(`${API_BASE_URL}/logo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ logo: logoData })
        });
        if (!response.ok) throw new Error('Failed to upload logo');
        return await response.json();
    } catch (error) {
        console.error('Error uploading logo:', error);
        showToast('Failed to upload logo', 'default');
        return null;
    }
}

async function fetchSettings() {
    if (!useAPI) {
        const local = localStorage.getItem('mcs_settings');
        return local ? JSON.parse(local) : null;
    }
    try {
        const name = await getSetting('orgName');
        const addr = await getSetting('orgAddress');
        const treas = await getSetting('treasurerName');
        if (!name && !addr && !treas) return null;
        return { orgName: name, orgAddress: addr, treasurerName: treas };
    } catch (e) { return null; }
}

async function getSetting(key) {
    try {
        const response = await fetch(`${API_BASE_URL}/settings/${key}`);
        if (!response.ok) return null;
        const data = await response.json();
        return data.value;
    } catch (e) { return null; }
}

async function saveSettingAPI(key, value) {
    if (!useAPI) {
        const s = JSON.parse(localStorage.getItem('mcs_settings') || '{}');
        s[key] = value;
        localStorage.setItem('mcs_settings', JSON.stringify(s));
        return;
    }
    await fetch(`${API_BASE_URL}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value })
    });
}

// ============ INITIALIZATION ============

async function init() {
    useAPI = await checkServerHealth();

    if (useAPI) {
        console.log('✓ Connected to SQLite database server');
        connectionStatus.className = 'status-badge status-online';
        statusText.textContent = 'SQLite Connected';
        showToast('Connected to database server', 'success');
    } else {
        console.log('⚠ Server not available - using localStorage');
        connectionStatus.className = 'status-badge status-offline';
        statusText.textContent = 'Offline Mode';
        showToast('Using local storage', 'default');
    }

    await loadFlatsFromDB();
    await loadLogoFromDB();
    await loadSettingsFromDB();
    setupEventDelegation();
}

async function loadSettingsFromDB() {
    const s = await fetchSettings();
    if (s) {
        appSettings = { ...appSettings, ...s };
        updateUISettings();
    }
}

function updateUISettings() {
    document.querySelectorAll('.org-name-text').forEach(el => el.textContent = appSettings.orgName);
    document.querySelectorAll('.org-address-text').forEach(el => el.textContent = appSettings.orgAddress);
    document.querySelectorAll('.treasurer-name-text').forEach(el => el.textContent = appSettings.treasurerName);
    // Update inputs in modal
    document.getElementById('setOrgName').value = appSettings.orgName;
    document.getElementById('setOrgAddress').value = appSettings.orgAddress;
    document.getElementById('setTreasurer').value = appSettings.treasurerName;
}

async function loadFlatsFromDB() {
    flats = await fetchFlats();
    renderTable();
}

async function loadLogoFromDB() {
    appLogoData = await fetchLogo();
    if (appLogoData) {
        appLogoImg.src = appLogoData;
        appLogoImg.classList.remove('hidden');
        invoiceLogoImg.src = appLogoData;
        invoiceLogoImg.classList.remove('hidden');
        // Hide upload button after logo is loaded
        uploadLogoBtn.classList.add('hidden');
    }
}

// ============ EVENT LISTENERS ============

form.addEventListener('submit', (e) => {
    e.preventDefault();
    addFlat();
});

// Report Modal
reportBtn.addEventListener('click', generateReport);
closeReportBtn.addEventListener('click', () => reportModal.classList.add('hidden'));

// Invoice Modal
invoiceBtn.addEventListener('click', openInvoiceModal);
closeInvoiceBtn.addEventListener('click', () => invoiceModal.classList.add('hidden'));

// Print All
printAllBtn.addEventListener('click', printAllInvoices);

// Modal Outside Click
window.addEventListener('click', (e) => {
    if (e.target === reportModal) reportModal.classList.add('hidden');
    if (e.target === invoiceModal) invoiceModal.classList.add('hidden');
});

// Logo Upload
uploadLogoBtn.addEventListener('click', () => logoInput.click());
logoInput.addEventListener('change', handleLogoUpload);

// Search
searchInput.addEventListener('input', () => renderTable());

// Settings
settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newSettings = {
        orgName: document.getElementById('setOrgName').value,
        orgAddress: document.getElementById('setOrgAddress').value,
        treasurerName: document.getElementById('setTreasurer').value
    };
    for (const [key, value] of Object.entries(newSettings)) {
        await saveSettingAPI(key, value);
    }
    appSettings = newSettings;
    updateUISettings();
    settingsModal.classList.add('hidden');
    showToast('Settings saved successfully', 'success');
});

// Export CSV
exportCsvBtn.addEventListener('click', exportToCSV);

// Invoice Interactions
invoiceFlatSelect.addEventListener('change', generateInvoicePreview);
doPrintBtn.addEventListener('click', () => {
    printAllContainer.innerHTML = '';
    window.print();
});

downloadInvoiceBtn.addEventListener('click', downloadInvoiceAsPDF);

function setupEventDelegation() {
    tableBody.addEventListener('click', (e) => {
        const target = e.target;
        const btn = target.closest('button');

        if (!btn) return;

        const id = Number(btn.dataset.id);

        if (btn.classList.contains('action-toggle')) {
            toggleStatus(id);
        } else if (btn.classList.contains('action-delete')) {
            deleteFlat(id);
        }
    });
}

// ============ CRUD FUNCTIONS ============

async function addFlat() {
    const flatNo = document.getElementById('flatNo').value.trim();
    const sqft = parseFloat(document.getElementById('sqft').value);
    const monthlyMaintenance = parseFloat(document.getElementById('monthlyMaintenance').value);
    const advancePaid = parseFloat(document.getElementById('advancePaid').value) || 0;
    const calculatedAmount = parseFloat(document.getElementById('calculatedAmount').value) || 0;
    const paymentAdjusted = parseFloat(document.getElementById('paymentAdjusted').value) || 0;
    const toBePaid = parseFloat(document.getElementById('toBePaid').value);
    const remainingAmount = parseFloat(document.getElementById('remainingAmount').value) || 0;

    const newFlat = await createFlat({
        flatNo,
        sqft,
        monthlyMaintenance,
        advancePaid,
        calculatedAmount,
        paymentAdjusted,
        toBePaid,
        remainingAmount
    });

    if (newFlat) {
        await loadFlatsFromDB();
        form.reset();
        showToast(`Flat ${flatNo} added successfully`, 'success');
    }
}

async function toggleStatus(id) {
    const flat = flats.find(f => f.id === id);
    if (!flat) return;

    const newStatus = flat.status === 'paid' ? 'pending' : 'paid';
    const result = await updateFlatStatus(id, newStatus);

    if (result) {
        await loadFlatsFromDB();
        const msg = newStatus === 'paid' ? 'Marked as Paid' : 'Marked as Pending';
        showToast(`${msg} for Flat ${flat.flatNo}`, newStatus === 'paid' ? 'success' : 'default');
    }
}

async function deleteFlat(id) {
    const result = await deleteFlatAPI(id);

    if (result) {
        await loadFlatsFromDB();
        showToast('Record deleted', 'success');
    }
}

// ============ REPORT FUNCTIONS ============

function generateReport() {
    const paidFlats = flats.filter(f => f.status === 'paid');
    const pendingFlats = flats.filter(f => f.status === 'pending');

    const totalPendingAmount = pendingFlats.reduce((sum, flat) => sum + Number(flat.toBePaid), 0);
    const totalPaidAmount = paidFlats.reduce((sum, flat) => sum + Number(flat.toBePaid), 0);

    document.getElementById('paidCount').textContent = paidFlats.length;
    document.getElementById('pendingAmount').textContent = `₹${totalPendingAmount.toFixed(2)}`;

    // Pending flats list
    const pendingListEl = document.getElementById('pendingList');
    pendingListEl.innerHTML = '';

    if (pendingFlats.length > 0) {
        pendingFlats.forEach(flat => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span><strong>${flat.flatNo}</strong> - ${flat.sqft} SqFt</span>
                <span>₹${flat.toBePaid}</span>
            `;
            pendingListEl.appendChild(li);
        });
    } else {
        pendingListEl.innerHTML = '<li style="text-align: center; color: var(--text-muted)">No pending payments</li>';
    }

    // Paid flats list
    const paidListEl = document.getElementById('paidList');
    paidListEl.innerHTML = '';

    if (paidFlats.length > 0) {
        paidFlats.forEach(flat => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span><strong>${flat.flatNo}</strong> - ${flat.sqft} SqFt</span>
                <span>₹${flat.toBePaid}</span>
            `;
            paidListEl.appendChild(li);
        });
    } else {
        paidListEl.innerHTML = '<li style="text-align: center; color: var(--text-muted)">No paid records</li>';
    }

    reportModal.classList.remove('hidden');
}

// ============ LOGO FUNCTIONS ============

async function handleLogoUpload(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = async function (event) {
            appLogoData = event.target.result;
            const result = await uploadLogoAPI(appLogoData);

            if (result) {
                await loadLogoFromDB();
                showToast('Logo uploaded successfully', 'success');
            }
        };
        reader.readAsDataURL(file);
    }
}

// ============ INVOICE FUNCTIONS ============

function openInvoiceModal() {
    const paidFlats = flats.filter(f => f.status === 'paid');

    invoiceFlatSelect.innerHTML = '<option value="">-- Select Flat --</option>';

    if (paidFlats.length === 0) {
        const option = document.createElement('option');
        option.disabled = true;
        option.textContent = 'No paid records found';
        invoiceFlatSelect.appendChild(option);
    } else {
        paidFlats.forEach(flat => {
            const option = document.createElement('option');
            option.value = flat.id;
            option.textContent = `${flat.flatNo} - ₹${flat.toBePaid}`;
            invoiceFlatSelect.appendChild(option);
        });
    }

    invoicePreview.classList.add('hidden');
    invoiceModal.classList.remove('hidden');
}

function generateInvoicePreview() {
    const selectedId = Number(invoiceFlatSelect.value);
    const flat = flats.find(f => f.id === selectedId);

    if (!flat) {
        invoicePreview.classList.add('hidden');
        return;
    }

    fillInvoiceDetails(document, flat);
    invoicePreview.classList.remove('hidden');
}

function fillInvoiceDetails(context, flat) {
    const today = new Date().toLocaleDateString('en-GB');
    context.getElementById('invDate').textContent = today;
    context.getElementById('invNo').textContent = `#${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
    context.getElementById('invFlat').textContent = flat.flatNo;
    context.getElementById('invSqft').textContent = flat.sqft;
    context.getElementById('invMonthly').textContent = `₹${flat.monthlyMaintenance}`;
    context.getElementById('invCalculated').textContent = `₹${flat.calculatedAmount}`;
    context.getElementById('invAdvance').textContent = `₹${flat.advancePaid}`;
    context.getElementById('invAdjusted').textContent = `₹${flat.paymentAdjusted}`;
    context.getElementById('invToBePaid').textContent = `₹${flat.toBePaid}`;
    context.getElementById('invRemaining').textContent = `₹${flat.remainingAmount}`;
}

function downloadInvoiceAsPDF() {
    const element = document.getElementById('printableInvoice');
    const flatNo = document.getElementById('invFlat').textContent;

    const opt = {
        margin: 0,
        filename: `Invoice_${flatNo}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'landscape' }
    };

    showToast('Generating PDF...', 'default');

    html2pdf().set(opt).from(element).save().then(() => {
        showToast('Invoice downloaded successfully', 'success');
    }).catch(err => {
        console.error('PDF Generation Error:', err);
        showToast('Failed to download PDF', 'default');
    });
}

function printAllInvoices() {
    const paidFlats = flats.filter(f => f.status === 'paid');

    if (paidFlats.length === 0) {
        showToast('No paid records to print.', 'default');
        return;
    }

    printAllContainer.innerHTML = '';
    const template = document.getElementById('printableInvoice');

    paidFlats.forEach(flat => {
        const clone = template.cloneNode(true);
        clone.id = '';

        const today = new Date().toLocaleDateString('en-GB');
        clone.querySelector('#invDate').textContent = today;
        clone.querySelector('#invNo').textContent = `#${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
        clone.querySelector('#invFlat').textContent = flat.flatNo;
        clone.querySelector('#invSqft').textContent = flat.sqft;
        clone.querySelector('#invMonthly').textContent = `₹${flat.monthlyMaintenance}`;
        clone.querySelector('#invCalculated').textContent = `₹${flat.calculatedAmount}`;
        clone.querySelector('#invAdvance').textContent = `₹${flat.advancePaid}`;
        clone.querySelector('#invAdjusted').textContent = `₹${flat.paymentAdjusted}`;
        clone.querySelector('#invToBePaid').textContent = `₹${flat.toBePaid}`;
        clone.querySelector('#invRemaining').textContent = `₹${flat.remainingAmount}`;

        const logo = clone.querySelector('.invoice-logo');
        if (appLogoData) {
            logo.src = appLogoData;
            logo.classList.remove('hidden');
        } else {
            logo.classList.add('hidden');
        }

        printAllContainer.appendChild(clone);
    });

    window.print();
}

// ============ RENDERING FUNCTIONS ============

function renderTable() {
    const searchTerm = searchInput.value.toLowerCase();
    const filteredFlats = flats.filter(f => f.flatNo.toLowerCase().includes(searchTerm));

    tableBody.innerHTML = '';
    updateDashboardStats();

    if (filteredFlats.length === 0) {
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';

    filteredFlats.forEach(flat => {
        const tr = document.createElement('tr');

        const isPaid = flat.status === 'paid';
        const statusClass = isPaid ? 'status-paid' : 'status-pending';
        const statusText = isPaid ? 'Paid' : 'Pending';
        const btnText = isPaid ? 'Mark Unpaid' : 'Mark Paid';
        const btnClass = isPaid ? 'btn-secondary' : 'btn-primary';

        tr.innerHTML = `
            <td data-label="Flat No"><strong>${flat.flatNo}</strong></td>
            <td data-label="SqFt">${flat.sqft}</td>
            <td data-label="To be Paid">₹${flat.toBePaid}</td>
            <td data-label="Remaining">₹${flat.remainingAmount || 0}</td>
            <td data-label="Status"><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td data-label="Actions" class="actions-cell">
                <button class="btn ${btnClass} action-toggle" data-id="${flat.id}">
                    ${btnText}
                </button>
                <button class="btn btn-secondary action-delete" data-id="${flat.id}">
                    Delete
                </button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

function updateDashboardStats() {
    const totalFlats = flats.length;
    const paidFlats = flats.filter(f => f.status === 'paid');
    const pendingFlats = flats.filter(f => f.status === 'pending');

    const totalPending = pendingFlats.reduce((sum, f) => sum + Number(f.toBePaid), 0);
    const totalRemaining = flats.reduce((sum, f) => sum + Number(f.remainingAmount), 0);

    statTotalFlats.textContent = totalFlats;
    statTotalPaidCount.textContent = paidFlats.length;
    statTotalPending.textContent = `₹${totalPending.toFixed(2)}`;
    statTotalRemaining.textContent = `₹${totalRemaining.toFixed(2)}`;
}

// ============ UTILITY FUNCTIONS ============

function showToast(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.addEventListener('transitionend', () => toast.remove());
    }, 4000);
}

function exportToCSV() {
    if (flats.length === 0) {
        showToast('No data to export', 'default');
        return;
    }

    const headers = ['Flat No', 'SqFt', 'Monthly Maint', 'Advance Paid', 'Calculated', 'Adjusted', 'To be Paid', 'Remaining', 'Status'];
    const rows = flats.map(f => [
        f.flatNo, f.sqft, f.monthlyMaintenance, f.advancePaid,
        f.calculatedAmount, f.paymentAdjusted, f.toBePaid, f.remainingAmount, f.status
    ]);

    let csvContent = "data:text/csv;charset=utf-8,"
        + headers.join(",") + "\n"
        + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Maintenance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV exported successfully', 'success');
}

// ============ INITIALIZE APPLICATION ============
init();
