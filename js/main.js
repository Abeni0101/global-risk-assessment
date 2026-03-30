import { API } from './api.js';
import { store } from './state.js';
import { MapInterface } from './map.js';
import { UI } from './ui.js';
import { Charts } from './chart.js';

const App = {
    async init() {
        console.log("SYSTEM_BOOT: INITIATING_CORE_MODULES...");

        UI.showInitialSkeletons();
        MapInterface.init();
        Charts.initTimeline();
        
        store.subscribe((state) => {
            UI.render(state);
            MapInterface.renderMarkers(state.filteredEvents, state.selectedEvent?.id);
            Charts.renderDistribution(state.filteredEvents);
            Charts.renderSparkline(state.riskHistory);
        });

        await this.refreshData();
        this.bindEvents();

        setInterval(() => this.refreshData(), 60000);
        setInterval(() => UI.updateClock(), 1000);
    },

    async refreshData() {
        this.showUpdateIndicator(true);
        const events = await API.fetchAllEvents();
        store.setEvents(events);
        setTimeout(() => this.showUpdateIndicator(false), 2000);
    },

    bindEvents() {
        // Event Selection
        document.getElementById('event-feed').addEventListener('click', (e) => {
            const card = e.target.closest('.event-card');
            if (card) {
                const eventId = card.dataset.id;
                const selected = store.data.events.find(ev => ev.id === eventId);
                store.setState('selectedEvent', selected);
                MapInterface.map.flyTo([selected.location.lat, selected.location.lng], 6, {
                    duration: 1.5,
                    easeLinearity: 0.25
                });
            }
        });

        // Search Input
        const searchInput = document.getElementById('event-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                store.setState('filters', {
                    ...store.data.filters,
                    searchQuery: e.target.value
                });
                store.applyFilters();
            });
        }

        // Layer Toggles
        document.querySelectorAll('.layer-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const layer = btn.dataset.layer;
                const currentLayers = { ...store.data.filters.layers };
                currentLayers[layer] = !currentLayers[layer];
                btn.classList.toggle('active');
                store.setState('filters', {
                    ...store.data.filters,
                    layers: currentLayers
                });
                store.applyFilters();
            });
        });

        // Mobile Menu Toggle
        const mobileToggle = document.getElementById('mobile-toggle');
        if (mobileToggle) {
            mobileToggle.addEventListener('click', () => {
                document.getElementById('main-layout').classList.toggle('mobile-active');
            });
        }
    },

    showUpdateIndicator(show) {
        const indicator = document.querySelector('.live-indicator');
        if (!indicator) return;
        if (show) {
            indicator.classList.add('updating');
            indicator.querySelector('.status-text').textContent = "SYNCING_DATA...";
        } else {
            indicator.classList.remove('updating');
            indicator.querySelector('.status-text').textContent = "LIVE FEED ACTIVE";
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) window.lucide.createIcons();
    App.init();
});