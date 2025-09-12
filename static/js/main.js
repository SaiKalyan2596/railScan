// Indian Railways Track Fitting Management System
// Main JavaScript file for QR scanning, search, and admin functionality

class TrackFittingApp {
    constructor() {
        this.html5QrCode = null;
        this.isScanning = false;
        this.offlineData = this.loadOfflineData();
        this.currentEditingId = null;
        
        this.initializeEventListeners();
        this.checkOnlineStatus();
    }

    // Initialize all event listeners
    initializeEventListeners() {
        // Dashboard buttons
        document.getElementById('scanBtn')?.addEventListener('click', () => this.showScannerSection());
        document.getElementById('searchBtn')?.addEventListener('click', () => this.showSearchSection());
        document.getElementById('adminBtn')?.addEventListener('click', () => this.showAdminSection());
        
        // Scanner controls
        document.getElementById('stopScanBtn')?.addEventListener('click', () => this.stopScanner());
        
        // Search functionality
        document.getElementById('searchProductBtn')?.addEventListener('click', () => this.searchProduct());
        document.getElementById('productIdInput')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchProduct();
        });
        
        // Admin controls
        document.getElementById('addFittingBtn')?.addEventListener('click', () => this.showAddFittingForm());
        document.getElementById('viewAllBtn')?.addEventListener('click', () => this.viewAllFittings());
        document.getElementById('cancelFormBtn')?.addEventListener('click', () => this.hideAllSections());
        
        // Form submission
        document.getElementById('addFittingForm')?.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // QR Code generation controls
        document.getElementById('printQRBtn')?.addEventListener('click', () => this.printQRCode());
        document.getElementById('downloadQRBtn')?.addEventListener('click', () => this.downloadQRCode());
        document.getElementById('closeQRBtn')?.addEventListener('click', () => this.hideAllSections());
        
        // Online/offline status
        window.addEventListener('online', () => this.setOnlineStatus(true));
        window.addEventListener('offline', () => this.setOnlineStatus(false));
    }

    // Show alert messages
    showAlert(message, type = 'info') {
        const alertContainer = document.getElementById('alertContainer');
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        alertContainer.innerHTML = '';
        alertContainer.appendChild(alertDiv);
        
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }

    // Hide all sections
    hideAllSections() {
        const sections = ['scannerSection', 'searchSection', 'adminSection', 'productDetails', 'fittingForm', 'allFittingsSection', 'qrCodeSection'];
        sections.forEach(sectionId => {
            const section = document.getElementById(sectionId);
            if (section) section.style.display = 'none';
        });
        
        if (this.isScanning) {
            this.stopScanner();
        }
    }

    // Show QR scanner section
    showScannerSection() {
        this.hideAllSections();
        document.getElementById('scannerSection').style.display = 'block';
        this.startScanner();
    }

    // Start QR code scanner
    startScanner() {
        const qrReaderElement = document.getElementById('qr-reader');
        
        // Clear any existing scanner
        qrReaderElement.innerHTML = '';
        
        this.html5QrCode = new Html5Qrcode("qr-reader");
        
        const qrCodeSuccessCallback = (decodedText, decodedResult) => {
            console.log(`QR Code scanned: ${decodedText}`);
            this.handleQRCodeScanned(decodedText);
        };
        
        const qrCodeErrorCallback = (errorMessage) => {
            // Handle scan errors silently to avoid spam
            console.log(`QR Code scan error: ${errorMessage}`);
        };
        
        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
        };
        
        // Start scanning
        this.html5QrCode.start(
            { facingMode: "environment" }, // Use back camera
            config,
            qrCodeSuccessCallback,
            qrCodeErrorCallback
        ).then(() => {
            this.isScanning = true;
            console.log("QR Code scanner started successfully");
        }).catch(err => {
            console.error("Error starting QR scanner:", err);
            this.showAlert('Failed to start camera. Please check camera permissions.', 'danger');
        });
    }

    // Stop QR code scanner
    stopScanner() {
        if (this.html5QrCode && this.isScanning) {
            this.html5QrCode.stop().then(() => {
                this.isScanning = false;
                console.log("QR Code scanner stopped");
                this.hideAllSections();
            }).catch(err => {
                console.error("Error stopping QR scanner:", err);
            });
        }
    }

    // Handle QR code scan result
    handleQRCodeScanned(productId) {
        this.stopScanner();
        this.searchProductById(productId);
        
        // Cache scan in offline storage
        this.cacheOfflineScan(productId);
    }

    // Show search section
    showSearchSection() {
        this.hideAllSections();
        document.getElementById('searchSection').style.display = 'block';
        document.getElementById('productIdInput').focus();
    }

    // Search product by manual input
    searchProduct() {
        const productId = document.getElementById('productIdInput').value.trim();
        if (!productId) {
            this.showAlert('Please enter a Product ID', 'warning');
            return;
        }
        
        this.searchProductById(productId);
    }

    // Search product by ID (used by both QR scan and manual search)
    async searchProductById(productId) {
        try {
            this.showAlert('Searching for product...', 'info');
            
            const response = await fetch(`/api/search/${encodeURIComponent(productId)}`);
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    this.displayProductDetails(data.fitting);
                    this.cacheOfflineScan(productId, data.fitting);
                } else {
                    this.showAlert(`Product not found: ${productId}`, 'warning');
                    this.checkOfflineCache(productId);
                }
            } else {
                throw new Error(`HTTP ${response.status}`);
            }
        } catch (error) {
            console.error('Error searching product:', error);
            this.showAlert('Error searching product. Checking offline cache...', 'warning');
            this.checkOfflineCache(productId);
        }
    }

    // Display product details
    displayProductDetails(fitting) {
        this.hideAllSections();
        
        const detailsContainer = document.getElementById('productDetailsContent');
        const maintenanceHistory = Array.isArray(fitting.maintenance_history) 
            ? fitting.maintenance_history 
            : (fitting.maintenance_history ? [fitting.maintenance_history] : []);
        
        detailsContainer.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6><i class="fas fa-barcode"></i> Product Information</h6>
                    <table class="table table-sm">
                        <tr><td><strong>Product ID:</strong></td><td>${fitting.product_id}</td></tr>
                        <tr><td><strong>Type:</strong></td><td>${fitting.type}</td></tr>
                        <tr><td><strong>Manufacturing Date:</strong></td><td>${fitting.manufacturing_date}</td></tr>
                        <tr><td><strong>Supplier:</strong></td><td>${fitting.supplier}</td></tr>
                    </table>
                </div>
                <div class="col-md-6">
                    <h6><i class="fas fa-map-marker-alt"></i> Location & Status</h6>
                    <table class="table table-sm">
                        <tr><td><strong>Installation Location:</strong></td><td>${fitting.location}</td></tr>
                        <tr><td><strong>Status:</strong></td><td><span class="badge bg-success">Active</span></td></tr>
                        ${fitting.created_at ? `<tr><td><strong>Added:</strong></td><td>${new Date(fitting.created_at).toLocaleDateString()}</td></tr>` : ''}
                    </table>
                </div>
            </div>
            <div class="mt-3">
                <h6><i class="fas fa-wrench"></i> Maintenance History</h6>
                <div class="card">
                    <div class="card-body">
                        ${maintenanceHistory.length > 0 
                            ? maintenanceHistory.map(entry => `<div class="mb-2">• ${entry}</div>`).join('')
                            : '<em class="text-muted">No maintenance history recorded</em>'}
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('productDetails').style.display = 'block';
        this.showAlert(`Product found: ${fitting.product_id}`, 'success');
    }

    // Show admin section
    showAdminSection() {
        this.hideAllSections();
        document.getElementById('adminSection').style.display = 'block';
    }

    // Show add fitting form
    showAddFittingForm(editingFitting = null) {
        this.hideAllSections();
        
        const form = document.getElementById('addFittingForm');
        const formTitle = document.getElementById('formTitle');
        
        if (editingFitting) {
            // Edit mode
            formTitle.innerHTML = '<i class="fas fa-edit"></i> Edit Fitting';
            this.currentEditingId = editingFitting.product_id;
            
            // Populate form with existing data
            document.getElementById('productId').value = editingFitting.product_id;
            document.getElementById('productId').disabled = true; // Don't allow changing ID
            document.getElementById('fittingType').value = editingFitting.type;
            document.getElementById('manufacturingDate').value = editingFitting.manufacturing_date;
            document.getElementById('supplier').value = editingFitting.supplier;
            document.getElementById('location').value = editingFitting.location;
            
            const maintenanceHistory = Array.isArray(editingFitting.maintenance_history) 
                ? editingFitting.maintenance_history.join('\n') 
                : (editingFitting.maintenance_history || '');
            document.getElementById('maintenanceHistory').value = maintenanceHistory;
        } else {
            // Add mode
            formTitle.innerHTML = '<i class="fas fa-plus"></i> Add New Fitting';
            this.currentEditingId = null;
            form.reset();
            document.getElementById('productId').disabled = false;
        }
        
        document.getElementById('fittingForm').style.display = 'block';
    }

    // Handle form submission
    async handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = {
            product_id: document.getElementById('productId').value.trim(),
            type: document.getElementById('fittingType').value,
            manufacturing_date: document.getElementById('manufacturingDate').value,
            supplier: document.getElementById('supplier').value.trim(),
            location: document.getElementById('location').value.trim(),
            maintenance_history: document.getElementById('maintenanceHistory').value
                .split('\n')
                .map(line => line.trim())
                .filter(line => line.length > 0)
        };

        try {
            let response;
            if (this.currentEditingId) {
                // Update existing fitting
                response = await fetch(`/api/fittings/${encodeURIComponent(this.currentEditingId)}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });
            } else {
                // Add new fitting
                response = await fetch('/api/fittings', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });
            }

            if (response.ok) {
                const result = await response.json();
                this.showAlert(result.message, 'success');
                this.hideAllSections();
                
                // Refresh all fittings view if it was open
                if (document.getElementById('allFittingsSection').style.display !== 'none') {
                    this.viewAllFittings();
                }
            } else {
                const error = await response.json();
                this.showAlert(error.error || 'Failed to save fitting', 'danger');
            }
        } catch (error) {
            console.error('Error saving fitting:', error);
            this.showAlert('Error saving fitting. Please try again.', 'danger');
        }
    }

    // View all fittings
    async viewAllFittings() {
        try {
            const response = await fetch('/api/fittings');
            
            if (response.ok) {
                const data = await response.json();
                this.displayAllFittings(data.fittings || []);
            } else {
                throw new Error(`HTTP ${response.status}`);
            }
        } catch (error) {
            console.error('Error loading fittings:', error);
            this.showAlert('Error loading fittings data', 'danger');
        }
    }

    // Display all fittings in table
    displayAllFittings(fittings) {
        this.hideAllSections();
        
        const tableBody = document.getElementById('allFittingsTable');
        
        if (fittings.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No fittings found</td></tr>';
        } else {
            tableBody.innerHTML = fittings.map(fitting => `
                <tr>
                    <td>${fitting.product_id}</td>
                    <td>${fitting.type}</td>
                    <td>${fitting.manufacturing_date}</td>
                    <td>${fitting.supplier}</td>
                    <td>${fitting.location}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary me-1" onclick="app.showAddFittingForm(${JSON.stringify(fitting).replace(/"/g, '&quot;')})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-success me-1" onclick="app.displayProductDetails(${JSON.stringify(fitting).replace(/"/g, '&quot;')})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-warning" onclick="app.generateQRCode(${JSON.stringify(fitting).replace(/"/g, '&quot;')})">
                            <i class="fas fa-qrcode"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        }
        
        document.getElementById('allFittingsSection').style.display = 'block';
    }

    // Offline functionality
    loadOfflineData() {
        try {
            const data = localStorage.getItem('trackFittingOfflineData');
            return data ? JSON.parse(data) : { scans: [], fittings: {} };
        } catch (error) {
            console.error('Error loading offline data:', error);
            return { scans: [], fittings: {} };
        }
    }

    saveOfflineData() {
        try {
            localStorage.setItem('trackFittingOfflineData', JSON.stringify(this.offlineData));
        } catch (error) {
            console.error('Error saving offline data:', error);
        }
    }

    cacheOfflineScan(productId, fittingData = null) {
        // Add to recent scans
        const scan = {
            productId: productId,
            timestamp: new Date().toISOString(),
            success: !!fittingData
        };
        
        this.offlineData.scans.unshift(scan);
        
        // Keep only last 50 scans
        if (this.offlineData.scans.length > 50) {
            this.offlineData.scans = this.offlineData.scans.slice(0, 50);
        }
        
        // Cache fitting data if available
        if (fittingData) {
            this.offlineData.fittings[productId] = fittingData;
        }
        
        this.saveOfflineData();
    }

    checkOfflineCache(productId) {
        if (this.offlineData.fittings[productId]) {
            this.displayProductDetails(this.offlineData.fittings[productId]);
            this.showAlert(`Product found in offline cache: ${productId}`, 'info');
        } else {
            this.showAlert(`Product not found: ${productId}`, 'warning');
        }
    }

    // QR Code generation functionality
    generateQRCode(fitting) {
        this.hideAllSections();
        
        // Store current fitting for print/download functionality
        this.currentFitting = fitting;
        
        // Display product info
        const qrCodeInfo = document.getElementById('qrCodeInfo');
        qrCodeInfo.innerHTML = `
            <h6><strong>Product ID:</strong> ${fitting.product_id}</h6>
            <p><strong>Type:</strong> ${fitting.type} | <strong>Location:</strong> ${fitting.location}</p>
            <small class="text-muted">QR code contains: ${fitting.product_id}</small>
        `;
        
        // Clear previous QR code
        const qrCodeDisplay = document.getElementById('qrCodeDisplay');
        qrCodeDisplay.innerHTML = '';
        
        // Generate QR code
        const canvas = document.createElement('canvas');
        
        QRCode.toCanvas(canvas, fitting.product_id, {
            width: 300,
            height: 300,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        }, (error) => {
            if (error) {
                console.error('QR Code generation error:', error);
                this.showAlert('Error generating QR code', 'danger');
                return;
            }
            
            qrCodeDisplay.appendChild(canvas);
            this.showAlert(`QR code generated for ${fitting.product_id}`, 'success');
        });
        
        document.getElementById('qrCodeSection').style.display = 'block';
    }

    printQRCode() {
        if (!this.currentFitting) {
            this.showAlert('No QR code to print', 'warning');
            return;
        }
        
        // Create a new window for printing with the QR code and product info
        const printWindow = window.open('', '_blank');
        const canvas = document.querySelector('#qrCodeDisplay canvas');
        
        if (!canvas) {
            this.showAlert('No QR code to print', 'warning');
            return;
        }
        
        const fitting = this.currentFitting;
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>QR Code - ${fitting.product_id}</title>
                <style>
                    body { 
                        font-family: Arial, sans-serif; 
                        text-align: center; 
                        padding: 20px;
                        background: white;
                        color: black;
                    }
                    .qr-container { 
                        border: 2px solid #000; 
                        padding: 20px; 
                        margin: 20px auto; 
                        display: inline-block;
                        background: white;
                    }
                    h2 { margin-bottom: 10px; color: #000; }
                    .product-details { 
                        margin: 15px 0; 
                        font-size: 14px;
                        color: #333;
                    }
                    .product-details div { margin: 5px 0; }
                    @media print {
                        body { margin: 0; }
                        .qr-container { border: 2px solid #000; }
                    }
                </style>
            </head>
            <body>
                <div class="qr-container">
                    <h2>Indian Railways - Track Fitting</h2>
                    <div class="product-details">
                        <div><strong>Product ID:</strong> ${fitting.product_id}</div>
                        <div><strong>Type:</strong> ${fitting.type}</div>
                        <div><strong>Location:</strong> ${fitting.location}</div>
                        <div><strong>Supplier:</strong> ${fitting.supplier}</div>
                    </div>
                    <img src="${canvas.toDataURL()}" alt="QR Code for ${fitting.product_id}" style="max-width: 300px;">
                    <div style="margin-top: 10px; font-size: 12px; color: #666;">
                        Scan this QR code to view fitting details
                    </div>
                </div>
            </body>
            </html>
        `);
        
        printWindow.document.close();
        
        // Trigger print dialog
        printWindow.onload = () => {
            printWindow.print();
        };
    }

    downloadQRCode() {
        if (!this.currentFitting) {
            this.showAlert('No QR code to download', 'warning');
            return;
        }
        
        const canvas = document.querySelector('#qrCodeDisplay canvas');
        
        if (!canvas) {
            this.showAlert('No QR code to download', 'warning');
            return;
        }
        
        // Create download link
        const link = document.createElement('a');
        link.download = `QR_${this.currentFitting.product_id}.png`;
        link.href = canvas.toDataURL();
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        this.showAlert(`QR code downloaded as QR_${this.currentFitting.product_id}.png`, 'success');
    }

    // Online/offline status management
    checkOnlineStatus() {
        this.setOnlineStatus(navigator.onLine);
    }

    setOnlineStatus(isOnline) {
        const offlineStatus = document.getElementById('offlineStatus');
        if (isOnline) {
            offlineStatus.style.display = 'none';
        } else {
            offlineStatus.style.display = 'block';
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new TrackFittingApp();
});

// Service Worker for offline functionality (basic implementation)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful');
            })
            .catch(error => {
                console.log('ServiceWorker registration failed');
            });
    });
}
