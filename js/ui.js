import { RiskEngine } from './riskEngine.js';
import { store } from './state.js';

export const UI = {
    render(state) {
        this.updateGlobalRisk(state.events);
        this.renderEventFeed(state.filteredEvents, state.selectedEvent?.id);
        this.renderDetailPanel(state.selectedEvent);
        this.updateClock();
    },

    showInitialSkeletons() {
        const container = document.getElementById('event-feed');
        if (!container) return;
        container.innerHTML = Array(6).fill(0).map(() => `
            <div class="skeleton skeleton-card"></div>
        `).join('');
    },

    updateGlobalRisk(events) {
        const gri = RiskEngine.calculateGRI(events);
        const griEl = document.getElementById('gri-value');
        const statusEl = document.getElementById('gri-status');

        if (griEl && griEl.textContent !== String(gri.score)) {
            this.animateRiskValue(parseInt(griEl.textContent) || 0, gri.score);
            griEl.style.color = gri.color;
            store.updateRiskHistory(gri.score); // Update history for sparkline
        }
        
        if (statusEl) {
            statusEl.textContent = gri.level;
            statusEl.style.background = gri.color;
            statusEl.style.color = '#000';
        }

        this.checkSystemAlertStatus(gri.score);
    },

    renderEventFeed(events, selectedId = null) {
        const container = document.getElementById('event-feed');
        if (!container) return;

        if (events.length === 0) {
            container.innerHTML = `<div class="empty-feed">NO ACTIVE ALERTS IN RANGE</div>`;
            return;
        }

        container.innerHTML = events.map(event => `
            <div class="event-card ${event.id === selectedId ? 'active-card' : ''}" data-id="${event.id}" style="border-left-color: ${this.getCategoryColor(event.type)}">
                <div class="card-meta">
                    <span class="type-tag">${event.type.toUpperCase()}</span>
                    <span class="timestamp">${this.formatTime(event.timestamp)}</span>
                </div>
                <h3 class="card-title">${event.title}</h3>
                <div class="card-footer">
                    <span class="source">${event.source}</span>
                    <span class="severity-badge ${RiskEngine.getEventSeverity(event.severity).toLowerCase()}">
                        ${RiskEngine.getEventSeverity(event.severity)}
                    </span>
                </div>
            </div>
        `).join('');

        if (window.lucide) window.lucide.createIcons();
    },

    renderDetailPanel(event) {
        const container = document.getElementById('detail-panel');
        if (!container) return;

        if (!event) {
            container.innerHTML = `<p class="blinking-cursor">SELECT EVENT FROM MAP OR FEED FOR ANALYSIS_</p>`;
            container.classList.add('empty-state');
            return;
        }

        container.classList.remove('empty-state');
        container.innerHTML = `
            <div class="intel-header fade-in">
                <span class="intel-id">// ID: ${event.id}</span>
                <h2>${event.title}</h2>
            </div>
            <div class="intel-body fade-in">
                <div class="data-row">
                    <span class="label">COORDINATES:</span>
                    <span class="value">${event.location.lat.toFixed(4)}, ${event.location.lng.toFixed(4)}</span>
                </div>
                <div class="data-row">
                    <span class="label">SEVERITY:</span>
                    <span class="value" style="color: ${this.getCategoryColor(event.type)}">
                        ${(event.severity * 100).toFixed(0)}% THREAT LEVEL
                    </span>
                </div>
                <div class="data-row">
                    <span class="label">SOURCE:</span>
                    <span class="value">${event.source}</span>
                </div>
                <p class="description">${event.description}</p>
                
                <div class="action-zone">
                    <button class="intel-btn" id="btn-sat">REQUEST SATELLITE IMAGERY</button>
                    <button class="intel-btn primary" id="btn-report">GENERATE IMPACT REPORT</button>
                </div>
            </div>
        `;

        // Bind Export Logic
        document.getElementById('btn-report').addEventListener('click', () => this.generateReport(event));
    },

    generateReport(event) {
        const reportData = JSON.stringify(event, null, 2);
        const blob = new Blob([reportData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `GCCI_Report_${event.id}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Visual feedback
        const btn = document.getElementById('btn-report');
        const originalText = btn.innerText;
        btn.innerText = "REPORT DOWNLOADED ✓";
        btn.style.background = "var(--color-low)";
        btn.style.color = "#fff";
        setTimeout(() => {
            btn.innerText = originalText;
            btn.style.background = "";
            btn.style.color = "";
        }, 3000);
    },

    animateRiskValue(start, end) {
        const obj = document.getElementById('gri-value');
        if (!obj) return;
        
        let startTimestamp = null;
        const duration = 1000;
        
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const current = Math.floor(progress * (end - start) + start);
            obj.innerHTML = current;
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    },

    checkSystemAlertStatus(score) {
        if (score >= 75) {
            document.body.classList.add('high-alert');
        } else {
            document.body.classList.remove('high-alert');
        }
    },

    updateClock() {
        const clock = document.getElementById('clock');
        if (clock) {
            const now = new Date();
            clock.textContent = `${now.toISOString().split('T')[1].split('.')[0]} UTC`;
        }
    },

    formatTime(date) {
        return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(date);
    },

    getCategoryColor(type) {
        const colors = {
            conflict: 'var(--color-conflict)',
            earthquake: 'var(--color-critical)',
            wildfire: 'var(--color-high)',
            storm: 'var(--accent-blue)',
            humanitarian: 'var(--color-moderate)'
        };
        return colors[type] || 'var(--accent-cyan)';
    }

    
};