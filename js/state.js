class State {
    constructor() {
        this.data = {
            events: [],           
            filteredEvents: [],   
            selectedEvent: null,  
            lastUpdated: null,    
            globalRiskScore: 0,
            riskHistory: [], // Stores last 10 risk scores for the sparkline
            filters: {
                searchQuery: '', // New search state
                timeRange: '7d',  
                layers: {
                    conflict: true,
                    natural: true,
                    humanitarian: true
                }
            },
            isLive: true
        };
        this.listeners = [];
    }

    setState(key, value) {
        if (this.data[key] !== undefined) {
            this.data[key] = value;
            this.notify();
        }
    }

    setEvents(newEvents) {
        this.data.events = newEvents;
        this.data.lastUpdated = new Date();
        this.applyFilters();
    }

    updateRiskHistory(newScore) {
        let history = [...this.data.riskHistory, newScore];
        if (history.length > 15) history.shift(); // Keep last 15 data points
        this.data.riskHistory = history;
    }

    applyFilters() {
        const { events, filters } = this.data;
        const query = filters.searchQuery.toLowerCase();
        
        this.data.filteredEvents = events.filter(event => {
            const isVisibleLayer = this.data.filters.layers[event.type] || 
                             (event.type === 'earthquake' || event.type === 'wildfire' || event.type === 'storm' ? this.data.filters.layers.natural : false);
            
            const matchesSearch = event.title.toLowerCase().includes(query) || 
                                  event.description.toLowerCase().includes(query) ||
                                  event.type.toLowerCase().includes(query);

            return isVisibleLayer && matchesSearch;
        });

        this.notify();
    }

    subscribe(callback) {
        this.listeners.push(callback);
    }

    notify() {
        this.listeners.forEach(callback => callback(this.data));
    }
}

export const store = new State();