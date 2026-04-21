// EcoLapor Application Logic

class ReportManager {
    constructor() {
        this.storageKey = 'ecoLapor_reports';
        this.reports = this.loadReports();
        
        // Populate with dummy data if empty for demonstration
        if (this.reports.length === 0) {
            this.reports = [
                {
                    id: this.generateId(),
                    date: new Date().toISOString(),
                    name: 'Budi Santoso',
                    location: 'Taman Kota, Jl. Merdeka',
                    description: 'Banyak sampah plastik berserakan setelah acara konser semalam.',
                    status: 'Menunggu'
                },
                {
                    id: this.generateId(),
                    date: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
                    name: 'Siti Aminah',
                    location: 'Sungai Ciliwung, Jembatan Merah',
                    description: 'Terdapat tumpukan sampah menyumbat aliran air, berpotensi banjir.',
                    status: 'Diproses'
                },
                {
                    id: this.generateId(),
                    date: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
                    name: 'Andi Wijaya',
                    location: 'Pasar Tradisional Blok A',
                    description: 'Tempat pembuangan sementara meluap hingga ke jalan.',
                    status: 'Selesai'
                }
            ];
            this.saveReports();
        }
    }

    loadReports() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : [];
    }

    saveReports() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.reports));
    }

    generateId() {
        return 'REP-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    }

    addReport(name, location, description) {
        const newReport = {
            id: this.generateId(),
            date: new Date().toISOString(),
            name,
            location,
            description,
            status: 'Menunggu' // Default status
        };
        
        // Add to beginning of array
        this.reports.unshift(newReport);
        this.saveReports();
        return newReport;
    }

    updateStatus(id, newStatus) {
        const report = this.reports.find(r => r.id === id);
        if (report) {
            report.status = newStatus;
            this.saveReports();
            return true;
        }
        return false;
    }

    deleteReport(id) {
        const index = this.reports.findIndex(r => r.id === id);
        if (index !== -1) {
            this.reports.splice(index, 1);
            this.saveReports();
            return true;
        }
        return false;
    }

    getStats() {
        return {
            total: this.reports.length,
            menunggu: this.reports.filter(r => r.status === 'Menunggu').length,
            diproses: this.reports.filter(r => r.status === 'Diproses').length,
            selesai: this.reports.filter(r => r.status === 'Selesai').length
        };
    }

    formatDate(isoString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' };
        return new Date(isoString).toLocaleDateString('id-ID', options);
    }
}

const reportManager = new ReportManager();

// App Controller
const app = {
    // Utility for toasts
    showToast(message, icon = 'bx-check-circle') {
        const existingToast = document.querySelector('.toast');
        if (existingToast) existingToast.remove();

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<i class='bx ${icon}'></i> <span>${message}</span>`;
        document.body.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 100);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // Get css class for status
    getStatusClass(status) {
        switch(status.toLowerCase()) {
            case 'menunggu': return 'status-menunggu';
            case 'diproses': return 'status-diproses';
            case 'selesai': return 'status-selesai';
            default: return '';
        }
    },

    // PUBLIC PAGE INIT
    initPublicPage() {
        const form = document.getElementById('reportForm');
        const grid = document.getElementById('publicReportsGrid');
        const statTotal = document.getElementById('stat-total');
        const statSelesai = document.getElementById('stat-selesai');

        if (!form || !grid) return; // Not on index.html

        // Render Stats
        const stats = reportManager.getStats();
        statTotal.textContent = stats.total;
        statSelesai.textContent = stats.selesai;

        // Render Reports
        this.renderPublicReports(grid);

        // Handle Form Submit
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const name = document.getElementById('reporterName').value;
            const location = document.getElementById('location').value;
            const description = document.getElementById('description').value;

            if (name && location && description) {
                reportManager.addReport(name, location, description);
                this.showToast('Laporan berhasil dikirim!');
                form.reset();
                
                // Update view
                this.renderPublicReports(grid);
                const updatedStats = reportManager.getStats();
                statTotal.textContent = updatedStats.total;
                statSelesai.textContent = updatedStats.selesai;
            }
        });
    },

    renderPublicReports(container) {
        container.innerHTML = '';
        const recentReports = reportManager.reports.slice(0, 6); // Show top 6

        if (recentReports.length === 0) {
            container.innerHTML = '<p class="text-muted">Belum ada laporan.</p>';
            return;
        }

        recentReports.forEach(report => {
            const card = document.createElement('div');
            card.className = 'report-card glass-panel';
            card.innerHTML = `
                <div class="report-header">
                    <span class="report-date">${reportManager.formatDate(report.date)}</span>
                    <span class="status-badge ${this.getStatusClass(report.status)}">${report.status}</span>
                </div>
                <div class="report-location">
                    <i class='bx bx-map'></i> ${report.location}
                </div>
                <p class="report-desc">${report.description}</p>
                <div class="report-footer">
                    <i class='bx bx-user-circle'></i>
                    <span class="report-reporter">${report.name}</span>
                </div>
            `;
            container.appendChild(card);
        });
    },

    // ADMIN PAGE INIT
    initAdminPage() {
        const tableBody = document.getElementById('adminReportsTableBody');
        const searchInput = document.getElementById('searchReport');
        const statusFilter = document.getElementById('statusFilter');

        if (!tableBody) return; // Not on admin.html

        this.updateAdminStats();
        this.renderAdminTable(reportManager.reports, tableBody);

        // Search Filter
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            this.filterAdminTable(term, statusFilter.value, tableBody);
        });

        // Status Filter
        statusFilter.addEventListener('change', (e) => {
            this.filterAdminTable(searchInput.value.toLowerCase(), e.target.value, tableBody);
        });

        // Global click listener for table actions (Status change & Delete)
        tableBody.addEventListener('change', (e) => {
            if (e.target.classList.contains('status-select')) {
                const id = e.target.dataset.id;
                const newStatus = e.target.value;
                reportManager.updateStatus(id, newStatus);
                this.showToast('Status berhasil diubah!');
                this.updateAdminStats();
                
                // Refresh class on parent span visually if needed, but select changes value itself
            }
        });

        tableBody.addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('.btn-delete');
            if (deleteBtn) {
                const id = deleteBtn.dataset.id;
                if(confirm('Apakah Anda yakin ingin menghapus laporan ini?')) {
                    reportManager.deleteReport(id);
                    this.showToast('Laporan dihapus.', 'bx-trash');
                    this.updateAdminStats();
                    this.filterAdminTable(searchInput.value.toLowerCase(), statusFilter.value, tableBody);
                }
            }
        });
    },

    updateAdminStats() {
        const stats = reportManager.getStats();
        document.getElementById('admin-stat-total').textContent = stats.total;
        document.getElementById('admin-stat-menunggu').textContent = stats.menunggu;
        document.getElementById('admin-stat-diproses').textContent = stats.diproses;
        document.getElementById('admin-stat-selesai').textContent = stats.selesai;
    },

    filterAdminTable(searchTerm, statusTerm, tableBody) {
        let filtered = reportManager.reports;

        if (searchTerm) {
            filtered = filtered.filter(r => 
                r.name.toLowerCase().includes(searchTerm) || 
                r.location.toLowerCase().includes(searchTerm) ||
                r.description.toLowerCase().includes(searchTerm) ||
                r.id.toLowerCase().includes(searchTerm)
            );
        }

        if (statusTerm !== 'Semua') {
            filtered = filtered.filter(r => r.status === statusTerm);
        }

        this.renderAdminTable(filtered, tableBody);
    },

    renderAdminTable(data, container) {
        container.innerHTML = '';

        if (data.length === 0) {
            container.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 30px;">Tidak ada data ditemukan.</td></tr>';
            return;
        }

        data.forEach(report => {
            const tr = document.createElement('tr');
            
            // Truncate description for table
            const shortDesc = report.description.length > 50 ? report.description.substring(0, 50) + '...' : report.description;

            tr.innerHTML = `
                <td><strong>${report.id}</strong></td>
                <td>${reportManager.formatDate(report.date).split(' ')[0]}</td>
                <td>${report.name}</td>
                <td>${report.location}</td>
                <td>${shortDesc}</td>
                <td>
                    <select class="status-select ${this.getStatusClass(report.status)}" data-id="${report.id}">
                        <option value="Menunggu" ${report.status === 'Menunggu' ? 'selected' : ''} style="background: var(--surface-color); color: var(--text-main);">Menunggu</option>
                        <option value="Diproses" ${report.status === 'Diproses' ? 'selected' : ''} style="background: var(--surface-color); color: var(--text-main);">Diproses</option>
                        <option value="Selesai" ${report.status === 'Selesai' ? 'selected' : ''} style="background: var(--surface-color); color: var(--text-main);">Selesai</option>
                    </select>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-small btn-outline btn-delete" data-id="${report.id}" title="Hapus">
                            <i class='bx bx-trash text-danger' style="color: var(--danger-color);"></i>
                        </button>
                    </div>
                </td>
            `;
            container.appendChild(tr);
        });
    }
};
