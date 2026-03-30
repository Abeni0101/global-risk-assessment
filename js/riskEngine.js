/**
 * riskEngine.js
 * Responsibility: Calculate systemic risk scores and classify severity.
 */

export const RiskEngine = {
    // Weighting constants for Global Risk Index (GRI)
    WEIGHTS: {
        conflict: 0.40,
        earthquake: 0.25,
        storm: 0.20,
        wildfire: 0.10,
        humanitarian: 0.05
    },

    /**
     * Calculates a 0-100 Global Risk Index based on active events
     * @param {Array} events - Normalized event array
     * @returns {Object} { score: number, level: string, trend: string }
     */
    calculateGRI(events) {
        if (!events || events.length === 0) return { score: 0, level: 'LOW', color: 'var(--color-low)' };

        // 1. Calculate weighted sum of severities
        const weightedSum = events.reduce((acc, event) => {
            const weight = this.WEIGHTS[event.type] || 0.1;
            return acc + (event.severity * weight);
        }, 0);

        // 2. Normalize score to 0-100 scale
        // We use a logarithmic-style ceiling so the score doesn't just stay at 100
        // with 1000 events, but reflects "Criticality" quickly.
        let rawScore = (weightedSum / events.length) * 100;
        
        // Multiplier based on volume (more events = higher systemic risk)
        const volumeMultiplier = Math.min(events.length / 10, 1.5); 
        let finalScore = Math.min(Math.round(rawScore * volumeMultiplier), 100);

        return {
            score: finalScore,
            ...this.getSeverityMetadata(finalScore)
        };
    },

    /**
     * Maps a numerical score to a NATO-standard severity classification
     */
    getSeverityMetadata(score) {
        if (score < 25) return { level: 'LOW', color: 'var(--color-low)' };
        if (score < 50) return { level: 'MODERATE', color: 'var(--color-moderate)' };
        if (score < 75) return { level: 'HIGH', color: 'var(--color-high)' };
        return { level: 'CRITICAL', color: 'var(--color-critical)' };
    },

    /**
     * Categorizes individual events for UI badges
     */
    getEventSeverity(severity) {
        if (severity > 0.8) return 'CRITICAL';
        if (severity > 0.6) return 'HIGH';
        if (severity > 0.4) return 'MODERATE';
        return 'LOW';
    }
};