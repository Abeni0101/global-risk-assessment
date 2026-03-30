import { store } from './state.js';

export const Charts = {
    renderDistribution(events) {
        const container = document.getElementById('distribution-chart');
        if (!container) return;

        const counts = events.reduce((acc, curr) => {
            acc[curr.type] = (acc[curr.type] || 0) + 1;
            return acc;
        }, {});

        const types = ['conflict', 'earthquake', 'wildfire', 'storm'];
        const max = Math.max(...Object.values(counts), 1);

        container.innerHTML = `
            <div class="chart-header">THREAT_DISTRIBUTION</div>
            <div class="bar-group">
                ${types.map(type => {
                    const count = counts[type] || 0;
                    const percentage = (count / max) * 100;
                    return `
                        <div class="bar-row">
                            <span class="bar-label">${type.toUpperCase()}</span>
                            <div class="bar-track">
                                <div class="bar-fill" style="width: ${percentage}%; background: var(--color-${type === 'earthquake' ? 'critical' : type})"></div>
                            </div>
                            <span class="bar-value">${count}</span>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    // Generates a dynamic SVG sparkline (No canvas used)
    renderSparkline(data) {
        const container = document.getElementById('sparkline-wrapper');
        if (!container || data.length < 2) return;

        const width = 100;
        const height = 30;
        const maxScore = 100;
        const minScore = 0;

        const points = data.map((val, index) => {
            const x = (index / (data.length - 1)) * width;
            const y = height - ((val - minScore) / (maxScore - minScore)) * height;
            return `${x},${y}`;
        }).join(' ');

        container.innerHTML = `
            <svg viewBox="0 0 ${width} ${height}" class="sparkline-svg" preserveAspectRatio="none">
                <polyline points="${points}" fill="none" stroke="var(--accent-cyan)" stroke-width="2" vector-effect="non-scaling-stroke"/>
                <circle cx="${width}" cy="${height - ((data[data.length-1] - minScore) / (maxScore - minScore)) * height}" r="3" fill="var(--color-critical)"/>
            </svg>
        `;
    },

    initTimeline() {
        const slider = document.getElementById('timeline-slider');
        const currentLabel = document.getElementById('timeline-current');
        if(!slider) return;

        slider.addEventListener('input', (e) => {
            const val = e.target.value;
            if (val == 100) {
                currentLabel.textContent = "REAL-TIME";
                currentLabel.style.color = "var(--accent-cyan)";
            } else {
                currentLabel.textContent = `T-${100 - val}H`;
                currentLabel.style.color = "var(--text-muted)";
            }
        });
    }
};