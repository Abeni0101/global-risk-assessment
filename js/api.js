/**
 * api.js
 * Responsibility: Fetch data from disparate sources and normalize them.
 */

const SOURCES = {
    USGS_EARTHQUAKES: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson",
    NASA_EONET: "https://eonet.gsfc.nasa.gov/api/v3/events?days=7&status=open"
};

/**
 * The Unified Event Model (UEM) Structure:
 * {
 * id: string,
 * type: "conflict" | "earthquake" | "storm" | "wildfire" | "humanitarian",
 * title: string,
 * severity: number (0.0 to 1.0),
 * location: { lat: number, lng: number },
 * timestamp: Date,
 * source: string,
 * description: string
 * }
 */

export const API = {
    /**
     * Fetch and combine all data sources
     */
    async fetchAllEvents() {
        try {
            const [earthquakes, nasaEvents] = await Promise.allSettled([
                this.getEarthquakes(),
                this.getNASAEvents()
            ]);

            const conflictMocks = this.getConflictMocks();

            const allEvents = [
                ...(earthquakes.status === 'fulfilled' ? earthquakes.value : []),
                ...(nasaEvents.status === 'fulfilled' ? nasaEvents.value : []),
                ...conflictMocks
            ];

            // Sort by most recent first
            return allEvents.sort((a, b) => b.timestamp - a.timestamp);
        } catch (error) {
            console.error("Critical API Failure:", error);
            return [];
        }
    },

    /**
     * Normalizes USGS Earthquake Data
     */
    async getEarthquakes() {
        const response = await fetch(SOURCES.USGS_EARTHQUAKES);
        const data = await response.json();
        
        return data.features.map(f => ({
            id: f.id,
            type: "earthquake",
            title: f.properties.title,
            severity: Math.min(f.properties.mag / 10, 1), // Normalize 0-1
            location: {
                lat: f.geometry.coordinates[1],
                lng: f.geometry.coordinates[0]
            },
            timestamp: new Date(f.properties.time),
            source: "USGS",
            description: `Magnitude ${f.properties.mag} seismic event detected.`
        }));
    },

    /**
     * Normalizes NASA EONET Data (Wildfires, Storms)
     */
    async getNASAEvents() {
        const response = await fetch(SOURCES.NASA_EONET);
        const data = await response.json();
        
        return data.events.map(e => {
            const typeMap = {
                'Wildfires': 'wildfire',
                'Severe Storms': 'storm',
                'Sea and Lake Ice': 'natural'
            };
            
            return {
                id: e.id,
                type: typeMap[e.categories[0].title] || "natural",
                title: e.title,
                severity: 0.6, // NASA EONET doesn't provide easy severity metrics
                location: {
                    lat: e.geometry[0].coordinates[1],
                    lng: e.geometry[0].coordinates[0]
                },
                timestamp: new Date(e.geometry[0].date),
                source: "NASA EONET",
                description: `Satellite observation: ${e.title}`
            };
        });
    },

    /**
     * Mocks Conflict data for analytical demonstration
     * (In a real app, this would hit NewsAPI or a premium Intel feed)
     */
    getConflictMocks() {
        return [
            {
                id: "mock-conf-1",
                type: "conflict",
                title: "Border Escalation: Sector 7",
                severity: 0.9,
                location: { lat: 34.527, lng: 69.147 }, // Kabul area
                timestamp: new Date(),
                source: "GCCI Intelligence",
                description: "Increased military movement detected via signal intelligence."
            },
            {
                id: "mock-conf-2",
                type: "conflict",
                title: "Ceasefire Violation: Coastal Zone",
                severity: 0.75,
                location: { lat: 31.5, lng: 34.46 }, // Gaza area
                timestamp: new Date(Date.now() - 3600000),
                source: "GCCI Intelligence",
                description: "Artillery exchange reported in demilitarized buffer."
            }
        ];
    }
};